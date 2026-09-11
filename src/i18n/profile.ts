import type { ProfileData } from "../data/profile";
import type { Locale } from "./ui";

/**
 * Operator contact surface, per locale.
 *
 * Biography, manifesto, skills and career timeline were removed in the
 * agent-playground pivot (see docs/pivot-agent-playground.md). All measured
 * operator data now lives in `src/data/operator.ts`, derived from build logs.
 */
export const profiles: Record<Locale, ProfileData> = {
  tr: {
    name: "Yusuf Akçakaya",
    handle: "fusuyfusuy",
    location: "İstanbul / Dünya / Uzaktan",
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
        label: "LinkedIn",
        url: "https://linkedin.com/in/yusufakcakaya",
        handle: "in/yusufakcakaya",
      },
      {
        label: "E-posta",
        url: "mailto:hey@fusuycorp.com",
        handle: "hey@fusuycorp.com",
      },
    ],
  },
  en: {
    name: "Yusuf Akçakaya",
    handle: "fusuyfusuy",
    location: "Istanbul / Earth / Remote",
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
        label: "LinkedIn",
        url: "https://linkedin.com/in/yusufakcakaya",
        handle: "in/yusufakcakaya",
      },
      {
        label: "Email",
        url: "mailto:hey@fusuycorp.com",
        handle: "hey@fusuycorp.com",
      },
    ],
  },
};
