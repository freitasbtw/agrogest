import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev-only indicator away from the bottom-right AI chat button.
  devIndicators: {
    position: "bottom-left",
  },
  experimental: {
    staleTimes: {
      dynamic: 15,
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  reactCompiler: true,
};

export default nextConfig;
