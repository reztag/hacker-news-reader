import loadInitialState from './loadInitialState';
import { FEED_CACHE_KEY, FEED_CACHE_TTL_MS } from './feedCache';
import { LAYOUT_KEY, THEME_KEY } from './storageDefinitions';
import { layouts, themes } from 'store/app/utils';

describe('loadInitialState', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('fills missing app preference with default when only theme is stored', () => {
    localStorage.setItem(THEME_KEY, JSON.stringify(themes.light));

    expect(loadInitialState()).toEqual({
      app: {
        layout: layouts.list,
        theme: themes.light,
      },
    });
  });

  it('fills missing app preference with default when only layout is stored', () => {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layouts.grid));

    expect(loadInitialState()).toEqual({
      app: {
        layout: layouts.grid,
        theme: themes.dark,
      },
    });
  });

  it('hydrates a fresh feed cache into the initial story state', () => {
    const cachedFeed = {
      storyIds: [1, 2],
      stories: [{ id: 1, title: 'Cached story' }],
      page: 1,
      fetchedAt: Date.now(),
    };

    localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(cachedFeed));

    expect(loadInitialState()).toEqual({
      story: {
        feed: 'top',
        storyIds: [1, 2],
        stories: [{ id: 1, title: 'Cached story' }],
        page: 1,
        isFetching: false,
        error: '',
        pageError: '',
        refreshError: '',
        lastFetchedAt: cachedFeed.fetchedAt,
        hasFreshCache: true,
      },
    });
  });

  it('hydrates an expired feed cache so stale content remains available offline', () => {
    const fetchedAt = Date.now() - FEED_CACHE_TTL_MS - 1;

    localStorage.setItem(
      FEED_CACHE_KEY,
      JSON.stringify({
        storyIds: [1],
        stories: [{ id: 1, title: 'Expired story' }],
        page: 1,
        fetchedAt,
      }),
    );

    expect(loadInitialState()).toEqual({
      story: {
        feed: 'top',
        storyIds: [1],
        stories: [{ id: 1, title: 'Expired story' }],
        page: 1,
        isFetching: false,
        error: '',
        pageError: '',
        refreshError: '',
        lastFetchedAt: fetchedAt,
        hasFreshCache: false,
      },
    });
  });
});
