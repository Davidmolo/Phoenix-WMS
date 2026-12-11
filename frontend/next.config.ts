import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nmipayments/nmi-pay-react", "@nmipayments/nmi-pay"],
  // Prod: nginx proxies /api → API (4020). Do not proxy inside Next — that caused stuck workers and 504s.
  async rewrites() {
    return [];
  },
};

export default nextConfig;
