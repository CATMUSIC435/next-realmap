import type { NextConfig } from "next";
import { securityHeaders, remoteImagePatterns } from "@dxmd/config/headers";
import { buildZoneRewrites } from "@dxmd/config/zones";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: [
    "@dxmd/shared",
    "@dxmd/wp-client",
    "@dxmd/db",
    "@dxmd/seo",
    "@dxmd/ui",
  ],
  experimental: {
    cpus: 2,
    staticGenerationMaxConcurrency: 2,
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "@tanstack/react-table",
      "@tanstack/react-query",
      "radix-ui",
    ],
    serverActions: {
      bodySizeLimit: "10mb",
      allowedOrigins: ["dxmd.vn", "www.dxmd.vn"],
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 3600,
    remotePatterns: remoteImagePatterns,
  },
  async rewrites() {
    // Modular Monolith mode (default): returns [] when *_ZONE_URL env vars are unset.
    // Set NEWS_ZONE_URL / CAMPAIGNS_ZONE_URL / ADMIN_ZONE_URL to gradually route
    // traffic to independent Vercel zones via beforeFiles rewrites.
    return {
      beforeFiles: buildZoneRewrites(),
    };
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
