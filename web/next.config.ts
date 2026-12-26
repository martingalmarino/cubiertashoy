import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "cubiertashoy.vercel.app" }],
        destination: "https://www.precioneumaticos.com.ar/:path*",
        permanent: true,
      },
      // permanent: true → 308 en Next.js (preserva método; equivalente SEO a 301)
      {
        source: "/para-gomerias",
        destination: "/",
        permanent: true,
      },
      {
        source: "/para-gomerias/",
        destination: "/",
        permanent: true,
      },
      // Aliases SEO → página canónica (antes del notFound de /auto/[slug]).
      {
        source: "/auto/renault-stepway",
        destination: "/auto/renault-sandero?version=Stepway",
        permanent: true,
      },
      {
        source: "/auto/renault-sandero-stepway",
        destination: "/auto/renault-sandero?version=Stepway",
        permanent: true,
      },
      {
        source: "/auto/chevrolet-corsa",
        destination: "/auto/chevrolet-corsa-classic",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
