require('@testing-library/jest-dom');
const { cleanup } = require('@testing-library/react');

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.body.innerHTML = '';
});
