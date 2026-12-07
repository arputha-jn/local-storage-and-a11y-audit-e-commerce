import React, { useRef } from 'react';
import { usePersistedCatalog } from './usePersistedCatalog';

const TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'apparel', label: 'Apparel' },
  { id: 'home', label: 'Home & Kitchen' },
];

export function AccessibleCatalog({ products20k }) {
  const {
    filteredProducts,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    bookmarkSet,
    toggleBookmark,
    metrics,
  } = usePersistedCatalog(products20k);

  const tabRefs = useRef([]);

  // WAI-ARIA Roving Tabindex Keyboard Navigation for Category Tabs
  const handleTabKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIndex];
      setFilters((f) => ({ ...f, category: nextTab.id }));
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <main className="a11y-catalog" aria-labelledby="catalog-heading">
      <header className="catalog-header">
        <h1 id="catalog-heading">Product Catalogue</h1>

        {/* Accessible Search Input */}
        <div className="search-group">
          <label htmlFor="product-search" className="visually-hidden">
            Search 20,000 products
          </label>
          <input
            id="product-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            aria-describedby="search-status"
          />
          <button
            type="button"
            aria-pressed={filters.onlyBookmarked}
            onClick={() =>
              setFilters((f) => ({ ...f, onlyBookmarked: !f.onlyBookmarked }))
            }
          >
            Saved Only ({bookmarkSet.size})
          </button>
        </div>

        {/* Keyboard-Navigable Tablist */}
        <div role="tablist" aria-label="Product Categories" className="category-tabs">
          {TABS.map((tab, idx) => {
            const isSelected = filters.category === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => (tabRefs.current[idx] = el)}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls="catalog-tabpanel"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setFilters((f) => ({ ...f, category: tab.id }))}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="tab-btn"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Live Region for Screen Readers + Performance Telemetry */}
      <div id="search-status" role="status" aria-live="polite" className="status-bar">
        Showing {filteredProducts.length.toLocaleString()} of{' '}
        {products20k.length.toLocaleString()} products (Filter: {metrics.filterMs}ms |
        Storage Save: {metrics.saveMs}ms)
      </div>

      {/* Tabpanel (Slice/Virtualize DOM nodes so Lighthouse & screen readers stay fast) */}
      <section
        id="catalog-tabpanel"
        role="tabpanel"
        aria-labelledby={`tab-${filters.category}`}
        tabIndex={0}
      >
        <ul className="product-list">
          {filteredProducts.slice(0, 50).map((product) => {
            const isBookmarked = bookmarkSet.has(product.id);
            return (
              <li key={product.id} className="product-item">
                <div>
                  <h2>{product.name}</h2>
                  <p>${product.price.toFixed(2)}</p>
                </div>
                <button
                  type="button"
                  aria-pressed={isBookmarked}
                  aria-label={`${isBookmarked ? 'Remove' : 'Bookmark'} ${product.name}`}
                  onClick={() => toggleBookmark(product.id)}
                >
                  {isBookmarked ? '★ Saved' : '☆ Save'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
