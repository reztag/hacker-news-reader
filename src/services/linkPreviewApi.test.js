import linkPreviewApi, { __resetPreviewCacheForTests } from './linkPreviewApi';

const CACHE_KEY = '@@hackerNewsReader/storage/previewCache';

describe('linkPreviewApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    __resetPreviewCacheForTests();
    vi.useRealTimers();
  });

  it('returns a metadata image url when the preview API resolves', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><head><meta property="og:image" content="/preview.png"></head><body></body></html>',
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article')).resolves.toBe(
      'https://example.com/preview.png',
    );
  });

  it('returns an empty string when no metadata image is available', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => '<html><head></head><body></body></html>',
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-2')).resolves.toBe('');
  });

  it('keeps social previews separate from cached body images and GitHub avatars', async () => {
    const url = 'https://github.com/example/project';
    const avatar = 'https://avatars.githubusercontent.com/u/123';
    const socialImage = 'https://opengraph.githubassets.com/abc/example/project';
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => `<meta property="og:image" content="${avatar}">
        <meta name="twitter:image" content="${socialImage}"><img src="${avatar}">`,
    });

    await expect(linkPreviewApi.getPreviewImage(url)).resolves.toBe(avatar);
    await expect(linkPreviewApi.getSocialPreviewImage(url)).resolves.toBe(socialImage);
  });

  it('returns no social preview when the page only has an image in its body', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => '<main><img src="/logo.png"></main>',
    });

    await expect(linkPreviewApi.getSocialPreviewImage('https://example.com/logo')).resolves.toBe('');
  });

  it('returns an empty string when the page fetch fails', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => '',
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-3')).resolves.toBe('');
  });

  it('upgrades insecure preview image urls to https', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><head><meta property="og:image" content="http://osintradar.com/img/osr-full.png"></head><body></body></html>',
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-7')).resolves.toBe(
      'https://osintradar.com/img/osr-full.png',
    );
  });

  it('uses a fresh persisted preview cache without refetching', async () => {
    localStorage.setItem(
      '@@hackerNewsReader/storage/previewCache',
      JSON.stringify({
        'https://example.com/article-4': {
          imageUrl: 'https://example.com/cached.png',
          fetchedAt: Date.now(),
        },
      }),
    );

    const fetchSpy = vi.spyOn(global, 'fetch');

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-4')).resolves.toBe(
      'https://example.com/cached.png',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('uses a persisted miss cache without refetching', async () => {
    localStorage.setItem(
      '@@hackerNewsReader/storage/previewCache',
      JSON.stringify({
        'https://example.com/article-5': {
          imageUrl: '',
          fetchedAt: Date.now(),
        },
      }),
    );

    const fetchSpy = vi.spyOn(global, 'fetch');

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-5')).resolves.toBe('');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('normalizes insecure cached preview image urls to https without refetching', async () => {
    localStorage.setItem(
      '@@hackerNewsReader/storage/previewCache',
      JSON.stringify({
        'https://example.com/article-6': {
          imageUrl: 'http://osintradar.com/img/osr-full.png',
          fetchedAt: Date.now(),
        },
      }),
    );

    const fetchSpy = vi.spyOn(global, 'fetch');

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-6')).resolves.toBe(
      'https://osintradar.com/img/osr-full.png',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns a stale cached preview immediately and refreshes it in the background', async () => {
    vi.useFakeTimers();
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        'https://example.com/article-8': {
          imageUrl: 'https://example.com/expired.png',
          fetchedAt: Date.now() - 60 * 60 * 1000 - 1,
        },
      }),
    );

    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><head><meta property="og:image" content="/fresh.png"></head><body></body></html>',
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/article-8')).resolves.toBe(
      'https://example.com/expired.png',
    );

    await vi.runAllTimersAsync();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(localStorage.getItem(CACHE_KEY))['https://example.com/article-8']
        .imageUrl,
    ).toBe('https://example.com/fresh.png');
  });

  it('batches preview writes and preserves entries saved since this tab loaded', async () => {
    vi.useFakeTimers();
    const storedEntry = { imageUrl: 'https://example.com/other.png', fetchedAt: Date.now() };
    const urls = Array.from({ length: 20 }, (_, index) => `https://example.com/article-${index}`);
    const readSpy = vi.spyOn(Storage.prototype, 'getItem');
    const writeSpy = vi.spyOn(Storage.prototype, 'setItem');
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => '<meta property="og:image" content="/preview.png">',
    });

    await Promise.all(urls.map(url => linkPreviewApi.getPreviewImage(url)));
    await linkPreviewApi.getPreviewImage(urls[0]);
    expect(fetchSpy).toHaveBeenCalledTimes(20);
    expect(readSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy).not.toHaveBeenCalled();

    localStorage.setItem(CACHE_KEY, JSON.stringify({ 'https://example.com/other-article': storedEntry }));
    writeSpy.mockClear();
    window.dispatchEvent(new Event('pagehide'));

    expect(readSpy).toHaveBeenCalledTimes(2);
    expect(writeSpy).toHaveBeenCalledTimes(1);
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    expect(Object.keys(saved)).toHaveLength(21);
    expect(saved['https://example.com/other-article']).toEqual(storedEntry);
  });

  it('caps the persisted cache and still displays inline images without caching them', async () => {
    vi.useFakeTimers();
    const inlineImage = 'data:image/png;base64,abcd';
    const inlineArticle = 'https://example.com/inline';
    const storedEntries = Object.fromEntries(Array.from({ length: 280 }, (_, index) => [
      `https://example.com/article-${index}`,
      { imageUrl: 'https://example.com/preview.png', fetchedAt: Date.now() - 300 + index },
    ]));
    storedEntries[inlineArticle] = { imageUrl: inlineImage, fetchedAt: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(storedEntries));
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => `<meta property="og:image" content="${inlineImage}">`,
    });

    await expect(linkPreviewApi.getPreviewImage(inlineArticle)).resolves.toBe(inlineImage);
    await vi.runAllTimersAsync();

    expect(fetchSpy).toHaveBeenCalledOnce();
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    expect(Object.keys(saved)).toHaveLength(256);
    expect(saved[inlineArticle]).toBeUndefined();
    expect(saved['https://example.com/article-0']).toBeUndefined();
    expect(saved['https://example.com/article-279']).toBeDefined();
  });

  it('decodes HTML entities and ignores meta tags inside comments or scripts', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html; charset=utf-8' },
      text: async () => `
        <html>
          <head>
            <!-- <meta property="og:image" content="https://example.com/commented.png"> -->
            <script>const x = '<meta property="og:image" content="https://example.com/script.png">';</script>
            <meta name="description" content="a > b &#9999999; &#x110000;">
            <META data-note="x > y" PROPERTY='og:image' CONTENT="https://example.com/img.png?w=800&amp;q=80" />
          </head>
        </html>`,
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/entities')).resolves.toBe(
      'https://example.com/img.png?w=800&q=80',
    );
  });

  it('skips non-HTML responses such as PDFs', async () => {
    const textSpy = vi.fn();
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/pdf' },
      text: textSpy,
    });

    await expect(linkPreviewApi.getPreviewImage('https://example.com/paper.pdf')).resolves.toBe('');
    expect(textSpy).not.toHaveBeenCalled();
  });

  it('caps concurrent preview fetches to avoid saturating connections', async () => {
    let active = 0;
    let peakActive = 0;

    vi.spyOn(global, 'fetch').mockImplementation(
      () =>
        new Promise(resolve => {
          active += 1;
          peakActive = Math.max(peakActive, active);
          setTimeout(() => {
            active -= 1;
            resolve({
              ok: true,
              text: async () => '<meta property="og:image" content="https://example.com/p.png">',
            });
          }, 5);
        }),
    );

    const urls = Array.from({ length: 14 }, (_, index) => `https://example.com/pool-${index}`);
    const results = await Promise.all(urls.map(url => linkPreviewApi.getPreviewImage(url)));

    expect(results.every(url => url === 'https://example.com/p.png')).toBe(true);
    expect(peakActive).toBeLessThanOrEqual(6);
  });
});
