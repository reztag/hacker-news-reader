import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import configureStore from 'store';
import App from 'components/App/App.jsx';
import GlobalStyles from 'styles/globals';
import loadInitialState from 'store/middleware/localStorageMiddleware/loadInitialState';
import { layouts, themes } from 'store/app/utils';

const previewMode = new URLSearchParams(window.location.search).get('preview');
const widePreviews = previewMode === 'wide' ||
  (previewMode !== 'standard' && Boolean(window.chrome?.runtime?.id));
const initialState = loadInitialState();
if (previewMode === 'wide') {
  initialState.app = { ...initialState.app, theme: initialState.app?.theme ?? themes.dark, layout: layouts.grid };
}
const store = configureStore(initialState);
const rootElement = document.getElementById('root');
const root = createRoot(rootElement);

root.render(
  <React.StrictMode>
    <Provider store={store}>
      <GlobalStyles />
      <App widePreviews={widePreviews} />
    </Provider>
  </React.StrictMode>,
);
