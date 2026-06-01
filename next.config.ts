import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
