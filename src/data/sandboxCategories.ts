export type ToyCategory = 'physics' | 'automata' | 'audio' | 'chaos' | 'esoteric';

export const SANDBOX_CATEGORIES: Record<string, ToyCategory> = {
  'particle-physics': 'physics',
  'cellular-automata': 'automata',
  'boids': 'physics',
  'chiptune': 'audio',
  'bytebeat': 'audio',
  'double-pendulum': 'physics',
  'euclidean-rhythms': 'audio',
  'ascii-cam': 'esoteric',
  'fluid-dynamics': 'physics',
  'physarum': 'automata',
  'sandpile': 'automata',
  'langtons-ant': 'automata',
  'smoothlife': 'automata',
  'softbody-jelly': 'physics',
  'theremin': 'audio',
  'granular-shredder': 'audio',
  'sdf-raymarcher': 'esoteric',
  'gravity-nbody': 'physics',
  'modem-telecom': 'audio',
  'barnsley-fern': 'chaos',
  'chladni-plates': 'chaos',
  'reaction-diffusion': 'chaos',
  'delaunay-voronoi': 'chaos',
  'audio-visualizer-3d': 'audio',
  'strange-attractors-3d': 'chaos',
  'befunge-vm': 'esoteric',
  'poincare-hyperbolic': 'esoteric',
  'quantum-walk': 'esoteric',
  'lsystem-flora': 'esoteric',
  'rule110-automata': 'automata',
  'bifurcation-chaos': 'chaos',
  'victory-proofer': 'esoteric'
};

export const CATEGORY_DEFINITIONS = {
  tr: [
    { id: 'all', label: 'TÜMÜ', count: 32 },
    { id: 'physics', label: '⚡ FİZİK & MEKANİK', count: 6 },
    { id: 'automata', label: '🧬 HÜCRESEL OTOMATA', count: 6 },
    { id: 'audio', label: '🎵 SES & DSP SENTEZ', count: 7 },
    { id: 'chaos', label: '🌀 KAOS & MATEMATİK', count: 6 },
    { id: 'esoteric', label: '🔮 EZOTERİK & GEOMETRİ', count: 7 }
  ],
  en: [
    { id: 'all', label: 'ALL', count: 32 },
    { id: 'physics', label: '⚡ PHYSICS & MECHANICS', count: 6 },
    { id: 'automata', label: '🧬 CELLULAR AUTOMATA', count: 6 },
    { id: 'audio', label: '🎵 AUDIO & DSP SYNTHS', count: 7 },
    { id: 'chaos', label: '🌀 CHAOS & MATHEMATICS', count: 6 },
    { id: 'esoteric', label: '🔮 ESOTERIC & GEOMETRY', count: 7 }
  ]
};
