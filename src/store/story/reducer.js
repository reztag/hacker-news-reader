import { actionTypes } from './actions';

const getInitialState = () => ({
  feed: 'top',
  storyIds: [],
  stories: [],
  page: 0,
  isFetching: false,
  error: '',
  pageError: '',
  refreshError: '',
  lastFetchedAt: 0,
  hasFreshCache: false,
});

const dedupeStories = stories => {
  const seenStoryIds = new Set();

  return stories.filter(story => {
    if (!story || typeof story.id !== 'number' || seenStoryIds.has(story.id)) {
      return false;
    }

    seenStoryIds.add(story.id);
    return true;
  });
};

const story = (state = getInitialState(), { type, payload }) => {
  switch (type) {
    case `${actionTypes.FETCH_STORY_IDS}_REQUEST`: {
      const nextFeed = payload?.feed || state.feed || 'top';
      const isFeedSwitch = nextFeed !== (state.feed || 'top');

      return {
        ...state,
        feed: nextFeed,
        ...(isFeedSwitch
          ? {
              storyIds: [],
              stories: [],
              page: 0,
              lastFetchedAt: 0,
              hasFreshCache: false,
            }
          : {}),
        isFetching: true,
        error: '',
        pageError: '',
        refreshError: '',
      };
    }
    case `${actionTypes.FETCH_STORIES}_REQUEST`:
      return {
        ...state,
        isFetching: true,
        pageError: '',
      };
    case `${actionTypes.FETCH_STORY_IDS}_SUCCESS`:
      return {
        ...state,
        feed: payload.feed || state.feed || 'top',
        storyIds: payload.storyIds,
        stories: dedupeStories(payload.stories),
        page: 1,
        isFetching: false,
        error: '',
        pageError: '',
        refreshError: '',
        lastFetchedAt: payload.fetchedAt,
        hasFreshCache: true,
      };
    case `${actionTypes.FETCH_STORIES}_SUCCESS`:
      return {
        ...state,
        stories: dedupeStories([...state.stories, ...payload.stories]),
        page: payload.page + 1,
        isFetching: false,
        error: '',
        pageError: '',
      };
    case `${actionTypes.FETCH_STORY_IDS}_FAILURE`:
      return {
        ...state,
        isFetching: false,
        ...(state.stories.length === 0
          ? { error: payload.message }
          : { refreshError: payload.message }),
      };
    case `${actionTypes.FETCH_STORIES}_FAILURE`:
      return {
        ...state,
        isFetching: false,
        ...(state.stories.length === 0
          ? { error: payload.message, pageError: '' }
          : { pageError: payload.message }),
      };
    default:
      return state;
  }
};

export default story;
