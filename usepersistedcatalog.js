import { useState, useEffect, useMemo, useRef } from 'react';

const STORAGE_KEYS = {
  BOOKMARKS: 'catalog_bookmarks_v1',
  FILTERS: 'catalog_filters_v1',
  SEARCH_DRAFT: 'catalog_search_draft_v1',
};

// Safe storage wrapper with quota and JSON error handling
const storage = {
  get(key, fallback, area = localStorage) {
    try {
      const raw = area.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.warn(`Storage read error for ${key}:`, err);
      return fallback;
    }
  },
  set(key, value, area = localStorage) {
    try {
      area.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`Storage quota exceeded or write failed for ${key}:`, err);
    }
  },
};

export function usePersistedCatalog(products20k) {
  // Persist bookmarks as an array of IDs (lightweight) in localStorage
  const [bookmarkedIds, setBookmarkedIds] = useState(() =>
    storage.get(STORAGE_KEYS.BOOKMARKS, [], localStorage)
  );

  // Persist category/sort filters in localStorage
  const [filters, setFilters] = useState(() =>
    storage.get(STORAGE_KEYS.FILTERS, { category: 'all', onlyBookmarked: false }, localStorage)
  );

  // Persist active search query draft in sessionStorage (cleared when tab closes)
  const [searchQuery, setSearchQuery] = useState(() =>
    storage.get(STORAGE_KEYS.SEARCH_DRAFT, '', sessionStorage)
  );

  const [metrics, setMetrics] = useState({ filterMs: '0.00', saveMs: '0.00' });
  const saveTimerRef = useRef(null);

  // Debounced persistence to avoid synchronous main-thread jank on rapid typing
  useEffect(() => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const t0 = performance.now();
      storage.set(STORAGE_KEYS.BOOKMARKS, bookmarkedIds, localStorage);
      storage.set(STORAGE_KEYS.FILTERS, filters, localStorage);
      storage.set(STORAGE_KEYS.SEARCH_DRAFT, searchQuery, sessionStorage);
      const t1 = performance.now();
      setMetrics((m) => ({ ...m, saveMs: (t1 - t0).toFixed(2) }));
    }, 250);

    return () => clearTimeout(saveTimerRef.current);
  }, [bookmarkedIds, filters, searchQuery]);

  // O(1) lookup Set for fast filtering across 20,000 records
  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const filteredProducts = useMemo(() => {
    const t0 = performance.now();
    const query = searchQuery.trim().toLowerCase();

    const result = products20k.filter((item) => {
      if (filters.onlyBookmarked && !bookmarkSet.has(item.id)) return false;
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });

    const t1 = performance.now();
    setMetrics((m) => ({ ...m, filterMs: (t1 - t0).toFixed(2) }));
    return result;
  }, [products20k, filters, searchQuery, bookmarkSet]);

  const toggleBookmark = (id) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return {
    filteredProducts,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    bookmarkSet,
    toggleBookmark,
    metrics,
  };
}
