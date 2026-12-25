import '@testing-library/jest-dom/vitest';

// jsdom lacks ResizeObserver; a no-op is enough for component tests.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
