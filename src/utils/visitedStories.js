import { useEffect, useState } from 'react';

export const VISITED_STORIES_KEY = '@@hackerNewsReader/storage/visited';
const MAX_VISITED_STORIES = 500;
const VISITED_CHANGE_EVENT = 'hn-reader:visited-change';

const readVisitedIds = () => {
  try {
    const raw = window.localStorage.getItem(VISITED_STORIES_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'number') : [];
  } catch {
    return [];
  }
};

export const getVisitedStorySet = () => new Set(readVisitedIds());

export const markStoryVisited = id => {
  if (typeof id !== 'number' || typeof window === 'undefined') {
    return;
  }

  const current = readVisitedIds().filter(existingId => existingId !== id);
  current.push(id);
  const bounded = current.slice(-MAX_VISITED_STORIES);

  try {
    window.localStorage.setItem(VISITED_STORIES_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore storage quota or access errors.
  }

  window.dispatchEvent(new CustomEvent(VISITED_CHANGE_EVENT, { detail: id }));
};

export const useVisitedStories = () => {
  const [visitedIds, setVisitedIds] = useState(() => getVisitedStorySet());

  useEffect(() => {
    const syncVisited = () => setVisitedIds(getVisitedStorySet());
    const handleStorage = event => {
      if (event.key === VISITED_STORIES_KEY || event.key === null) {
        syncVisited();
      }
    };

    window.addEventListener(VISITED_CHANGE_EVENT, syncVisited);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(VISITED_CHANGE_EVENT, syncVisited);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return visitedIds;
};
