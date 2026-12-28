import { createSelector } from 'reselect';
import { PAGE_LIMIT } from 'services/hackerNewsApi';

const storyIdsSelector = state => state.story.storyIds;
const storiesSelector = state => state.story.stories;
const errorSelector = state => state.story.error;
const pageErrorSelector = state => state.story.pageError;
const refreshErrorSelector = state => state.story.refreshError;
const pageSelector = state => state.story.page;
const isFetchingSelector = state => state.story.isFetching;
const lastFetchedAtSelector = state => state.story.lastFetchedAt;
const hasFreshCacheSelector = state => state.story.hasFreshCache;

export const hasMoreStoriesSelector = createSelector(
  storyIdsSelector,
  pageSelector,
  (storyIds, page) => page * PAGE_LIMIT < storyIds.length,
);

export const storyStatusSelector = createSelector(
  storiesSelector,
  isFetchingSelector,
  errorSelector,
  pageErrorSelector,
  refreshErrorSelector,
  lastFetchedAtSelector,
  hasFreshCacheSelector,
  (stories, isFetching, error, pageError, refreshError, lastFetchedAt, hasFreshCache) => ({
    hasStories: stories.length > 0,
    isFetching,
    error,
    pageError,
    refreshError,
    lastFetchedAt,
    hasFreshCache,
  }),
);
