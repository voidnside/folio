import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Two routing rules meet here:
  // - /api/* is proxied to the Fastify API (which owns Better Auth and the
  //   versioned REST contract) so the browser stays same-origin locally;
  //   override API_ORIGIN when the API is deployed elsewhere.
  // - Author profiles live at /@handle. Folders starting with "@" are
  //   parallel-route slots in the App Router, so the page lives at
  //   /authors/[handle] and is reached through a rewrite. Redirects below run
  //   before rewrites, so /authors/* canonicalizes to /@* without looping.
  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:4000";
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
      {
        source: "/@:handle",
        destination: "/authors/:handle",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/authors/:handle",
        destination: "/@:handle",
        permanent: true,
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
