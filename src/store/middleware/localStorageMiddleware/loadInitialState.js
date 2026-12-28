import { THEME_KEY, LAYOUT_KEY } from './storageDefinitions';
import loadState from './loadState';
import { loadFeedCache } from './feedCache';
import { createCachedStoryState } from 'store/story/cacheState';
import { layouts, themes } from 'store/app/utils';

const loadInitialState = () => {
  const initialState = {};
  const layout = loadState({ storageKey: LAYOUT_KEY });
  const theme = loadState({ storageKey: THEME_KEY });
  const feedCache = loadFeedCache();

  if (layout || theme) {
    initialState.app = {
      layout: layout || layouts.list,
      theme: theme || themes.dark,
    };
  }

  if (feedCache) {
    initialState.story = createCachedStoryState(feedCache);
  }

  return initialState;
};

export default loadInitialState;
