const PREVIEW_CACHE_KEY = '@@hackerNewsReader/storage/previewCache';
const PREVIEW_CACHE_TTL_MS = 60 * 60 * 1000;
const PREVIEW_CACHE_LIMIT = 256;
const PREVIEW_CACHE_URL_LENGTH_LIMIT = 2048;
const PREVIEW_CACHE_FLUSH_DELAY_MS = 250;
const inFlightPreviewRequests = new Map();
const pendingPreviewEntries = new Map();
let previewCache;
let previewCacheFlushTimer;

const IMAGE_METADATA = [
  ['meta', 'property', 'og:image:secure_url'],
  ['meta', 'property', 'og:image'],
  ['meta', 'property', 'og:image:url'],
  ['meta', 'name', 'twitter:image'],
  ['meta', 'name', 'twitter:image:src'],
  ['meta', 'itemprop', 'image'],
  ['link', 'rel', 'image_src'],
];

const getAbsoluteUrl = ({ value, baseUrl }) => {
  if (!value) {
    return '';
  }

  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return '';
  }
};

const parsePreviewImage = async ({ html, url, metadataOnly }) => {
  // Read third-party HTML as data without creating browser DOM elements.
  const { parse } = await import('parse5');
  const nodes = [parse(html)];
  const isGitHub = metadataOnly && /^https?:\/\/(?:www\.)?github\.com(?:[/:?#]|$)/i.test(url);
  let bestPriority = IMAGE_METADATA.length;
  let bestImage = '';
  let firstImage;

  while (nodes.length) {
    const { tagName, attrs, childNodes = [] } = nodes.pop();
    for (let index = childNodes.length - 1; index >= 0; index -= 1) {
      nodes.push(childNodes[index]);
    }

    if (!metadataOnly && tagName === 'img' && firstImage === undefined) {
      firstImage = attrs.find(({ name }) => name === 'src')?.value ?? '';
    }
    if (tagName !== 'meta' && tagName !== 'link') {
      continue;
    }

    const attributes = Object.fromEntries(attrs.map(({ name, value }) => [name, value]));
    const priority = IMAGE_METADATA.findIndex(([tag, name, value]) => tag === tagName && attributes[name] === value);
    if (priority < 0 || priority >= bestPriority) {
      continue;
    }

    const value = attributes.content || attributes.href;
    const previewUrl = normalizePreviewImageUrl(getAbsoluteUrl({ value, baseUrl: url }));
    if (!previewUrl || (isGitHub && /^avatars\d*\.githubusercontent\.com$/.test(new URL(previewUrl).hostname))) {
      continue;
    }

    if (priority === 0) {
      return previewUrl;
    }
    bestPriority = priority;
    bestImage = previewUrl;
  }

  return bestImage || normalizePreviewImageUrl(getAbsoluteUrl({ value: firstImage, baseUrl: url }));
};

const isExtensionRuntimeAvailable = () =>
  typeof chrome !== 'undefined' &&
  !!chrome.runtime &&
  typeof chrome.runtime.sendMessage === 'function' &&
  chrome.runtime.id;

const normalizePreviewImageUrl = url => {
  if (!url) {
    return '';
  }

  try {
    const normalizedUrl = new URL(url);

    if (normalizedUrl.protocol === 'http:') {
      normalizedUrl.protocol = 'https:';
    }

    if (normalizedUrl.protocol === 'https:' || normalizedUrl.protocol === 'data:') {
      return normalizedUrl.toString();
    }

    return '';
  } catch {
    return '';
  }
};

const canCachePreview = (url, imageUrl) =>
  typeof imageUrl === 'string' &&
  url.length + imageUrl.length <= PREVIEW_CACHE_URL_LENGTH_LIMIT &&
  !imageUrl.startsWith('data:');

const loadPreviewCache = () => {
  const entries = new Map();
  let needsCleanup = false;

  try {
    const storedCache = JSON.parse(window.localStorage.getItem(PREVIEW_CACHE_KEY) || '{}');

    for (const [url, entry] of Object.entries(storedCache ?? {})) {
      if (!Number.isFinite(entry?.fetchedAt) || !canCachePreview(url, entry.imageUrl)) {
        needsCleanup = true;
        continue;
      }

      const imageUrl = normalizePreviewImageUrl(entry.imageUrl);
      if (entry.imageUrl !== imageUrl) {
        needsCleanup = true;
      }
      if ((!entry.imageUrl || imageUrl) && canCachePreview(url, imageUrl)) {
        entries.set(url, { imageUrl, fetchedAt: entry.fetchedAt });
      }
    }
  } catch {
    // Keep previews available when storage is blocked or corrupted.
  }

  return { entries, needsCleanup: needsCleanup || entries.size > PREVIEW_CACHE_LIMIT };
};

const mergePendingPreviewEntries = entries => {
  for (const [url, pendingEntry] of pendingPreviewEntries) {
    const storedEntry = entries.get(url);
    if (!storedEntry || pendingEntry.fetchedAt >= storedEntry.fetchedAt) {
      entries.set(url, pendingEntry);
    }
  }

  const newestEntries = [...entries].sort(([, first], [, second]) => first.fetchedAt - second.fetchedAt);
  return new Map(newestEntries.slice(-PREVIEW_CACHE_LIMIT));
};

const flushPreviewCache = () => {
  if (previewCacheFlushTimer === undefined) {
    return;
  }

  clearTimeout(previewCacheFlushTimer);
  previewCacheFlushTimer = undefined;

  // Merge the latest persisted results so open reader tabs can share the cache.
  const { entries } = loadPreviewCache();
  const persistedCache = mergePendingPreviewEntries(entries);

  try {
    window.localStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify(Object.fromEntries(persistedCache)));
    previewCache = persistedCache;
    pendingPreviewEntries.clear();
  } catch {
    // Keep the bounded in-memory cache if persistence fails.
  }
};

const schedulePreviewCacheFlush = () => {
  previewCacheFlushTimer ??= setTimeout(flushPreviewCache, PREVIEW_CACHE_FLUSH_DELAY_MS);
};

const getPreviewCache = () => {
  if (!previewCache) {
    const { entries, needsCleanup } = loadPreviewCache();
    previewCache = mergePendingPreviewEntries(entries);
    if (needsCleanup) {
      schedulePreviewCacheFlush();
    }
  }

  return previewCache;
};

const rememberPreviewEntry = (entries, url, entry) => {
  entries.delete(url);
  entries.set(url, entry);
  if (entries.size > PREVIEW_CACHE_LIMIT) {
    entries.delete(entries.keys().next().value);
  }
};

const cachePreviewEntry = (url, imageUrl, now = Date.now()) => {
  if (!canCachePreview(url, imageUrl)) {
    return;
  }

  const entry = { imageUrl, fetchedAt: now };
  rememberPreviewEntry(getPreviewCache(), url, entry);
  rememberPreviewEntry(pendingPreviewEntries, url, entry);
  schedulePreviewCacheFlush();
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPreviewCache);
  window.addEventListener('storage', event => {
    if (event.key === PREVIEW_CACHE_KEY || event.key === null) {
      previewCache = undefined;
    }
  });
}

