import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hides the floating "N" dev-tools badge (it only ever shows in `npm run dev`).
  devIndicators: false,
  images: {
    // Student photos are served from Google Drive's image CDN.
    remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }],
  },
  // The PDF renderer runs as plain Node code rather than being bundled.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Ship the PDF fonts and logos with the PDF functions on Vercel.
  outputFileTracingIncludes: {
    "/api/yearbook/pdf": ["./src/assets/fonts/**", "./public/brand/**"],
    "/api/admin/yearbook-pdf": ["./src/assets/fonts/**", "./public/brand/**"],
  },
};

export default nextConfig;
