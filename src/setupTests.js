import '@testing-library/jest-dom/vitest';

// Use JSDOM storage even when Node provides its own global localStorage.
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: globalThis.jsdom.window.localStorage,
});
