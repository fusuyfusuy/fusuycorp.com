// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import siteConfig from "./site.config.json" with { type: "json" };

// https://astro.build/config
export default defineConfig({
  site: siteConfig.origin,
  compressHTML: true,
  server: {
    host: true,
    allowedHosts: true,
  },
  prefetch: {
    defaultStrategy: "hover",
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: "tr",
        locales: {
          tr: "tr",
          en: "en",
        },
      },
      filter: (page) => !page.includes("/404"),
    }),
  ],
  vite: {
    plugins: [/** @type {any} */ (tailwindcss())],
    server: {
      allowedHosts: true,
    },
    preview: {
      allowedHosts: true,
    },
  },
});
