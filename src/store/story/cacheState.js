export const createCachedStoryState = cache => ({
  storyIds: cache.storyIds,
  stories: cache.stories,
  page: cache.page,
  isFetching: false,
  error: '',
  pageError: '',
  refreshError: '',
  lastFetchedAt: cache.fetchedAt,
  hasFreshCache: !!cache.isFresh,
});
