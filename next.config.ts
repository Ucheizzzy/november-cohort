import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hides the floating "N" dev-tools badge (it only ever shows in `npm run dev`).
  devIndicators: false,
  images: {
    // Student photos are served from Google Drive's image CDN.
    remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }],
  },
};

export default nextConfig;
