import hackerNewsApi, { FEED_TYPES } from 'services/hackerNewsApi';
import { buildRequestCreator } from 'store/utils';
import { hasMoreStoriesSelector } from './selectors';

const NS = '@hackerNewsReader/story';

export const actionTypes = {
  FETCH_STORY_IDS: `${NS}/FETCH_STORY_IDS`,
  FETCH_STORIES: `${NS}/FETCH_STORIES`,
};

let latestFeedRequestId = 0;

const actions = {
  fetchStoryIds: buildRequestCreator(actionTypes.FETCH_STORY_IDS, async ({ request, payload = {}, dispatch, getState }) => {
    const currentState = getState().story;
    const requestedFeed = payload.feed || currentState.feed || FEED_TYPES.top;
    const isFeedSwitch = requestedFeed !== currentState.feed;

    if (currentState.isFetching && !isFeedSwitch) {
      return;
    }

    const requestId = ++latestFeedRequestId;
    dispatch(request.request({ ...payload, feed: requestedFeed }));

    try {
      const storyIds = await hackerNewsApi.getStoryIdsByFeed(requestedFeed);
      const stories = await loadStoryPage(storyIds, 0);
      if (requestId !== latestFeedRequestId) {
        return storyIds;
      }
      dispatch(request.success({ storyIds, stories, fetchedAt: Date.now(), feed: requestedFeed }));
      return storyIds;
    } catch (error) {
      if (requestId !== latestFeedRequestId) {
        return undefined;
      }
      return dispatch(request.failure({ message: error.message || 'Failed to load stories.' }));
    }
  }),
  fetchStories: buildRequestCreator(actionTypes.FETCH_STORIES, async ({ request, dispatch, getState }) => {
    const state = getState();
    const { storyIds, page, isFetching, refreshError } = state.story;

    if (isFetching || refreshError || !hasMoreStoriesSelector(state)) {
      return;
    }

    const requestId = latestFeedRequestId;
    dispatch(request.request({ page }));

    try {
      const stories = await loadStoryPage(storyIds, page);
      if (requestId !== latestFeedRequestId) {
        return undefined;
      }
      return dispatch(request.success({ stories, page }));
    } catch (error) {
      if (requestId !== latestFeedRequestId) {
        return undefined;
      }
      return dispatch(
        request.failure({
          message: error.message || 'Failed to load stories.',
          page,
        }),
      );
    }
  }),
};

const loadStoryPage = async (storyIds, page) => {
  const stories = await hackerNewsApi.getStoriesByPage(storyIds, page);

  if (!stories.length) {
    throw new Error('No stories were returned for this page.');
  }

  return stories;
};

export default actions;
