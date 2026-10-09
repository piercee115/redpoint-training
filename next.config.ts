import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "redpoint.bowieslab.xyz",
    "*.bowieslab.xyz",
    "10.0.0.157",
    "10.0.0.157:3005",
    "10.0.0.157:8080",
    "10.0.0.157:3028",
    "10.0.0.157:3027",
    "100.120.201.11",
    "100.120.201.11:3005",
    "100.120.201.11:8080",
    "100.120.201.11:3028",
    "100.120.201.11:3027",
    "localhost",
    "localhost:3000",
    "localhost:3005",
    "localhost:8080",
    "localhost:3028",
    "localhost:3027",
    "127.0.0.1",
    "127.0.0.1:3000",
    "127.0.0.1:3005",
    "127.0.0.1:8080",
    "127.0.0.1:3028",
    "127.0.0.1:3027",
    "0.0.0.0",
    "0.0.0.0:3005",
    "0.0.0.0:8080",
    "0.0.0.0:3028",
    "0.0.0.0:3027",
  ],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, max-age=0, must-revalidate",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
