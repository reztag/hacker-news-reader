import React from 'react';
import PropTypes from 'prop-types';
import { layouts, themes } from 'store/app/utils';
import formatElapsedTime from 'utils/formatElapsedTime';

import {
  Header,
  Spacer,
  NavSection,
  CenterSection,
  RightSection,
  Content,
  Brand,
  ControlButton,
  ControlIcon,
  ControlLabel,
  StatusPill,
  StatusText,
  FeedSelectWrapper,
  FeedSelect,
  FeedSelectChevron,
  SearchPill,
  SearchInput,
  SearchClearButton,
  IconControlButton,
  ModalBackdrop,
  ModalDialog,
  ModalHeader,
  ModalTitle,
  ModalCloseButton,
  ModalBody,
  ModalList,
  ModalLink,
} from './styles';

const GridIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z" fill="currentColor" />
  </svg>
);

const ListIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 6h2v2H5Zm4 0h10v2H9Zm-4 5h2v2H5Zm4 0h10v2H9Zm-4 5h2v2H5Zm4 0h10v2H9Z" fill="currentColor" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 5V2m0 20v-3m7-7h3M2 12h3m11.95 4.95 2.12 2.12M4.93 4.93l2.12 2.12m9.9-2.12-2.12 2.12M7.05 16.95l-2.12 2.12M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M20 14.5A8.5 8.5 0 0 1 9.5 4A8.5 8.5 0 1 0 20 14.5Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const InfoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 17v-5m0-4h.01M12 22a10 10 0 1 1 0-20a10 10 0 0 1 0 20Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const RefreshIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M11 19a8 8 0 1 0 0-16a8 8 0 0 0 0 16Zm10 2-4.35-4.35"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChevronDownIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="m6 9 6 6 6-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const FEED_OPTIONS = [
  { id: 'top', label: 'Top' },
  { id: 'new', label: 'New' },
  { id: 'best', label: 'Best' },
  { id: 'ask', label: 'Ask' },
  { id: 'show', label: 'Show' },
];

