import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { DEMO } from './api/products.js';
import './App.css';

// HashRouter keeps routes working on GitHub Pages without server config.
// The hosted demo uses MemoryRouter (no URL changes) because it runs inside a preview frame.
const Router = DEMO ? MemoryRouter : HashRouter;

createRoot(document.getElementById('root')).render(
  <Router>
    <CartProvider>
      <App />
    </CartProvider>
  </Router>
);
