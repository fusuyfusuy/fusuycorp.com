/**
 * Greenroom Sandbox Engine — Zero-Side-Effect Scalar Constants.
 * Client-safe module: importing `SANDBOX_COUNT` or `SANDBOX_SLUGS` never pulls
 * server-only bilingual metadata or lab loaders into client bundles.
 */

export const SANDBOX_SLUGS = [
  'particle-physics',
  'cellular-automata',
  'boids',
  'chiptune',
  'bytebeat',
  'double-pendulum',
  'euclidean-rhythms',
  'ascii-cam',
  'fluid-dynamics',
  'physarum',
  'sandpile',
  'langtons-ant',
  'smoothlife',
  'softbody-jelly',
  'theremin',
  'granular-shredder',
  'sdf-raymarcher',
  'gravity-nbody',
  'modem-telecom',
  'barnsley-fern',
  'chladni-plates',
  'reaction-diffusion',
  'delaunay-voronoi',
  'audio-visualizer-3d',
  'strange-attractors-3d',
  'befunge-vm',
  'poincare-hyperbolic',
  'quantum-walk',
  'lsystem-flora',
  'rule110-automata',
  'bifurcation-chaos',
  'victory-proofer',
  'turing-tape-vm',
] as const;

export type SandboxSlug = (typeof SANDBOX_SLUGS)[number];

export const SANDBOX_COUNT: number = SANDBOX_SLUGS.length;
