import type { ProfileData } from "../data/profile";
import type { Locale } from "./ui";
import { SITE } from "../config";

/**
 * Collective contact surface, per locale.
 *
 * Domain and email host derive strictly from `site.config.json` via `SITE`.
 */
export const profiles: Record<Locale, ProfileData> = {
  tr: {
    name: `${SITE.name} // Korsan Matbaa`,
    handle: "fusuyfusuy",
    location: "Statik HTML / Yerel-Öncelikli",
    socials: [
      {
        label: "GitHub",
        url: "https://github.com/fusuyfusuy",
        handle: "@fusuyfusuy",
      },
      {
        label: "X (Twitter)",
        url: "https://x.com/fusuyfusuy",
        handle: "@fusuyfusuy",
      },
      {
        label: "E-posta",
        url: `mailto:hey@${SITE.domain}`,
        handle: `hey@${SITE.domain}`,
      },
    ],
  },
  en: {
    name: `${SITE.name} // Pirate Press`,
    handle: "fusuyfusuy",
    location: "Static HTML / Local-First",
    socials: [
      {
        label: "GitHub",
        url: "https://github.com/fusuyfusuy",
        handle: "@fusuyfusuy",
      },
      {
        label: "X (Twitter)",
        url: "https://x.com/fusuyfusuy",
        handle: "@fusuyfusuy",
      },
      {
        label: "Email",
        url: `mailto:hey@${SITE.domain}`,
        handle: `hey@${SITE.domain}`,
      },
    ],
  },
};
