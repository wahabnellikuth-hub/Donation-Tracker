import '@testing-library/jest-dom/vitest';

// Polyfill scrollTo for jsdom
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {};
}