const Nav = ({
  layout,
  theme,
  feed = 'top',
  onSelectFeed,
  filterQuery = '',
  onFilterChange,
  isSearchOpen = false,
  onToggleSearch,
  searchInputRef,
  setLayout,
  setTheme,
  lastFetchedAt = 0,
  showStaleStatus = false,
  isOffline = false,
  onRefresh,
  isRefreshing = false,
}) => {
  const elapsed = formatElapsedTime(lastFetchedAt);
  const [isSpinning, setIsSpinning] = React.useState(false);
  const [isAboutOpen, setIsAboutOpen] = React.useState(false);
  const spinTimerRef = React.useRef(null);

  React.useEffect(
    () => () => {
      if (spinTimerRef.current) {
        window.clearTimeout(spinTimerRef.current);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!isAboutOpen) {
      return undefined;
    }

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        setIsAboutOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAboutOpen]);

  const handleRefresh = React.useCallback(() => {
    if (isRefreshing) {
      return;
    }
    if (!isSpinning) {
      setIsSpinning(true);
      spinTimerRef.current = window.setTimeout(() => {
        setIsSpinning(false);
        spinTimerRef.current = null;
      }, 1000);
    }
    onRefresh();
  }, [isRefreshing, isSpinning, onRefresh]);

  const spinningClass = isSpinning || isRefreshing ? 'spinning' : '';
  const statusText = isOffline
    ? `Offline. Cached feed from ${elapsed} ago`
    : `Cached feed from ${elapsed} ago`;

  return (
    <div>
      <Header>
        <Content>
          <NavSection>
            <Brand>{'// Hacker News Reader'}</Brand>
            {onSelectFeed ? (
              <FeedSelectWrapper>
                <FeedSelect
                  aria-label="Select Hacker News feed"
                  value={feed}
                  onChange={event => onSelectFeed(event.target.value)}
                >
                  {FEED_OPTIONS.map(option => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </FeedSelect>
                <FeedSelectChevron aria-hidden="true">
                  <ChevronDownIcon />
                </FeedSelectChevron>
              </FeedSelectWrapper>
            ) : null}
          </NavSection>
          <CenterSection>
            {isSearchOpen || filterQuery ? (
              <SearchPill>
                <SearchInput
                  ref={searchInputRef}
                  type="search"
                  aria-label="Filter stories"
                  placeholder="Filter stories... (/)"
                  value={filterQuery}
                  onChange={event => onFilterChange?.(event.target.value)}
                />
                <SearchClearButton
                  type="button"
                  aria-label={filterQuery ? 'Clear filter' : 'Close filter'}
                  onClick={() => {
                    onFilterChange?.('');
                    if (!filterQuery) {
                      onToggleSearch?.(false);
                    }
                  }}
                >
                  &times;
                </SearchClearButton>
              </SearchPill>
            ) : showStaleStatus ? (
              <StatusPill role="status" aria-live="polite">
                <span aria-hidden="true" style={{ fontSize: '15px', display: 'flex', alignItems: 'center' }}>{'\u26A0\uFE0F'}</span>
                <StatusText>{statusText}</StatusText>
              </StatusPill>
            ) : null}
          </CenterSection>
          <RightSection>
          {onToggleSearch ? (
            <IconControlButton
              type="button"
              aria-label="Toggle story filter"
              aria-pressed={isSearchOpen || Boolean(filterQuery)}
              title="Filter stories (/)"
              onClick={() => onToggleSearch()}
            >
              <ControlIcon>
                <SearchIcon />
              </ControlIcon>
            </IconControlButton>
          ) : null}
          <ControlButton
            type="button"
            aria-label="Refresh stories"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <ControlIcon>
              <RefreshIcon className={spinningClass} />
            </ControlIcon>
            <ControlLabel>Refresh</ControlLabel>
          </ControlButton>
          <ControlButton type="button" aria-label={`Switch to ${layout === layouts.list ? 'grid' : 'list'} view`} onClick={() => setLayout(layout === layouts.list ? layouts.grid : layouts.list)}>
            <ControlIcon>
              {layout === layouts.list ? <ListIcon /> : <GridIcon />}
            </ControlIcon>
            <ControlLabel>{layout === layouts.list ? 'List' : 'Grid'}</ControlLabel>
          </ControlButton>
          <ControlButton type="button" aria-label={`Switch to ${theme === themes.light ? 'dark' : 'light'} mode`} onClick={() => setTheme(theme === themes.light ? themes.dark : themes.light)}>
            <ControlIcon>
              {theme === themes.light ? <SunIcon /> : <MoonIcon />}
            </ControlIcon>
            <ControlLabel>{theme === themes.light ? 'Light' : 'Dark'}</ControlLabel>
          </ControlButton>
          <ControlButton type="button" aria-label="Open about dialog" onClick={() => setIsAboutOpen(true)}>
            <ControlIcon>
              <InfoIcon />
            </ControlIcon>
            <ControlLabel>About</ControlLabel>
          </ControlButton>
          </RightSection>
        </Content>
      </Header>
      <Spacer />
      {isAboutOpen ? (
        <ModalBackdrop onClick={() => setIsAboutOpen(false)}>
          <ModalDialog
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-dialog-title"
            onClick={event => event.stopPropagation()}
          >
            <ModalHeader>
              <ModalTitle id="about-dialog-title">Hacker News Reader</ModalTitle>
              <ModalCloseButton
                type="button"
                aria-label="Close about dialog"
                onClick={() => setIsAboutOpen(false)}
              >
                &times;
              </ModalCloseButton>
            </ModalHeader>
            <ModalBody>
              <p>A Chromium Manifest V3 new-tab reader for Hacker News with cached feeds and link previews.</p>
              <ModalList>
                <li>Feed &amp; preview cache TTL: 1 hour (auto-revalidates when stale)</li>
                <li>Shortcuts: <code>/</code> filter, <code>r</code> refresh, <code>g</code> toggle layout, <code>t</code> toggle theme</li>
              </ModalList>
              <p>
                Source:{' '}
                <ModalLink
                  href="https://github.com/reztag/hacker-news-reader"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  github.com/reztag/hacker-news-reader
                </ModalLink>
              </p>
            </ModalBody>
          </ModalDialog>
        </ModalBackdrop>
      ) : null}
    </div>
  );
};

Nav.propTypes = {
  layout: PropTypes.string.isRequired,
  theme: PropTypes.string.isRequired,
  feed: PropTypes.string,
  onSelectFeed: PropTypes.func,
  filterQuery: PropTypes.string,
  onFilterChange: PropTypes.func,
  isSearchOpen: PropTypes.bool,
  onToggleSearch: PropTypes.func,
  searchInputRef: PropTypes.shape({ current: PropTypes.any }),
  setLayout: PropTypes.func.isRequired,
  setTheme: PropTypes.func.isRequired,
  lastFetchedAt: PropTypes.number,
  showStaleStatus: PropTypes.bool,
  isOffline: PropTypes.bool,
  onRefresh: PropTypes.func.isRequired,
  isRefreshing: PropTypes.bool,
};

export default Nav;
