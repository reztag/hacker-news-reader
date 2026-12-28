import React from 'react';
import { Provider } from 'react-redux';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import configureStore from 'store';
import App from './App.jsx';
import loadInitialState from 'store/middleware/localStorageMiddleware/loadInitialState';
import { FEED_CACHE_KEY, FEED_CACHE_TTL_MS } from 'store/middleware/localStorageMiddleware/feedCache';

vi.mock('react-infinite-scroll-component', () => ({
  default: ({ children, next, hasMore }) => (
    React.createElement(
      'div',
      null,
      children,
      hasMore
        ? React.createElement(
            'button',
            { type: 'button', onClick: next },
            'Load more',
          )
        : null,
    )
  ),
}));

const renderApp = (initialState = {}) => {
  const store = configureStore(initialState);
  return render(
    React.createElement(
      Provider,
      { store },
      React.createElement(App, null),
    ),
  );
};

const buildStory = id => ({
  id,
  by: `user-${id}`,
  score: id * 10,
  time: 1710000000 + id,
  title: `Story ${id}`,
  type: 'story',
  kids: [id + 100],
  url: `https://example.com/story-${id}`,
});

const createFetchResponse = value => ({
  ok: true,
  json: async () => value,
});

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('loads and renders the first page of stories', async () => {
    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse([1, 2]));
      }

      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);
      return Promise.resolve(createFetchResponse(buildStory(id)));
    });

    renderApp();

    expect(screen.getByTestId('initial-loader')).toBeInTheDocument();
    expect(screen.getByText('Fetching top stories...')).toBeInTheDocument();
    expect(await screen.findByText('Story 1')).toBeInTheDocument();
    expect(screen.getByText('Story 2')).toBeInTheDocument();
  });

  it('shows an initial error and retries successfully', async () => {
    let requestCount = 0;

    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        requestCount += 1;

        if (requestCount === 1) {
          return Promise.resolve({ ok: false, status: 500 });
        }

        return Promise.resolve(createFetchResponse([1]));
      }

      return Promise.resolve(createFetchResponse(buildStory(1)));
    });

    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed with status 500');

    fireEvent.click(screen.getByRole('button', { name: 'Retry loading stories' }));

    expect(await screen.findByText('Story 1')).toBeInTheDocument();
  });

  it('keeps loaded stories visible when loading the next page fails', async () => {
    const storyIds = Array.from({ length: 21 }, (_, index) => index + 1);

    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse(storyIds));
      }

      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);

      if (id === 21) {
        return Promise.resolve({ ok: false, status: 503 });
      }

      return Promise.resolve(createFetchResponse(buildStory(id)));
    });

    renderApp();

    expect(await screen.findByText('Story 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'No stories were returned for this page.',
    );
    expect(screen.getByText('Story 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry this page' }));

    await waitFor(() => {
      const pageRequests = global.fetch.mock.calls.filter(([url]) => url.endsWith('/item/21.json'));
      expect(pageRequests).toHaveLength(2);
    });
  });

  it('keeps the previous feed if the new first page fails and retries the refresh', async () => {
    const storyIds = Array.from({ length: 21 }, (_, index) => index + 1);
    let refreshRequests = 0;

    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        refreshRequests += 1;
        return Promise.resolve(createFetchResponse(refreshRequests === 1 ? storyIds : [22]));
      }

      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);
      return Promise.resolve(createFetchResponse(refreshRequests === 2 ? null : buildStory(id)));
    });

    renderApp();
    expect(await screen.findByText('Story 1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh stories' }));

    const retry = await screen.findByRole('button', { name: 'Retry refresh' });
    expect(screen.getByText('Story 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry this page' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(FEED_CACHE_KEY)).storyIds).toEqual(storyIds);

    fireEvent.click(retry);

    expect(await screen.findByText('Story 22')).toBeInTheDocument();
    expect(screen.queryByText('Story 1')).not.toBeInTheDocument();
    expect(refreshRequests).toBe(3);
    expect(fetchSpy.mock.calls.some(([url]) => url.endsWith('/item/21.json'))).toBe(false);
  });

  it('stops paginating after the final slice even if a story was skipped', async () => {
    const storyIds = Array.from({ length: 22 }, (_, index) => index + 1);
    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse(storyIds));
      }

      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);
      return Promise.resolve(createFetchResponse(id === 22 ? null : buildStory(id)));
    });

    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(await screen.findByText('Story 21')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('hydrates a fresh cached feed without fetching immediately', async () => {
    const fetchedAt = Date.now();

    localStorage.setItem(
      FEED_CACHE_KEY,
      JSON.stringify({
        storyIds: [1],
        stories: [buildStory(1)],
        page: 1,
        fetchedAt,
      }),
    );

    const fetchSpy = vi.spyOn(global, 'fetch');

    renderApp(loadInitialState());

    expect(screen.getByText('Story 1')).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  it('shows stale cached content immediately and revalidates it from the network', async () => {
    const fetchedAt = Date.now() - FEED_CACHE_TTL_MS - 1;

    localStorage.setItem(
      FEED_CACHE_KEY,
      JSON.stringify({
        storyIds: [1],
        stories: [buildStory(1)],
        page: 1,
        fetchedAt,
      }),
    );

    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse([2]));
      }

      return Promise.resolve(createFetchResponse(buildStory(2)));
    });

    renderApp(loadInitialState());

    expect(screen.getByText('Story 1')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Cached feed from');
    expect(screen.getByRole('button', { name: 'Refresh stories' })).toBeInTheDocument();
    expect(await screen.findByText('Story 2')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('switches Hacker News feeds when changing the feed dropdown', async () => {
    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse([1]));
      }
      if (url.endsWith('/newstories.json')) {
        return Promise.resolve(createFetchResponse([99]));
      }
      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);
      return Promise.resolve(createFetchResponse(buildStory(id)));
    });

    renderApp();
    expect(await screen.findByText('Story 1')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Select Hacker News feed' }), {
      target: { value: 'new' },
    });

    expect(await screen.findByText('Story 99')).toBeInTheDocument();
    expect(screen.queryByText('Story 1')).not.toBeInTheDocument();
  });

  it('filters loaded stories by title via the navbar search and supports keyboard shortcuts & About dialog', async () => {
    vi.spyOn(global, 'fetch').mockImplementation(url => {
      if (url.endsWith('/topstories.json')) {
        return Promise.resolve(createFetchResponse([1, 2]));
      }
      const id = Number(url.match(/item\/(\d+)\.json/)?.[1]);
      return Promise.resolve(
        createFetchResponse({
          ...buildStory(id),
          title: id === 1 ? 'Rust compiler speedups' : 'PostgreSQL indexing tips',
        }),
      );
    });

    renderApp();
    expect(await screen.findByText('Rust compiler speedups')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: '/' });
    const filterInput = screen.getByRole('searchbox', { name: 'Filter stories' });
    expect(filterInput).toHaveFocus();

    fireEvent.change(filterInput, { target: { value: 'rust' } });
    expect(screen.getByText('Rust compiler speedups')).toBeInTheDocument();
    expect(screen.queryByText('PostgreSQL indexing tips')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(screen.getByText('PostgreSQL indexing tips')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open about dialog' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close about dialog' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
