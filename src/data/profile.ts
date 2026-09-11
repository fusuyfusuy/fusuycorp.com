export interface SocialLink {
  label: string;
  url: string;
  handle: string;
  icon?: string;
}

/**
 * The operator's public contact surface.
 *
 * This is deliberately the ONLY personal data left in the codebase. The
 * biography, manifesto, skills radar and career timeline were removed in the
 * agent-playground pivot: `/operator` is a measured workshop record derived
 * from build logs (`src/data/operator.ts`), not a CV.
 */
export interface ProfileData {
  name: string;
  handle: string;
  location: string;
  socials: SocialLink[];
}