const fetchPreviewHtml = url => {
  if (isExtensionRuntimeAvailable()) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'FETCH_PREVIEW_HTML', url }, response => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        if (!response?.ok || !response.html) {
          reject(new Error(response?.error || 'Extension preview fetch failed'));
          return;
        }

        resolve(response.html);
      });
    });
  }

  return fetch(url).then(response => {
    if (!response.ok) {
      throw new Error(`Preview request failed with status ${response.status}`);
    }

    return response.text();
  });
};

const refreshPreviewImage = ({ url, cacheKey, metadataOnly }) => {
  if (!inFlightPreviewRequests.has(cacheKey)) {
    const previewRequest = fetchPreviewHtml(url)
      .then(html => parsePreviewImage({ html, url, metadataOnly }))
      .catch(() => '')
      .then(imageUrl => {
        cachePreviewEntry(cacheKey, imageUrl);
        return imageUrl;
      })
      .finally(() => {
        inFlightPreviewRequests.delete(cacheKey);
      });

    inFlightPreviewRequests.set(cacheKey, previewRequest);
  }

  return inFlightPreviewRequests.get(cacheKey);
};

const getPreviewImage = async (url, metadataOnly = false) => {
  if (!url) {
    return '';
  }

  const cacheKey = metadataOnly ? `social:${url}` : url;
  const request = { url, cacheKey, metadataOnly };
  const cachedEntry = getPreviewCache().get(cacheKey);

  if (cachedEntry) {
    if (Date.now() - cachedEntry.fetchedAt >= PREVIEW_CACHE_TTL_MS) {
      refreshPreviewImage(request);
    }

    return cachedEntry.imageUrl || '';
  }

  return refreshPreviewImage(request);
};

export const __resetPreviewCacheForTests = () => {
  inFlightPreviewRequests.clear();
  pendingPreviewEntries.clear();
  previewCache = undefined;
  clearTimeout(previewCacheFlushTimer);
  previewCacheFlushTimer = undefined;

  try {
    window.localStorage.removeItem(PREVIEW_CACHE_KEY);
  } catch {
    // Storage may be unavailable in the test environment.
  }
};

export default {
  getPreviewImage,
  getSocialPreviewImage: url => getPreviewImage(url, true),
};
