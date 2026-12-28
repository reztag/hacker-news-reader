import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import actions from 'store/app/actions';
import storyActions from 'store/story/actions';
import { FEED_CACHE_TTL_MS } from 'store/middleware/localStorageMiddleware/feedCache';
import Nav from './Nav.jsx';

const ConnectedNav = ({
  feed,
  onSelectFeed,
  filterQuery,
  onFilterChange,
  isSearchOpen,
  onToggleSearch,
  searchInputRef,
}) => {
  const dispatch = useDispatch();
  const layout = useSelector(state => state.app.layout);
  const theme = useSelector(state => state.app.theme);
  const lastFetchedAt = useSelector(state => state.story.lastFetchedAt);
  const hasStories = useSelector(state => state.story.stories.length > 0);
  const isRefreshing = useSelector(state => state.story.isFetching);
  const refreshError = useSelector(state => state.story.refreshError);
  const [clock, setClock] = useState(Date.now());
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setClock(Date.now());
    }, 60 * 1000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.clearInterval(timerId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isOffline = !isOnline || Boolean(refreshError);
  const showStaleStatus =
    hasStories && lastFetchedAt > 0 && (isOffline || clock - lastFetchedAt >= FEED_CACHE_TTL_MS);

  return (
    <Nav
      layout={layout}
      theme={theme}
      feed={feed}
      onSelectFeed={onSelectFeed}
      filterQuery={filterQuery}
      onFilterChange={onFilterChange}
      isSearchOpen={isSearchOpen}
      onToggleSearch={onToggleSearch}
      searchInputRef={searchInputRef}
      lastFetchedAt={lastFetchedAt}
      showStaleStatus={showStaleStatus}
      isOffline={isOffline}
      isRefreshing={isRefreshing}
      onRefresh={() => dispatch(storyActions.fetchStoryIds({ feed, force: true }))}
      setTheme={nextTheme => dispatch(actions.setTheme({ theme: nextTheme }))}
      setLayout={nextLayout => dispatch(actions.setLayout({ layout: nextLayout }))}
    />
  );
};

export default ConnectedNav;
