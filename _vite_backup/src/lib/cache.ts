// localStorage cache with TTL support
const CACHE_PREFIX = 'musicparty:';

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

export const CacheManager = {
    get<T>(key: string): T | null {
        try {
            const raw = localStorage.getItem(CACHE_PREFIX + key);
            if (!raw) return null;
            const entry: CacheEntry<T> = JSON.parse(raw);
            if (Date.now() > entry.expiresAt) {
                localStorage.removeItem(CACHE_PREFIX + key);
                return null;
            }
            return entry.data;
        } catch {
            return null;
        }
    },

    set<T>(key: string, data: T, ttlMs: number): void {
        try {
            const entry: CacheEntry<T> = {
                data,
                expiresAt: Date.now() + ttlMs,
            };
            localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
        } catch (e) {
            console.warn('[Cache] Storage full or unavailable:', e);
        }
    },

    remove(key: string): void {
        localStorage.removeItem(CACHE_PREFIX + key);
    },
};
