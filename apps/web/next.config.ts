import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@exit-interview/core"],
  // git runs on the server; keep the core engine out of client bundles.
  serverExternalPackages: [],
  images: { formats: ["image/avif", "image/webp"] },
  agentRules: false,
};

export default config;
