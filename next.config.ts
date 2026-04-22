import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // Next 16 streaming metadata causes a dev-only hydration mismatch inside
  // <__next_metadata_boundary__>. Forcing every UA into the "limited bots"
  // path makes metadata render synchronously and skips the Suspense wrapper.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
