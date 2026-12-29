import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';
import App from './App';

// Get the root element from index.html
const rootElement = document.getElementById('root');

// Check whether the root element exists
if (!rootElement) {
  throw new Error(
    'Failed to find the root element. Please check index.html.'
  );
}

// Render the React application
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);