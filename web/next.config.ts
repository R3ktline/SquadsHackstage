import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Classic dynamic rendering: every Crews page reads the signed-in fan's cookies.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The NIBIRU app mock (static) is the home screen; its Crews card opens /crews.
  async redirects() {
    return [{ source: "/", destination: "/app/index.html", permanent: false }];
  },
  // Phone testing over https (Spotify needs https off loopback): the browser reaches the local Supabase through this origin.
  async rewrites() {
    return process.env.SUPABASE_PROXY ? [{ source: "/supabase/:path*", destination: `${process.env.SUPABASE_PROXY}/:path*` }] : [];
  },
};

export default nextConfig;
