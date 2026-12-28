import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeProvider } from 'styled-components';
import InfiniteScroll from 'react-infinite-scroll-component';
import Nav from 'components/Nav/index.jsx';
import List from 'components/List/index.jsx';
import Grid from 'components/Grid/index.jsx';
import Loader from 'components/Loader/index.jsx';
import appActions from 'store/app/actions';
import storyActions from 'store/story/actions';
import { FEED_TYPES, PAGE_LIMIT } from 'services/hackerNewsApi';
import { layouts, themes } from 'store/app/utils';
import { colorsDark, colorsLight } from 'styles/palette';
import { hasMoreStoriesSelector, storyStatusSelector } from 'store/story/selectors';
import { FEED_CACHE_TTL_MS } from 'store/middleware/localStorageMiddleware/feedCache';
import getSiteHostname from 'utils/getSiteHostname';
import { useVisitedStories } from 'utils/visitedStories';

import {
  Wrapper,
  Toolbar,
  FeedTabs,
  FeedTab,
  FilterBox,
  FilterInput,
  ClearFilterButton,
  StateCard,
  StateMessage,
  StateSubMessage,
  RetryButton,
  InlineMessage,
  LoaderMessage,
} from './styles';

const FEED_OPTIONS = [
  { id: FEED_TYPES.top, label: 'Top' },
  { id: FEED_TYPES.new, label: 'New' },
  { id: FEED_TYPES.best, label: 'Best' },
  { id: FEED_TYPES.ask, label: 'Ask' },
  { id: FEED_TYPES.show, label: 'Show' },
];

const isEditableTarget = target => {
  if (!target) {
    return false;
  }
  const tagName = target.tagName?.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    Boolean(target.isContentEditable)
  );
};

