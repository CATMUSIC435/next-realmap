import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 3600,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "dxmdvietnam.vn",
      },
      {
        protocol: "http",
        hostname: "dxmdvietnam.vn",
      },
    ],
  },
};

export default nextConfig;
