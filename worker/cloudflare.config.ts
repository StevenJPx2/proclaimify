import { bindings, defineConfig } from "cf/config";

// Serves the static `nuxt generate` output, and /api for searching and importing songs.
export default defineConfig({
  accountId: "7bb7dff27822397d46162181bfedf38d",
  worker: {
    name: "proclaimify",
    compatibilityDate: "2026-10-06",
    domains: ["proclaimify.stevenjohn.co"],
    previewUrls: true,
    entrypoint: "./src/index.ts",
    env: {
      ASSETS: bindings.assets(),
      BROWSER: bindings.browser(),
    },
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*"],
    },
  },
});