const App = ({ widePreviews = false }) => {
  const dispatch = useDispatch();
  const staleRefreshAttemptedFor = useRef(null);
  const filterInputRef = useRef(null);
  const [filterQuery, setFilterQuery] = useState('');
  const visitedIds = useVisitedStories();
  const layout = useSelector(state => state.app.layout);
  const theme = useSelector(state => state.app.theme);
  const feed = useSelector(state => state.story.feed || FEED_TYPES.top);
  const stories = useSelector(state => state.story.stories);
  const page = useSelector(state => state.story.page);
  const storyIds = useSelector(state => state.story.storyIds);
  const hasMoreStories = useSelector(hasMoreStoriesSelector);
  const { hasStories, isFetching, error, pageError, refreshError, lastFetchedAt } = useSelector(storyStatusSelector);
  const feedError = refreshError || pageError;
  // Reset InfiniteScroll's load latch when another slice of IDs has been consumed.
  const loadedIdCount = Math.min(page * PAGE_LIMIT, storyIds.length);
  const normalizedFilter = filterQuery.trim().toLowerCase();

  const visibleStories = useMemo(() => {
    if (!normalizedFilter) {
      return stories;
    }

    return stories.filter(story => {
      const titleMatch = story.title?.toLowerCase().includes(normalizedFilter);
      const authorMatch = story.by?.toLowerCase().includes(normalizedFilter);
      const hostMatch = getSiteHostname(story.url)?.toLowerCase().includes(normalizedFilter);
      return Boolean(titleMatch || authorMatch || hostMatch);
    });
  }, [normalizedFilter, stories]);

  useEffect(() => {
    if (isFetching) {
      return undefined;
    }

    const now = Date.now();
    const age = lastFetchedAt > 0 ? now - lastFetchedAt : FEED_CACHE_TTL_MS;
    const isStale = age >= FEED_CACHE_TTL_MS;
    const attemptKey = `${feed}:${lastFetchedAt}`;

    if (isStale && staleRefreshAttemptedFor.current !== attemptKey) {
      staleRefreshAttemptedFor.current = attemptKey;
      dispatch(storyActions.fetchStoryIds({ feed }));
      return undefined;
    }

    const delay = isStale ? FEED_CACHE_TTL_MS : FEED_CACHE_TTL_MS - age;
    const timerId = window.setTimeout(() => {
      staleRefreshAttemptedFor.current = attemptKey;
      dispatch(storyActions.fetchStoryIds({ feed }));
    }, Math.max(1000, delay));

    return () => {
      window.clearTimeout(timerId);
    };
  }, [dispatch, feed, isFetching, lastFetchedAt]);

  useEffect(() => {
    document.body.style.backgroundColor =
      theme === themes.light ? colorsLight.background : colorsDark.background;
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      if (event.key === 'Escape' && document.activeElement === filterInputRef.current) {
        setFilterQuery('');
        filterInputRef.current?.blur();
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.key === '/') {
        event.preventDefault();
        filterInputRef.current?.focus();
      } else if (event.key === 'r') {
        dispatch(storyActions.fetchStoryIds({ feed, force: true }));
      } else if (event.key === 'g') {
        dispatch(appActions.setLayout({ layout: layout === layouts.list ? layouts.grid : layouts.list }));
      } else if (event.key === 't') {
        dispatch(appActions.setTheme({ theme: theme === themes.light ? themes.dark : themes.light }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, feed, layout, theme]);

  const fetchStories = () => dispatch(storyActions.fetchStories());
  const refreshStories = () => dispatch(storyActions.fetchStoryIds({ feed, force: true }));
  const selectFeed = nextFeed => {
    if (nextFeed === feed) {
      return;
    }
    setFilterQuery('');
    staleRefreshAttemptedFor.current = `${nextFeed}:0`;
    dispatch(storyActions.fetchStoryIds({ feed: nextFeed, force: true }));
  };

  return (
    <ThemeProvider theme={theme === themes.light ? colorsLight : colorsDark}>
      <div>
        <Nav />
        <Wrapper>
          <Toolbar>
            <FeedTabs role="tablist" aria-label="Hacker News feeds">
              {FEED_OPTIONS.map(option => (
                <FeedTab
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={feed === option.id}
                  $active={feed === option.id}
                  onClick={() => selectFeed(option.id)}
                >
                  {option.label}
                </FeedTab>
              ))}
            </FeedTabs>
            <FilterBox>
              <FilterInput
                ref={filterInputRef}
                type="search"
                aria-label="Filter stories"
                placeholder="Filter stories... (/)"
                value={filterQuery}
                onChange={event => setFilterQuery(event.target.value)}
              />
              {filterQuery ? (
                <ClearFilterButton
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => setFilterQuery('')}
                >
                  &times;
                </ClearFilterButton>
              ) : null}
            </FilterBox>
          </Toolbar>

          {!hasStories && isFetching ? (
            <StateCard data-testid="initial-loader">
              <Loader size={88} />
              <LoaderMessage>{`Fetching ${feed} stories...`}</LoaderMessage>
            </StateCard>
          ) : null}

          {!hasStories && error ? (
            <StateCard role="alert">
              <StateMessage>
                <span aria-hidden="true" style={{ fontSize: '24px' }}>{'\u2757\u2757\u2757'}</span>
                {error}
              </StateMessage>
              <StateSubMessage>
                Please connect to the internet and click the button below to refresh.
              </StateSubMessage>
              <RetryButton type="button" onClick={refreshStories}>
                Retry loading stories
              </RetryButton>
            </StateCard>
          ) : null}

          {hasStories ? (
            <>
              {normalizedFilter && visibleStories.length === 0 ? (
                <InlineMessage role="status">
                  <StateSubMessage>{`No loaded stories match "${filterQuery.trim()}".`}</StateSubMessage>
                  <RetryButton
                    type="button"
                    onClick={() => setFilterQuery('')}
                    style={{ fontSize: '14px', padding: '8px 16px' }}
                  >
                    Clear filter
                  </RetryButton>
                </InlineMessage>
              ) : (
                <InfiniteScroll
                  key={`${feed}:${lastFetchedAt}`}
                  dataLength={loadedIdCount}
                  next={fetchStories}
                  hasMore={hasMoreStories && !feedError && !normalizedFilter}
                  loader={
                    <InlineMessage>
                      <Loader size={88} />
                      <LoaderMessage>Loading stories...</LoaderMessage>
                    </InlineMessage>
                  }
                  style={{
                    height: '100%',
                    overflow: 'visible',
                  }}
                >
                  {layout === layouts.list ? (
                    <List stories={visibleStories} visitedIds={visitedIds} />
                  ) : (
                    <Grid stories={visibleStories} widePreviews={widePreviews} visitedIds={visitedIds} />
                  )}
                </InfiniteScroll>
              )}
              {feedError ? (
                <InlineMessage role="status">
                  <StateMessage style={{ fontSize: '18px' }}>
                    <span aria-hidden="true">{'\u2757'}</span>
                    {feedError}
                  </StateMessage>
                  <RetryButton
                    type="button"
                    onClick={refreshError ? refreshStories : fetchStories}
                    style={{ fontSize: '14px', padding: '8px 16px' }}
                  >
                    {refreshError ? 'Retry refresh' : 'Retry this page'}
                  </RetryButton>
                </InlineMessage>
              ) : null}
            </>
          ) : null}
        </Wrapper>
      </div>
    </ThemeProvider>
  );
};

App.propTypes = {
  widePreviews: PropTypes.bool,
};

export default App;
