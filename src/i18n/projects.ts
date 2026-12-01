import type { ProjectItem } from "../data/projects";
import type { Locale } from "./ui.ts";
import { SANDBOX_REGISTRY } from "../sandboxes/registry.ts";

function buildSandboxProjects(locale: Locale): ProjectItem[] {
  const prefix = locale === "en" ? "/en/sandboxes/" : "/sandboxes/";
  return SANDBOX_REGISTRY.map((entry) => {
    const meta = entry[locale];
    return {
      id: entry.slug,
      title: meta.title,
      subtitle: meta.subtitle,
      description: meta.description,
      category: "sandbox",
      status: "live",
      tags: [...meta.tags],
      href: `${prefix}${entry.slug}`,
      isExternal: false,
      badge: meta.badge,
      accentColor: entry.accentColor,
      featured: Boolean(entry.featured),
      year: entry.year,
      stats: meta.stats.map((st) => ({ label: st.label, value: st.value })),
    };
  });
}

export const localizedProjects: Record<Locale, ProjectItem[]> = {
  tr: buildSandboxProjects("tr"),
  en: buildSandboxProjects("en"),
};
