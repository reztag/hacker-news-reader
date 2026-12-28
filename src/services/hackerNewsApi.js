const JSON_QUERY = '.json';
const BASE_URL = 'https://hacker-news.firebaseio.com/v0';
const FETCH_TIMEOUT_MS = 10000;
export const PAGE_LIMIT = 20;

export const FEED_TYPES = {
  top: 'top',
  new: 'new',
  best: 'best',
  ask: 'ask',
  show: 'show',
};

const FEED_ENDPOINTS = {
  [FEED_TYPES.top]: 'topstories',
  [FEED_TYPES.new]: 'newstories',
  [FEED_TYPES.best]: 'beststories',
  [FEED_TYPES.ask]: 'askstories',
  [FEED_TYPES.show]: 'showstories',
};

const getPageSlice = (limit, page = 0) => ({ begin: page * limit, end: (page + 1) * limit });
const getPageValues = ({ begin, end, items }) => items.slice(begin, end);

const getJson = async path => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;

  try {
    const response = await fetch(
      `${BASE_URL}${path}`,
      controller ? { signal: controller.signal } : undefined,
    );

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw error;
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
};

const normalizeStory = story => {
  if (!story || typeof story.id !== 'number' || !story.title) {
    return null;
  }

  return story;
};

const hackerNewsApi = {
  getStoryIdsByFeed: (feed = FEED_TYPES.top) => {
    const endpoint = FEED_ENDPOINTS[feed] || FEED_ENDPOINTS[FEED_TYPES.top];
    return getJson(`/${endpoint}${JSON_QUERY}`);
  },
  getTopStoryIds: () => getJson(`/topstories${JSON_QUERY}`),
  getStory: id => getJson(`/item/${id}${JSON_QUERY}`),
};

hackerNewsApi.getStoriesByPage = async (ids, page) => {
  const { begin, end } = getPageSlice(PAGE_LIMIT, page);
  const activeIds = getPageValues({ begin, end, items: ids });
  const storyResults = await Promise.allSettled(activeIds.map(id => hackerNewsApi.getStory(id)));

  return storyResults
    .filter(result => result.status === 'fulfilled')
    .map(result => normalizeStory(result.value))
    .filter(Boolean);
};

export default hackerNewsApi;
