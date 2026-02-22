import { CacheManager } from './cache';

const LYRICS_TTL = 24 * 60 * 60 * 1000; // 24 hours

export type LyricsStatus = 'idle' | 'loading' | 'loaded' | 'not_found' | 'error';

export interface LyricsResult {
    lines: string[];
    status: LyricsStatus;
}

/**
 * Parse artist and title from a YouTube video title.
 * Handles patterns like "Artist - Title (Official Video)", "Artist - Title ft. Someone", etc.
 */
function parseArtistTitle(videoTitle: string): { artist: string; title: string } {
    // Remove common suffixes
    let cleaned = videoTitle
        .replace(/\s*\(Official\s*(Music\s*)?Video\)/gi, '')
        .replace(/\s*\(Official\s*Audio\)/gi, '')
        .replace(/\s*\(Lyric\s*Video\)/gi, '')
        .replace(/\s*\(Lyrics?\)/gi, '')
        .replace(/\s*\[Official\s*(Music\s*)?Video\]/gi, '')
        .replace(/\s*\[Official\s*Audio\]/gi, '')
        .replace(/\s*\|.*$/g, '')
        .replace(/\s*ft\.?\s*.+$/gi, '')
        .replace(/\s*feat\.?\s*.+$/gi, '')
        .trim();

    // Try splitting by " - "
    const dashSplit = cleaned.split(/\s*[-–—]\s*/);
    if (dashSplit.length >= 2) {
        return {
            artist: dashSplit[0].trim(),
            title: dashSplit.slice(1).join(' ').trim(),
        };
    }

    // Fallback: use the whole thing as title, and an empty artist
    return { artist: '', title: cleaned };
}

export async function fetchLyrics(videoTitle: string, _videoId?: string): Promise<LyricsResult> {
    // Check cache first — keyed by artist+title for deterministic lookup
    const { artist, title } = parseArtistTitle(videoTitle);
    const cacheKey = `lyrics_${(artist || 'unknown').toLowerCase()}_${title.toLowerCase()}`;
    const cached = CacheManager.get<LyricsResult>(cacheKey);
    if (cached) return cached;

    if (!artist || !title) {
        return { lines: [], status: 'not_found' };
    }

    try {
        const res = await fetch(
            `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`
        );

        if (!res.ok) {
            if (res.status === 404) {
                const result: LyricsResult = { lines: [], status: 'not_found' };
                // Cache not-found to avoid retrying
                CacheManager.set(cacheKey, result, LYRICS_TTL);
                return result;
            }
            throw new Error(`Lyrics API returned ${res.status}`);
        }

        const data = await res.json();
        const lyricsText: string = data.lyrics || '';
        const lines = lyricsText
            .split('\n')
            .map((l: string) => l.trim())
            .filter((l: string) => l.length > 0);

        const result: LyricsResult = {
            lines,
            status: lines.length > 0 ? 'loaded' : 'not_found',
        };

        CacheManager.set(cacheKey, result, LYRICS_TTL);
        return result;
    } catch (err) {
        console.error('[Lyrics API]', err);
        return { lines: [], status: 'error' };
    }
}
