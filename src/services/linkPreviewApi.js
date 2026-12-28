const PREVIEW_CACHE_KEY = '@@hackerNewsReader/storage/previewCache';
const PREVIEW_CACHE_TTL_MS = 60 * 60 * 1000;
const PREVIEW_CACHE_LIMIT = 256;
const PREVIEW_CACHE_URL_LENGTH_LIMIT = 2048;
const PREVIEW_CACHE_FLUSH_DELAY_MS = 250;
const MAX_CONCURRENT_PREVIEW_FETCHES = 6;
const inFlightPreviewRequests = new Map();
const pendingPreviewEntries = new Map();
const previewFetchQueue = [];
let activePreviewFetches = 0;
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

const decodeHtmlEntities = value =>
  value.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|quot|apos|lt|gt));/gi, (match, hex, dec, named) => {
    if (hex || dec) {
      const codePoint = parseInt(hex || dec, hex ? 16 : 10);
      return Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }
    switch (named.toLowerCase()) {
      case 'amp':
        return '&';
      case 'quot':
        return '"';
      case 'apos':
        return "'";
      case 'lt':
        return '<';
      case 'gt':
        return '>';
      default:
        return match;
    }
  });

const parseTagAttributes = rawAttributes => {
  const attributes = {};
  const attrPattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;

  while ((match = attrPattern.exec(rawAttributes)) !== null) {
    const name = match[1].toLowerCase();
    const rawValue = match[2] ?? match[3] ?? match[4] ?? '';
    attributes[name] = decodeHtmlEntities(rawValue.trim());
  }

  return attributes;
};

const stripIgnoredHtmlBlocks = html =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');

const parsePreviewImage = ({ html, url, metadataOnly }) => {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Scan third-party HTML as plain text without creating browser DOM elements.
  const sanitizedHtml = stripIgnoredHtmlBlocks(html);
  const isGitHub = metadataOnly && /^https?:\/\/(?:www\.)?github\.com(?:[/:?#]|$)/i.test(url);
  const tagPattern = /<(meta|link|img)\b((?:"[^"]*"|'[^']*'|[^>"'])*?)>/gi;
  let bestPriority = IMAGE_METADATA.length;
  let bestImage = '';
  let firstImage;
  let match;

  while ((match = tagPattern.exec(sanitizedHtml)) !== null) {
    const tagName = match[1].toLowerCase();
    const attributes = parseTagAttributes(match[2]);

    if (!metadataOnly && tagName === 'img' && firstImage === undefined) {
      firstImage = attributes.src ?? '';
      continue;
    }

    if (tagName !== 'meta' && tagName !== 'link') {
      continue;
    }

    const priority = IMAGE_METADATA.findIndex(
      ([tag, name, value]) => tag === tagName && attributes[name]?.toLowerCase() === value,
    );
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

const fetchPreviewHtml = (url, metadataOnly = false) => {
  if (isExtensionRuntimeAvailable()) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'FETCH_PREVIEW_HTML', url, metadataOnly }, response => {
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

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 6000) : null;

  return fetch(url, controller ? { signal: controller.signal } : undefined)
    .then(response => {
      if (!response.ok) {
        throw new Error(`Preview request failed with status ${response.status}`);
      }

      const contentType = response.headers?.get?.('content-type') || '';
      if (
        contentType &&
        !contentType.toLowerCase().includes('text/html') &&
        !contentType.toLowerCase().includes('application/xhtml+xml')
      ) {
        response.body?.cancel?.().catch(() => {});
        throw new Error(`Unsupported preview content type: ${contentType}`);
      }

      return response.text();
    })
    .finally(() => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    });
};

const drainPreviewFetchQueue = () => {
  while (activePreviewFetches < MAX_CONCURRENT_PREVIEW_FETCHES && previewFetchQueue.length > 0) {
    const task = previewFetchQueue.shift();
    activePreviewFetches += 1;
    task().finally(() => {
      activePreviewFetches -= 1;
      drainPreviewFetchQueue();
    });
  }
};

const enqueuePreviewFetch = run =>
  new Promise((resolve, reject) => {
    previewFetchQueue.push(() => Promise.resolve().then(run).then(resolve, reject));
    drainPreviewFetchQueue();
  });

const refreshPreviewImage = ({ url, cacheKey, metadataOnly }) => {
  if (!inFlightPreviewRequests.has(cacheKey)) {
    const previewRequest = enqueuePreviewFetch(() => fetchPreviewHtml(url, metadataOnly))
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
  previewFetchQueue.length = 0;
  activePreviewFetches = 0;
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
