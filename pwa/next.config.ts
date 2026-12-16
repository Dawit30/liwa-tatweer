import type { NextConfig } from "next";

// Farmers have no app login: their entry points open the Telegram bot directly.
// Telegram usernames are 5–32 letters, digits or underscores.
const bot = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
const botUrl = `https://t.me/${bot && /^\w{5,32}$/.test(bot) ? bot : "liwaprojbot"}`;

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_TELEGRAM_BOT_URL: botUrl },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // The service worker must never be served stale, or updates stall.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
