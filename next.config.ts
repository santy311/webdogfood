import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Resolve the pnpm-linked ../swig-idp-sdk while we develop both in tandem.
    root: path.join(__dirname, ".."),
  },
};

export default nextConfig;
