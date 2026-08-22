import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Externalize heavy native/CJS packages so they aren't bundled.
  // face-api uses dynamic require('fs') and tfjs has native bindings that break bundlers.
  serverExternalPackages: [
    "@vladmandic/face-api",
    "@tensorflow/tfjs",
    "@tensorflow/tfjs-backend-cpu",
    "@tensorflow/tfjs-converter",
    "@tensorflow/tfjs-core",
    "canvas",
  ],
};

export default nextConfig;
