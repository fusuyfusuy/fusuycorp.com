// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import siteConfig from "./site.config.json" with { type: "json" };

export default defineConfig({
  site: siteConfig.origin,
  compressHTML: true,
  integrations: [
    sitemap({
      i18n: { defaultLocale: "tr", locales: { tr: "tr", en: "en" } },
      filter: (page) => !page.includes("/404"),
    }),
  ],
});
