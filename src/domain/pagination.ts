export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function paginateList<T>(
  items: readonly T[],
  page: number,
  pageSize = 15,
): PaginatedResult<T> {
  const safePageSize = Number.isFinite(pageSize)
    ? Math.min(100, Math.max(1, Math.floor(pageSize)))
    : 15;
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safePage = Number.isFinite(page)
    ? Math.min(totalPages, Math.max(1, Math.floor(page)))
    : 1;

  const start = (safePage - 1) * safePageSize;
  const sliced = items.slice(start, start + safePageSize);

  return {
    items: sliced,
    page: safePage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
}

export interface CatalogCache<T> {
  get(key: string, nowMs?: number): T | undefined;
  set(key: string, value: T, nowMs?: number): T;
  getOrCompute(key: string, compute: () => T, nowMs?: number): T;
  invalidate(key?: string): void;
  size(): number;
}

const MAX_CATALOG_CACHE_ENTRIES = 100;

export function createCatalogCache<T>(ttlMs = 300_000): CatalogCache<T> {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new RangeError('ttlMs must be a positive finite duration');
  }

  // ponytail: simple bounded Map TTL cache; upgrade to LRU only if >100 catalog keys exist.
  const store = new Map<string, { value: T; expiresAt: number }>();

  const get = (key: string, nowMs = Date.now()): T | undefined => {
    const entry = store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= nowMs) {
      store.delete(key);
      return undefined;
    }
    return entry.value;
  };

  const set = (key: string, value: T, nowMs = Date.now()): T => {
    if (store.has(key)) {
      store.delete(key);
    } else if (store.size >= MAX_CATALOG_CACHE_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
    store.set(key, { value, expiresAt: nowMs + ttlMs });
    return value;
  };

  const getOrCompute = (key: string, compute: () => T, nowMs = Date.now()): T => {
    const cached = get(key, nowMs);
    if (cached !== undefined) return cached;
    return set(key, compute(), nowMs);
  };

  const invalidate = (key?: string): void => {
    if (key === undefined) {
      store.clear();
    } else {
      store.delete(key);
    }
  };

  const size = (): number => store.size;

  return { get, set, getOrCompute, invalidate, size };
}
