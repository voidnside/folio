import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Author profiles live at /@handle. Folders starting with "@" are
  // parallel-route slots in the App Router, so the page lives at
  // /authors/[handle] and is reached through a rewrite. Redirects run
  // before rewrites, so /authors/* canonicalizes to /@* without looping.
  async redirects() {
    return [
      {
        source: "/authors/:handle",
        destination: "/@:handle",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/@:handle",
        destination: "/authors/:handle",
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
