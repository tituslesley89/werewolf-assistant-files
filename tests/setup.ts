import { afterEach, beforeEach } from 'vitest';

class ResizeObserverStub {
  observe() {
    return this;
  }

  unobserve() {
    return this;
  }

  disconnect() {
    return this;
  }
}

globalThis.ResizeObserver = ResizeObserverStub;
Object.defineProperty(window, 'visualViewport', { value: new EventTarget(), configurable: true });
window.scrollTo = () => undefined;
Element.prototype.scrollIntoView = () => undefined;

beforeEach(() => localStorage.clear());
afterEach(() => {
  document.body.innerHTML = '';
});
