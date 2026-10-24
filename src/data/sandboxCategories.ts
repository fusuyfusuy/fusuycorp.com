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

export interface SandboxSensoryProfile {
  audio: 'none' | 'interactive' | 'ambient' | 'synth';
  motion: 'gentle' | 'moderate' | 'rapid' | 'flashing';
  cognitiveLoad: 'low' | 'medium' | 'high';
  calmSafe: boolean;
}

export const SENSORY_PROFILES: Record<string, SandboxSensoryProfile> = {
  'particle-physics': { audio: 'none', motion: 'moderate', cognitiveLoad: 'low', calmSafe: true },
  'cellular-automata': { audio: 'interactive', motion: 'moderate', cognitiveLoad: 'medium', calmSafe: true },
  'boids': { audio: 'interactive', motion: 'moderate', cognitiveLoad: 'low', calmSafe: true },
  'chiptune': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'high', calmSafe: false },
  'bytebeat': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'high', calmSafe: false },
  'double-pendulum': { audio: 'none', motion: 'rapid', cognitiveLoad: 'low', calmSafe: false },
  'euclidean-rhythms': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'medium', calmSafe: true },
  'ascii-cam': { audio: 'none', motion: 'moderate', cognitiveLoad: 'low', calmSafe: true },
  'fluid-dynamics': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'physarum': { audio: 'none', motion: 'moderate', cognitiveLoad: 'medium', calmSafe: true },
  'sandpile': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'langtons-ant': { audio: 'none', motion: 'moderate', cognitiveLoad: 'medium', calmSafe: true },
  'smoothlife': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'softbody-jelly': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'theremin': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'low', calmSafe: false },
  'granular-shredder': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'medium', calmSafe: false },
  'sdf-raymarcher': { audio: 'none', motion: 'moderate', cognitiveLoad: 'medium', calmSafe: true },
  'gravity-nbody': { audio: 'none', motion: 'rapid', cognitiveLoad: 'medium', calmSafe: false },
  'modem-telecom': { audio: 'synth', motion: 'gentle', cognitiveLoad: 'high', calmSafe: false },
  'barnsley-fern': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'chladni-plates': { audio: 'ambient', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'reaction-diffusion': { audio: 'none', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'delaunay-voronoi': { audio: 'none', motion: 'gentle', cognitiveLoad: 'medium', calmSafe: true },
  'audio-visualizer-3d': { audio: 'ambient', motion: 'moderate', cognitiveLoad: 'low', calmSafe: true },
  'strange-attractors-3d': { audio: 'ambient', motion: 'rapid', cognitiveLoad: 'medium', calmSafe: false },
  'befunge-vm': { audio: 'interactive', motion: 'gentle', cognitiveLoad: 'high', calmSafe: false },
  'poincare-hyperbolic': { audio: 'interactive', motion: 'gentle', cognitiveLoad: 'medium', calmSafe: true },
  'quantum-walk': { audio: 'interactive', motion: 'gentle', cognitiveLoad: 'high', calmSafe: true },
  'lsystem-flora': { audio: 'interactive', motion: 'gentle', cognitiveLoad: 'low', calmSafe: true },
  'rule110-automata': { audio: 'ambient', motion: 'moderate', cognitiveLoad: 'high', calmSafe: false },
  'bifurcation-chaos': { audio: 'ambient', motion: 'gentle', cognitiveLoad: 'high', calmSafe: false },
  'victory-proofer': { audio: 'interactive', motion: 'gentle', cognitiveLoad: 'high', calmSafe: true }
};
