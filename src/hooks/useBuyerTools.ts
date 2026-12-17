import { useCallback, useEffect, useState } from 'react';

const FAVOURITES_KEY = 'prime_favourite_property_ids';
const COMPARE_KEY = 'prime_compare_property_ids';
const RECENT_KEY = 'prime_recently_viewed_ids';
const BUYER_TOOLS_EVENT = 'prime-housing:buyer-tools-updated';
const MAX_COMPARE = 3;
const MAX_RECENT = 6;

function readIdList(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

function writeIdList(storageKey: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(BUYER_TOOLS_EVENT, { detail: { storageKey } }));
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function useFavourites() {
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() => readIdList(FAVOURITES_KEY));

  useEffect(() => {
    const sync = () => setFavouriteIds(readIdList(FAVOURITES_KEY));
    window.addEventListener(BUYER_TOOLS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BUYER_TOOLS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isFavourite = useCallback(
    (id: string) => favouriteIds.includes(id),
    [favouriteIds]
  );

  const toggleFavourite = useCallback((id: string) => {
    if (!id) return;
    const current = readIdList(FAVOURITES_KEY);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [id, ...current].slice(0, 30);
    writeIdList(FAVOURITES_KEY, next);
    setFavouriteIds(next);
  }, []);

  const clearFavourites = useCallback(() => {
    writeIdList(FAVOURITES_KEY, []);
    setFavouriteIds([]);
  }, []);

  return {
    favouriteIds,
    isFavourite,
    toggleFavourite,
    clearFavourites,
  };
}

export function useCompareProperties() {
  const [compareIds, setCompareIds] = useState<string[]>(() => readIdList(COMPARE_KEY));

  useEffect(() => {
    const sync = () => setCompareIds(readIdList(COMPARE_KEY));
    window.addEventListener(BUYER_TOOLS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BUYER_TOOLS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isCompared = useCallback((id: string) => compareIds.includes(id), [compareIds]);

  const toggleCompare = useCallback((id: string): { added: boolean; limitReached: boolean } => {
    if (!id) return { added: false, limitReached: false };
    const current = readIdList(COMPARE_KEY);
    if (current.includes(id)) {
      const next = current.filter((item) => item !== id);
      writeIdList(COMPARE_KEY, next);
      setCompareIds(next);
      return { added: false, limitReached: false };
    }
    if (current.length >= MAX_COMPARE) {
      return { added: false, limitReached: true };
    }
    const next = [...current, id];
    writeIdList(COMPARE_KEY, next);
    setCompareIds(next);
    return { added: true, limitReached: false };
  }, []);

  const removeCompare = useCallback((id: string) => {
    const current = readIdList(COMPARE_KEY);
    const next = current.filter((item) => item !== id);
    writeIdList(COMPARE_KEY, next);
    setCompareIds(next);
  }, []);

  const clearCompare = useCallback(() => {
    writeIdList(COMPARE_KEY, []);
    setCompareIds([]);
  }, []);

  return {
    compareIds,
    maxCompare: MAX_COMPARE,
    isCompared,
    toggleCompare,
    removeCompare,
    clearCompare,
  };
}

export function useRecentlyViewed() {
  const [recentIds, setRecentIds] = useState<string[]>(() => readIdList(RECENT_KEY));

  useEffect(() => {
    const sync = () => setRecentIds(readIdList(RECENT_KEY));
    window.addEventListener(BUYER_TOOLS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BUYER_TOOLS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const recordViewed = useCallback((id: string) => {
    if (!id) return;
    const current = readIdList(RECENT_KEY);
    const next = [id, ...current.filter((item) => item !== id)].slice(0, MAX_RECENT);
    writeIdList(RECENT_KEY, next);
    setRecentIds(next);
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    writeIdList(RECENT_KEY, []);
    setRecentIds([]);
  }, []);

  return {
    recentIds,
    recordViewed,
    clearRecentlyViewed,
  };
}
