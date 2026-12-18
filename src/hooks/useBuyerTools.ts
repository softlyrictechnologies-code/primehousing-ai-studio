import { useCallback, useEffect, useState } from 'react';

const FAVOURITES_STORAGE_KEY = 'prime_housing_favourites_v1';
const COMPARE_STORAGE_KEY = 'prime_housing_compare_v1';
const RECENT_STORAGE_KEY = 'prime_housing_recent_v1';

const FAVOURITES_EVENT = 'prime:favourites-changed';
const COMPARE_EVENT = 'prime:compare-changed';
const RECENT_EVENT = 'prime:recent-changed';

const MAX_COMPARE_ITEMS = 3;
const MAX_RECENT_ITEMS = 8;

function readStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [];
  }
}

function writeStringArray(key: string, eventName: string, values: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  window.dispatchEvent(new CustomEvent(eventName));
}

export function useFavourites() {
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() =>
    readStringArray(FAVOURITES_STORAGE_KEY)
  );

  useEffect(() => {
    const sync = () => setFavouriteIds(readStringArray(FAVOURITES_STORAGE_KEY));
    window.addEventListener(FAVOURITES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FAVOURITES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isFavourite = useCallback(
    (id: string) => favouriteIds.includes(id),
    [favouriteIds]
  );

  const toggleFavourite = useCallback((id: string) => {
    if (!id) return;
    const current = readStringArray(FAVOURITES_STORAGE_KEY);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [id, ...current];
    setFavouriteIds(next);
    writeStringArray(FAVOURITES_STORAGE_KEY, FAVOURITES_EVENT, next);
  }, []);

  const clearFavourites = useCallback(() => {
    setFavouriteIds([]);
    writeStringArray(FAVOURITES_STORAGE_KEY, FAVOURITES_EVENT, []);
  }, []);

  return {
    favouriteIds,
    isFavourite,
    toggleFavourite,
    clearFavourites,
  };
}

export function useCompareProperties() {
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readStringArray(COMPARE_STORAGE_KEY).slice(0, MAX_COMPARE_ITEMS)
  );

  useEffect(() => {
    const sync = () =>
      setCompareIds(readStringArray(COMPARE_STORAGE_KEY).slice(0, MAX_COMPARE_ITEMS));
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isCompared = useCallback(
    (id: string) => compareIds.includes(id),
    [compareIds]
  );

  const toggleCompare = useCallback((id: string) => {
    if (!id) return;
    const current = readStringArray(COMPARE_STORAGE_KEY).slice(0, MAX_COMPARE_ITEMS);
    let next: string[];
    if (current.includes(id)) {
      next = current.filter((item) => item !== id);
    } else if (current.length >= MAX_COMPARE_ITEMS) {
      next = [...current.slice(1), id];
    } else {
      next = [...current, id];
    }
    setCompareIds(next);
    writeStringArray(COMPARE_STORAGE_KEY, COMPARE_EVENT, next);
  }, []);

  const removeCompare = useCallback((id: string) => {
    const current = readStringArray(COMPARE_STORAGE_KEY);
    const next = current.filter((item) => item !== id);
    setCompareIds(next);
    writeStringArray(COMPARE_STORAGE_KEY, COMPARE_EVENT, next);
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    writeStringArray(COMPARE_STORAGE_KEY, COMPARE_EVENT, []);
  }, []);

  return {
    compareIds,
    isCompared,
    toggleCompare,
    removeCompare,
    clearCompare,
  };
}

export function useRecentlyViewed() {
  const [viewedIds, setViewedIds] = useState<string[]>(() =>
    readStringArray(RECENT_STORAGE_KEY).slice(0, MAX_RECENT_ITEMS)
  );

  useEffect(() => {
    const sync = () =>
      setViewedIds(readStringArray(RECENT_STORAGE_KEY).slice(0, MAX_RECENT_ITEMS));
    window.addEventListener(RECENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RECENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const recordViewed = useCallback((id: string) => {
    if (!id) return;
    const current = readStringArray(RECENT_STORAGE_KEY);
    const next = [id, ...current.filter((item) => item !== id)].slice(0, MAX_RECENT_ITEMS);
    setViewedIds(next);
    writeStringArray(RECENT_STORAGE_KEY, RECENT_EVENT, next);
  }, []);

  const clearViewed = useCallback(() => {
    setViewedIds([]);
    writeStringArray(RECENT_STORAGE_KEY, RECENT_EVENT, []);
  }, []);

  return {
    viewedIds,
    recordViewed,
    clearViewed,
  };
}
