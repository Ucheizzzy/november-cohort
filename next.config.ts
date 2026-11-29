import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Student photos are served from Google Drive's image CDN.
    remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }],
  },
};

export default nextConfig;
