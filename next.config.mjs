const nextConfig = {
  // chiron-daemon: isolate-build-dirs
  // Separate dev (.next/) from production build (.next-build/) so the
  // agent's AC-verification "next build" doesn't clobber the supervised
  // "next dev" chunks. Production deploys use NODE_ENV=production and
  // see .next-build/ for both build and start (consistent).
  distDir: process.env.NODE_ENV === "production" ? ".next-build" : ".next",
  /**
   * Strict mode helps surface React lifecycle bugs early.
   * Keep this enabled in all environments.
   */
  reactStrictMode: true,

  /**
   * Module path aliases are declared in tsconfig.json.
   * Next.js picks them up automatically via the `paths` field.
   */
};

export default nextConfig;
