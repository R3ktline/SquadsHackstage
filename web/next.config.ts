import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is opened on 127.0.0.1 (Spotify loopback, cookie host); without this, dev blocks its own JS there: black screen.
  allowedDevOrigins: ["127.0.0.1"],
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
};

export default nextConfig;
