import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  // Playwright is a native Node package. Keep it out of the bundler and load it
  // at runtime from the container image (see Dockerfile).
  serverExternalPackages: ["playwright-core"],
};

export default nextConfig;
