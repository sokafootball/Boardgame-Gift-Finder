type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class TtlCache<T> {
  private readonly map = new Map<string, CacheEntry<T>>();

  get(key: string, opts?: { allowStale?: boolean }): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (entry.expiresAt > now) return entry.value;

    if (opts?.allowStale) return entry.value;

    return null;
  }

  set(key: string, value: T, ttlMs: number) {
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  clear() {
    this.map.clear();
  }
}
