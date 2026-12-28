const FETCH_TIMEOUT_MS = 6000;
const MAX_PREVIEW_BYTES = 64 * 1024;

const isAllowedHttpUrl = rawUrl => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const isHtmlContentType = contentType => {
  if (!contentType) {
    return true;
  }
  const normalized = contentType.toLowerCase();
  return normalized.includes('text/html') || normalized.includes('application/xhtml+xml');
};

const readHtmlPrefix = async (response, metadataOnly) => {
  if (!response.body || typeof response.body.getReader !== 'function') {
    const text = await response.text();
    return text.slice(0, MAX_PREVIEW_BYTES);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let html = '';
  let bytesRead = 0;

  try {
    while (bytesRead < MAX_PREVIEW_BYTES) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      const remaining = MAX_PREVIEW_BYTES - bytesRead;
      const chunk = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      bytesRead += chunk.byteLength;
      html += decoder.decode(chunk, { stream: true });

      if (metadataOnly && /<\/head\s*>/i.test(html)) {
        break;
      }
    }

    html += decoder.decode();
    return html;
  } finally {
    reader.cancel().catch(() => {});
  }
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'FETCH_PREVIEW_HTML' || !message.url) {
    return false;
  }

  if (!isAllowedHttpUrl(message.url)) {
    sendResponse({ ok: false, error: 'Unsupported preview URL protocol' });
    return false;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  fetch(message.url, {
    redirect: 'follow',
    signal: controller.signal,
  })
    .then(async response => {
      if (!response.ok) {
        throw new Error(`Preview request failed with status ${response.status}`);
      }

      const contentType = response.headers?.get?.('content-type') || '';
      if (!isHtmlContentType(contentType)) {
        response.body?.cancel?.().catch(() => {});
        throw new Error(`Unsupported preview content type: ${contentType}`);
      }

      return readHtmlPrefix(response, Boolean(message.metadataOnly));
    })
    .then(html => sendResponse({ ok: true, html }))
    .catch(error => sendResponse({ ok: false, error: error.message }))
    .finally(() => clearTimeout(timeoutId));

  return true;
});
