import { CacheManager } from '../lib/cache';

export interface Song {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: string;
    cover: string;
    videoId: string;
}

export interface SearchResult {
    songs: Song[];
    error?: string;
}

const SEARCH_TTL = 24 * 60 * 60 * 1000; // 24 hours

const CURATED_TERMS = [
    'bollywood party',
    'hindi lofi',
    'punjabi hits',
    'arijit singh',
    'kk best songs',
    'prateek kuhad',
    'seedhe maut',
    'english pop hits',
    'weeknd',
    'travis scott',
];

const inflight = new Map<string, Promise<SearchResult>>();

function getApiKey(): string {
    return (process.env.NEXT_PUBLIC_YOUTUBE_API_KEY as string) || '';
}

function decodeHtml(text: string): string {
    const el = document.createElement('textarea');
    el.innerHTML = text;
    return el.value;
}

// ─── Cache helpers ────────────────────────────────────────

function getCache(key: string): Song[] | null {
    return CacheManager.get<Song[]>(key);
}

function setCache(key: string, data: Song[], ttl: number): void {
    CacheManager.set(key, data, ttl);
}

// ─── YouTube Service ──────────────────────────────────────

async function fetchFromYouTube(query: string, maxResults = 10): Promise<SearchResult> {
    const key = getApiKey();
    if (!key || key === 'PASTE_YOUR_API_KEY_HERE') {
        const msg = 'YouTube API key is missing. Please add VITE_YOUTUBE_API_KEY to your .env file.';
        console.error(`%c[YT] ❌ ${msg}`, 'color:red;font-size:14px');
        return { songs: [], error: msg };
    }

    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=${maxResults}&q=${encodeURIComponent(query)}&key=${key}`;

    try {
        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok || data.error) {
            const errorMsg = data.error?.message || `HTTP Error ${res.status}`;
            if (res.status === 403) {
                console.error('%c[YT] ❌ 403 — API key restrictions or Quota Exceeded', 'color:orange;font-size:13px');
            }
            console.error('[YT] Error:', errorMsg);
            return { songs: [], error: errorMsg };
        }

        const songs = (data.items || [])
            .filter((item: any) => item.id?.videoId)
            .map((item: any) => ({
                id: item.id.videoId,
                title: decodeHtml(item.snippet.title),
                artist: item.snippet.channelTitle,
                album: '',
                duration: '',
                cover: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url || '',
                videoId: item.id.videoId,
            }));

        return { songs };
    } catch (err: any) {
        console.error('[YT] Fetch error:', err);
        return { songs: [], error: err.message || 'Network error' };
    }
}

/**
 * Search YouTube — cache-first, 24h TTL.
 * Max 1 API call per unique query.
 */
export async function searchYouTube(query: string): Promise<SearchResult> {
    const cacheKey = `youtube_search_${query.toLowerCase().trim()}`;

    const cached = getCache(cacheKey);
    if (cached) {
        console.log(`[YT] 📦 Cache hit: "${query}" (${cached.length})`);
        return { songs: cached };
    }

    // Deduplicate in-flight requests
    if (inflight.has(cacheKey)) return inflight.get(cacheKey)!;

    const promise = (async () => {
        try {
            console.log(`[YT] 🔍 Fetching: "${query}"`);
            const result = await fetchFromYouTube(query);
            if (result.songs.length > 0) setCache(cacheKey, result.songs, SEARCH_TTL);
            console.log(`[YT] ✅ ${result.songs.length} results for "${query}"`);
            return result;
        } catch (err: any) {
            console.error('[YT] Network error:', err);
            return { songs: [], error: err.message || 'Network error' };
        } finally {
            inflight.delete(cacheKey);
        }
    })();

    inflight.set(cacheKey, promise);
    return promise;
}

/**
 * Curated trending — picks 2 random seed terms, fetches once, caches 24h.
 */
export async function curatedTrending(): Promise<SearchResult> {
    const cacheKey = 'curated_trending';

    const cached = getCache(cacheKey);
    if (cached) {
        console.log(`[YT] 📦 Curated trending cache hit (${cached.length})`);
        return { songs: cached };
    }

    // Pick 2 random terms
    const shuffled = [...CURATED_TERMS].sort(() => Math.random() - 0.5);
    const picks = shuffled.slice(0, 2);
    console.log(`[YT] 🎲 Curated trending seeds: ${picks.join(', ')}`);

    try {
        const results = await Promise.all(picks.map(term => fetchFromYouTube(term, 10)));
        const combined = results.flatMap(r => r.songs);
        const errors = results.map(r => r.error).filter(Boolean);

        // Deduplicate by videoId
        const seen = new Set<string>();
        const unique = combined.filter(s => {
            if (seen.has(s.videoId)) return false;
            seen.add(s.videoId);
            return true;
        });

        if (unique.length > 0) setCache(cacheKey, unique, SEARCH_TTL);
        console.log(`[YT] ✅ Curated trending: ${unique.length} tracks`);
        return { songs: unique, error: errors.length > 0 ? errors[0] : undefined };
    } catch (err: any) {
        console.error('[YT] Curated trending error:', err);
        return { songs: [], error: err.message || 'Curated trending failed' };
    }
}

/**
 * Smart recommendations based on artist name.
 */
export async function getRecommendations(artist: string): Promise<SearchResult> {
    if (!artist) return { songs: [] };
    const query = `${artist} popular songs`;
    return searchYouTube(query);
}

/**
 * Startup diagnostic — validates API key works.
 */
export async function runDiagnostic(): Promise<void> {
    const key = getApiKey();
    console.log('═══════════════════════════════════════');
    console.log('[YT] 🏁 STARTUP DIAGNOSTIC');
    console.log(`[YT] Key: ${key ? `"${key.substring(0, 8)}..." (${key.length} chars)` : '❌ EMPTY'}`);

    if (!key || key === 'PASTE_YOUR_API_KEY_HERE') {
        console.error('%c[YT] ❌ No valid API key in .env', 'color:red;font-size:14px;font-weight:bold');
        console.log('═══════════════════════════════════════');
        return;
    }

    try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=1&q=test&type=video&key=${key}`);
        const data = await res.json();
        if (data.error) {
            console.error(`%c[YT] ❌ FAILED: ${data.error.message}`, 'color:red;font-size:14px');
        } else {
            console.log(`%c[YT] ✅ PASSED — key works!`, 'color:lime;font-size:14px;font-weight:bold');
        }
    } catch (err) {
        console.error('[YT] ❌ Network error:', err);
    }
    console.log('═══════════════════════════════════════');
}
