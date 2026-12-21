/**
 * Greenroom Sandbox Engine — Lazy Code-Split Lab Loaders.
 * Typed 1-to-1 against `SandboxSlug` with zero server metadata bundled.
 */

import type { SandboxSlug } from './constants.ts';
import type { SandboxPluginModule } from './engine/types.ts';

export const SANDBOX_LOADERS: Readonly<
  Record<SandboxSlug, () => Promise<SandboxPluginModule>>
> = {
  'particle-physics': () => import('./labs/particle-physics.ts'),
  'cellular-automata': () => import('./labs/cellular-automata.ts'),
  boids: () => import('./labs/boids.ts'),
  chiptune: () => import('./labs/chiptune.ts'),
  bytebeat: () => import('./labs/bytebeat.ts'),
  'double-pendulum': () => import('./labs/double-pendulum.ts'),
  'euclidean-rhythms': () => import('./labs/euclidean-rhythms.ts'),
  'ascii-cam': () => import('./labs/ascii-cam.ts'),
  'fluid-dynamics': () => import('./labs/fluid-dynamics.ts'),
  physarum: () => import('./labs/physarum.ts'),
  sandpile: () => import('./labs/sandpile.ts'),
  'langtons-ant': () => import('./labs/langtons-ant.ts'),
  smoothlife: () => import('./labs/smoothlife.ts'),
  'softbody-jelly': () => import('./labs/softbody-jelly.ts'),
  theremin: () => import('./labs/theremin.ts'),
  'granular-shredder': () => import('./labs/granular-shredder.ts'),
  'sdf-raymarcher': () => import('./labs/sdf-raymarcher.ts'),
  'gravity-nbody': () => import('./labs/gravity-nbody.ts'),
  'modem-telecom': () => import('./labs/modem-telecom.ts'),
  'barnsley-fern': () => import('./labs/barnsley-fern.ts'),
  'chladni-plates': () => import('./labs/chladni-plates.ts'),
  'reaction-diffusion': () => import('./labs/reaction-diffusion.ts'),
  'delaunay-voronoi': () => import('./labs/delaunay-voronoi.ts'),
  'audio-visualizer-3d': () => import('./labs/audio-visualizer-3d.ts'),
  'strange-attractors-3d': () => import('./labs/strange-attractors-3d.ts'),
  'befunge-vm': () => import('./labs/befunge-vm.ts'),
  'poincare-hyperbolic': () => import('./labs/poincare-hyperbolic.ts'),
  'quantum-walk': () => import('./labs/quantum-walk.ts'),
  'lsystem-flora': () => import('./labs/lsystem-flora.ts'),
  'rule110-automata': () => import('./labs/rule110-automata.ts'),
  'bifurcation-chaos': () => import('./labs/bifurcation-chaos.ts'),
  'victory-proofer': () => import('./labs/victory-proofer.ts'),
  'turing-tape-vm': () => import('./labs/turing-tape-vm/index.ts'),
};

export function getSandboxLoader(
  slug: string
): (() => Promise<SandboxPluginModule>) | undefined {
  return Object.prototype.hasOwnProperty.call(SANDBOX_LOADERS, slug)
    ? SANDBOX_LOADERS[slug as SandboxSlug]
    : undefined;
}
