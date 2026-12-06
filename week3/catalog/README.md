# Aurum Store: E-Commerce Product Catalog

A product catalog built with React, React Router and a REST API, for the InternCareerPath Full Stack Web Development internship (Project 3).

**Live demo:** _add your deployed URL here_

## Features
- Browse products loaded from a REST API (DummyJSON)
- Search by name or description, filter by category, sort by price or rating
- Search and category are stored in the URL, so a filtered view survives a reload
- Product detail pages (`/product/:id`) with quantity picker
- Shopping cart: add, change quantity, remove, clear, live total and item count
- Cart is saved in localStorage, so it survives a page refresh
- Loading, empty and error states, plus offline fallback data if the API is down
- Responsive layout for phone, tablet and desktop

## Tech stack
| Area | Choice |
|------|--------|
| UI | React 18 |
| Routing | React Router v6 (`HashRouter`) |
| Cart state | Context API + `useReducer` |
| Data | `fetch` to the DummyJSON REST API |
| Build tool | Vite |
| Styling | Plain CSS |

## How to run

**You need:** [Node.js](https://nodejs.org) version 18 or newer (check with `node -v`) and an internet connection for the first install.

1. Unzip the project and open the folder in a terminal (or VS Code terminal).
2. Install packages:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open the address shown in the terminal, usually `http://localhost:5173`.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the app with live reload |
| `npm run build` | Creates the production site in `dist/` |
| `npm run preview` | Serves the production build locally to test it |

### Troubleshooting
- **`npm: command not found`:** install Node.js, then reopen the terminal.
- **Port already in use:** Vite picks the next free port; use the address it prints.
- **Only emoji tiles, no photos:** the API could not be reached, so sample products are shown. Check your internet connection and refresh.
- **Blank page after deploying:** make sure you uploaded the contents of `dist/`, not the project folder.

## Project structure
```
aurum-catalog/
├── index.html                  Page shell Vite builds from
├── package.json                Dependencies and scripts
├── vite.config.js              Vite config (relative base for easy hosting)
├── .env.demo                   Demo-mode switch (used only for the hosted preview)
└── src/
    ├── main.jsx                Starts React, sets up the router and cart provider
    ├── App.jsx                 Navbar plus the route table
    ├── App.css                 All styles
    ├── api/
    │   └── products.js         REST calls: getProducts(), getProduct(id), data cleanup
    ├── data/
    │   └── fallbackProducts.js Sample products used if the API fails
    ├── context/
    │   └── CartContext.jsx     Cart reducer, provider, useCart() hook
    ├── components/
    │   ├── Navbar.jsx          Brand, links and live cart count
    │   ├── ProductCard.jsx     One product tile in the grid
    │   └── ProductImage.jsx    Photo with an emoji fallback
    └── pages/
        ├── Catalog.jsx         Search, category filter, sort, product grid
        ├── ProductDetail.jsx   Single product view
        └── Cart.jsx            Cart lines, quantities, totals
```

## How it works

### Routes
| Path | Page | Purpose |
|------|------|---------|
| `/` | Catalog | List, search, filter and sort products |
| `/product/:id` | ProductDetail | Show one product and add it to the cart |
| `/cart` | Cart | Review and edit the cart |
| `*` | Not found | Friendly message for unknown paths |

### Data flow
1. `Catalog` calls `getProducts()` in `src/api/products.js`, which requests `GET https://dummyjson.com/products?limit=100`.
2. Each product is converted into the shape the UI uses (`normalize`), so UI code never depends on API field names.
3. If the request fails or takes longer than 6 seconds, sample data is used and a notice is shown.
4. Search text and category are read from the URL (`useSearchParams`). The list is filtered and sorted with `useMemo`.

### Cart state
- `CartContext.jsx` holds the cart in a reducer with four actions: `add`, `setQty`, `remove`, `clear`.
- Any component can call `useCart()` to read `items`, `count`, `total` and the action helpers.
- The cart is written to localStorage on every change and read back on startup.
- Quantity is limited to 1 to 10 per product.

### REST API used
[DummyJSON](https://dummyjson.com/docs/products): free, no key needed.
- `GET /products?limit=100` for the list
- `GET /products/:id` for one product

To use a different API, change only `src/api/products.js`, mainly the `normalize` function.

## Deploy
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** run `npm run build` and publish the contents of `dist/`. `HashRouter` means no extra server setup is needed.

## Ideas to extend
- Pagination or infinite scroll
- Wishlist page
- Price range filter
- A real checkout form and order summary
- Your own backend (Node, Express, MongoDB) in place of DummyJSON

## What I learned
_Add 3 to 4 lines in your own words: challenges, decisions (for example why Context + useReducer for the cart, why keep filters in the URL), and what you would improve._
