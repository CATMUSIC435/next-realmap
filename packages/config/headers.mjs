/**
 * Shared HTTP security headers applied across all DXMD Next.js apps/zones.
 */
export const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
];

/**
 * Shared Next.js `images.remotePatterns` allowlist.
 */
export const remoteImagePatterns = [
  { protocol: "https", hostname: "dxmdvietnam.vn" },
  { protocol: "http", hostname: "dxmdvietnam.vn" },
  { protocol: "https", hostname: "marketing.dxmdvietnam.vn" },
  { protocol: "https", hostname: "res.cloudinary.com" },
];
