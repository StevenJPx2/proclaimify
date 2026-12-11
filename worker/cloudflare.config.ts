import { defineConfig } from "cf/config";

// Serves the static `nuxt generate` output; the app has no server code.
export default defineConfig({
  accountId: "7bb7dff27822397d46162181bfedf38d",
  worker: {
    name: "proclaimify",
    compatibilityDate: "2026-10-06",
    domains: ["proclaimify.stevenjohn.co"],
    previewUrls: true,
    assets: {
      notFoundHandling: "404-page",
    },
  },
});
