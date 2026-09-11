export type ProjectCategory = "sandbox" | "concept" | "tool";
export type ProjectStatus = "live" | "experimental" | "wip" | "archived";

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tags: string[];
  href: string;
  isExternal: boolean;
  repoUrl?: string;
  badge?: string;
  accentColor: string;
  featured: boolean;
  year: string;
  stats?: { label: string; value: string }[];
}

export const categories = [
  { id: "all", label: "ALL EXPERIMENTS" },
  { id: "sandbox", label: "TOY SANDBOXES" },
];
