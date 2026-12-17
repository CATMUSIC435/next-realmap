/**
 * Shared server-side helpers for Next.js API Route Handlers:
 * - Bounded in-memory TTL + LRU cache with in-flight request deduplication
 * - Strict allowlist URL validation for image/media proxies
 * - Numeric query parameter clamping & coordinate parsing
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TtlLruCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxEntries: number, ttlMs: number) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  /**
   * Returns cached value if fresh, shares an in-flight promise for concurrent callers,
   * or computes and caches the value (optionally skipping caching via `shouldCache`).
   */
  async getOrCompute(
    key: string,
    compute: () => Promise<T>,
    shouldCache: (value: T) => boolean = () => true
  ): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) return cached;

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const job = (async () => {
      try {
        const result = await compute();
        if (shouldCache(result)) {
          this.set(key, result);
        }
        return result;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, job);
    return job;
  }
}

export const WP_MEDIA_HOSTS = new Set([
  "dxmdvietnam.vn",
  "www.dxmdvietnam.vn",
  "marketing.dxmdvietnam.vn",
]);

export function isWordPressHost(hostname: string): boolean {
  return WP_MEDIA_HOSTS.has(hostname.toLowerCase());
}

export function parseAllowedMediaUrl(
  rawUrl: string | null,
  options?: { extraHosts?: Iterable<string>; maxLength?: number }
): { url: URL; httpsUrl: string } | { error: string; status: 400 | 403 } {
  const maxLength = options?.maxLength ?? 1024;
  if (!rawUrl || rawUrl.length > maxLength) {
    return { error: "URL không hợp lệ", status: 400 };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "URL không hợp lệ", status: 400 };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "Nguồn ảnh không được phép", status: 403 };
  }

  const host = parsed.hostname.toLowerCase();
  let allowed = WP_MEDIA_HOSTS.has(host);
  if (!allowed && options?.extraHosts) {
    for (const extra of options.extraHosts) {
      if (host === extra.toLowerCase()) {
        allowed = true;
        break;
      }
    }
  }

  if (!allowed) {
    return { error: "Nguồn ảnh không được phép", status: 403 };
  }

  return {
    url: parsed,
    httpsUrl: parsed.toString().replace(/^http:\/\//i, "https://"),
  };
}

export function clampInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

export function clampFloat(
  raw: string | null,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseFloat(raw ?? "");
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

export function parseCoordinates(
  rawLat: string | null,
  rawLng: string | null,
  defaults?: { lat: number; lng: number }
): { lat: number; lng: number } | null {
  const lat = rawLat !== null && rawLat !== "" ? Number.parseFloat(rawLat) : (defaults?.lat ?? Number.NaN);
  const lng = rawLng !== null && rawLng !== "" ? Number.parseFloat(rawLng) : (defaults?.lng ?? Number.NaN);
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat, lng };
}
