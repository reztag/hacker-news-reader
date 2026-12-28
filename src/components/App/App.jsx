import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeProvider } from 'styled-components';
import InfiniteScroll from 'react-infinite-scroll-component';
import Nav from 'components/Nav/index.jsx';
import List from 'components/List/index.jsx';
import Grid from 'components/Grid/index.jsx';
import Loader from 'components/Loader/index.jsx';
import storyActions from 'store/story/actions';
import { PAGE_LIMIT } from 'services/hackerNewsApi';
import { layouts, themes } from 'store/app/utils';
import { colorsDark, colorsLight } from 'styles/palette';
import { hasMoreStoriesSelector, storyStatusSelector } from 'store/story/selectors';
import { FEED_CACHE_TTL_MS } from 'store/middleware/localStorageMiddleware/feedCache';

import {
  Wrapper,
  StateCard,
  StateMessage,
  StateSubMessage,
  RetryButton,
  InlineMessage,
  LoaderMessage,
} from './styles';

const App = ({ widePreviews = false }) => {
  const dispatch = useDispatch();
  const staleRefreshAttemptedFor = useRef(null);
  const layout = useSelector(state => state.app.layout);
  const theme = useSelector(state => state.app.theme);
  const stories = useSelector(state => state.story.stories);
  const page = useSelector(state => state.story.page);
  const storyIds = useSelector(state => state.story.storyIds);
  const hasMoreStories = useSelector(hasMoreStoriesSelector);
  const { hasStories, isFetching, error, pageError, refreshError, lastFetchedAt } = useSelector(storyStatusSelector);
  const feedError = refreshError || pageError;
  // Reset InfiniteScroll's load latch when another slice of IDs has been consumed.
  const loadedIdCount = Math.min(page * PAGE_LIMIT, storyIds.length);

  useEffect(() => {
    if (isFetching) {
      return undefined;
    }

    const now = Date.now();
    const age = lastFetchedAt > 0 ? now - lastFetchedAt : FEED_CACHE_TTL_MS;
    const isStale = age >= FEED_CACHE_TTL_MS;

    if (isStale && staleRefreshAttemptedFor.current !== lastFetchedAt) {
      staleRefreshAttemptedFor.current = lastFetchedAt;
      dispatch(storyActions.fetchStoryIds());
      return undefined;
    }

    const delay = isStale ? FEED_CACHE_TTL_MS : FEED_CACHE_TTL_MS - age;
    const timerId = window.setTimeout(() => {
      staleRefreshAttemptedFor.current = lastFetchedAt;
      dispatch(storyActions.fetchStoryIds());
    }, Math.max(1000, delay));

    return () => {
      window.clearTimeout(timerId);
    };
  }, [dispatch, isFetching, lastFetchedAt]);

  useEffect(() => {
    document.body.style.backgroundColor =
      theme === themes.light ? colorsLight.background : colorsDark.background;
  }, [theme]);

  const fetchStories = () => dispatch(storyActions.fetchStories());
  const refreshStories = () => dispatch(storyActions.fetchStoryIds({ force: true }));

  return (
    <ThemeProvider theme={theme === themes.light ? colorsLight : colorsDark}>
      <div>
        <Nav />
        <Wrapper>
          {!hasStories && isFetching ? (
            <StateCard data-testid="initial-loader">
              <Loader size={88} />
              <LoaderMessage>Fetching top stories...</LoaderMessage>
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
              <InfiniteScroll
                key={lastFetchedAt}
                dataLength={loadedIdCount}
                next={fetchStories}
                hasMore={hasMoreStories && !feedError}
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
                {layout === layouts.list ? <List stories={stories} /> : <Grid stories={stories} widePreviews={widePreviews} />}
              </InfiniteScroll>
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
