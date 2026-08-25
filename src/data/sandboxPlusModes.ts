export interface PlusModeFeature {
  title: string;
  desc: string;
}

export interface PlusModeConfig {
  slug: string;
  hasPlus?: boolean;
  hasNoPlusNotice?: boolean; // Special curated "No Plus Mode" Easter egg notification
  unlockThreshold?: number;
  badge?: { tr: string; en: string };
  noPlusMessage?: { tr: string; en: string };
  title?: { tr: string; en: string };
  description?: { tr: string; en: string };
  features?: {
    tr: PlusModeFeature[];
    en: PlusModeFeature[];
  };
}

export const SANDBOX_PLUS_MODES: Record<string, PlusModeConfig> = {
  'particle-physics': {
    slug: 'particle-physics',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "5 REJİMLİ BÜYÜK FİZİK LABORATUVARI // 10.000 PARÇACIK",
      en: "5-REGIME GRAND PHYSICS LABORATORY // 10,000 PARTICLES"
    },
    description: {
      tr: "Süpernova Termal Haritası, Relativistik Kerr Kutup Jetleri, Pilot Dalga Kuantumu, Tokamak Manyetik Plazma Füzyonu ve 3 Cisimli Galaksi Çarpışması.",
      en: "Supernova Velocity Heatmap, Relativistic Kerr Polar Jets, Pilot-Wave Quantum Hydrodynamics, Tokamak Magnetic Pinch Fusion, and 3-Body Galaxy Merger."
    },
    features: {
      tr: [
        { title: "Kerr Kutup Jetleri & Süpernova", desc: "Olay ufkuna çekilen parçacıkların ışık hızında fışkırması ve 10k termal hız haritası." },
        { title: "Kuantum Pilot Dalgası", desc: "2D dalga PDE yüzeyinde kuantize Bessel halkaları ve çift yarık kırınımı." },
        { title: "Tokamak Plazma & Galaksi Çarpışması", desc: "Lorentz manyetik kıskacı, füzyon parlamaları ve 3 galaktik çekirdeğin kütleçekimsel gelgit kuyrukları." }
      ],
      en: [
        { title: "Kerr Polar Jets & Supernova", desc: "Relativistic light-speed beam eruptions and 10k velocity heatmap tracing." },
        { title: "Pilot-Wave Hydrodynamics", desc: "2D wave PDE surface with quantized Bessel corrals and double-slit diffraction." },
        { title: "Tokamak Plasma & Galaxy Merger", desc: "Lorentz magnetic pinch fusion sparks and 3-body galactic tidal bridges." }
      ]
    }
  },
  'cellular-automata': {
    slug: 'cellular-automata',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "5 REJİMLİ EVRİM VE HESAPLAMA LABORATUVARI // LENIA, BRIAN'S BRAIN & WIREWORLD",
      en: "5-REGIME EVOLUTION & COMPUTATION LAB // LENIA, BRIAN'S BRAIN & WIREWORLD"
    },
    description: {
      tr: "Sürekli Morfolojik Lenia Solitonları, Brian's Brain Uyarılabilir Spiral Medyası, Langton Turmite Çoklu-Ajan Kolonisi, Wireworld Dijital Mantık Kapıları ve 5-Türlü Döngüsel Ekolojik Girdap.",
      en: "Continuous Morphological Lenia Solitons, Brian's Brain Excitable Spiral Media, Langton's Turmites Multi-Agent Colony, Wireworld Digital Logic Gates, and 5-Species Cyclic Ecological Vortex."
    },
    features: {
      tr: [
        { title: "Sürekli Lenia & Solitonlar", desc: "Kesintisiz uzayda Gauss çekirdek konvolüsyonuyla kendiliğinden bölünen organik yapay yaşam formları." },
        { title: "Brian's Brain & Wireworld Mantık", desc: "Nöral aksiyon dalgaları, BZ spiral girdapları ve çalışan sayısal mantık devreleri / saat osilatörleri." },
        { title: "Turmite Kolonileri & 5-Türlü Ekoloji", desc: "Çoklu Turing ajanlarının inşa ettiği otoyollar ve yırtıcı-av döngüsel türbülansı." }
      ],
      en: [
        { title: "Continuous Lenia & Solitons", desc: "Smooth Gaussian kernel convolution giving rise to self-replicating artificial life creatures." },
        { title: "Brian's Brain & Wireworld Logic", desc: "Neural action waves, BZ spiral vortexes, and operational digital boolean logic gates." },
        { title: "Turmite Colonies & 5-Species Ecology", desc: "Multi-agent Turing highway construction and predator-prey cyclic ecological turbulence." }
      ]
    }
  },
  'boids': {
    slug: 'boids',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "5 REJİMLİ SÜRÜ DİNAMİĞİ & EKOLOJİ LABORATUVARI // 600+ KUŞ",
      en: "5-REGIME FLOCKING DYNAMICS & ECOLOGY LAB // 600+ BOIDS"
    },
    description: {
      tr: "Sığırcık Sürüsü Girdabı (k=7 Topolojik Mesafe), 3-Türlü Av-Avcı Savaşı, Derin Deniz Biyolüminesansı, Termal Atmosferik Rüzgarlar ve Çoklu-Biyom Koloni Rekabeti.",
      en: "Starling Murmuration Vortex (k=7 Topological Distance), 3-Species Apex Predator War, Abyssal Bioluminescence, Thermal Atmospheric Updrafts, and Multi-Biome Colony Competition."
    },
    features: {
      tr: [
        { title: "Topolojik Sığırcık Girdabı", desc: "Metrik yarıçap yerine en yakın 7 komşuyla haberleşen 3D pseudo-derinlikli devasa sığırcık burgusu." },
        { title: "3-Türlü Av-Avcı & Koruyucu Savunması", desc: "Avcı şahinlerin pike saldırıları, avların küresel panik kalkanı ve koruyucu doğan eskortları." },
        { title: "Biyolüminesans & Termal Rüzgar Akımları", desc: "Açısal ivmeyle parlayan deniz organizmaları ve termal bacalarda süzülen atmosferik planörler." }
      ],
      en: [
        { title: "Topological Starling Murmuration", desc: "Dynamic 3D pseudo-depth starling ribbon banking interacting with k=7 topological nearest neighbors." },
        { title: "3-Species Apex Hawk War", desc: "Predatory diving strikes, defensive flash expansion spheres, and falcon guardian escort interceptors." },
        { title: "Bioluminescence & Thermal Wind Fields", desc: "Acceleration-luminescent abyssal marine swarms and atmospheric updraft soaring dynamics." }
      ]
    }
  },
  'fluid-dynamics': {
    slug: 'fluid-dynamics',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "HİPER-VİSKOZ GİRDAP FIRTINASI",
      en: "HYPER-VISCOUS VORTEX STORM"
    },
    description: {
      tr: "128x128 ultra ince Euler ızgarası, 4-köşe boya fıskiyesi ve girdap sınırlama fiziği.",
      en: "128x128 ultra-dense Eulerian grid, 4-corner dye fountains, and vorticity confinement."
    },
    features: {
      tr: [
        { title: "128x128 Izgara", desc: "Standart ızgaranın 4 katı çözünürlük." },
        { title: "4-Renk Boya Fıskiyesi", desc: "Sürekli boya enjekte eden dinamik nozüller." },
        { title: "Girdap Sınırlama", desc: "Küçük ölçekli türbülansı koruyan fizik motoru." }
      ],
      en: [
        { title: "128x128 Resolution", desc: "4x resolution of the standard grid." },
        { title: "4-Dye Fountains", desc: "Continuous multi-color pigment injectors." },
        { title: "Vorticity Confinement", desc: "Physics maintaining fine-scale swirl details." }
      ]
    }
  },
  'reaction-diffusion': {
    slug: 'reaction-diffusion',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "ÇOK BOYUTLU TURING RENK MORFOGENEZİ",
      en: "MULTISCALE TURING COLOR MORPHOGENESIS"
    },
    description: {
      tr: "8 egzotik kimyasal desen fazı, canlı spektrum gradyan eşleyici ve oto-mutasyon.",
      en: "8 exotic chemical phase regimes, live spectrum gradient mapper, and auto-mutation."
    },
    features: {
      tr: [
        { title: "8 Egzotik Faz", desc: "Spiraller, mitoz, dalgalar ve kristal labirentler." },
        { title: "Canlı Spektrum", desc: "Gerçek zamanlı renk paleti gradyan eşlemesi." },
        { title: "Oto-Kimyasal Mutasyon", desc: "Zamanla evrilen F ve K parametreleri." }
      ],
      en: [
        { title: "8 Exotic Phases", desc: "Spirals, solitons, mitosis, and crystal mazes." },
        { title: "Live Spectrum", desc: "Real-time palette gradient heat mapping." },
        { title: "Auto-Mutation", desc: "Evolving continuous F and K morph parameters." }
      ]
    }
  },
  'chiptune': {
    slug: 'chiptune',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "5 SES ÇİPİ VE 32-ADIM POLİFONİK TRACKER // NES, SID 6581 & YM2612 FM",
      en: "5 SOUND CHIPS & 32-STEP POLYPHONIC TRACKER // NES, SID 6581 & YM2612 FM"
    },
    description: {
      tr: "Commodore 64 SID 6581 Rezonanslı Filtresi & Halka Modülasyonu, Sega Genesis YM2612 4-Operatörlü FM Sentezi, NES 2A03 Değişken Darbe Genişliği, Game Boy DMG Özel Dalga Tablosu ve Amiga Paula MOD Örnekleyici.",
      en: "Commodore 64 SID 6581 Resonant Filter & Ring Modulation, Sega Genesis YM2612 4-Operator FM Synthesis, NES 2A03 Variable Pulse Duty Cycles, Game Boy DMG Custom Wavetable, and Amiga Paula MOD Sampler."
    },
    features: {
      tr: [
        { title: "SID 6581 & Rezonanslı Filtre", desc: "Durum değişkenli alçak/bant/yüksek geçiren filtre, rezonans süpürmesi ve halka modülasyonu." },
        { title: "YM2612 4-Operatör FM Sentezi", desc: "Taşıyıcı-modülatör faz modülasyonu ile metalik çan tınıları ve vurucu FM basları." },
        { title: "32-Adım Tracker & Bitcrusher", desc: "Genişletilmiş 32 adımlı melodi hafızası, kanal susturma/solo ve 1-8 bit kuantizasyon." }
      ],
      en: [
        { title: "SID 6581 & Resonant Filter", desc: "State-variable LP/BP/HP filter sweep, adjustable Q resonance, and ring modulation." },
        { title: "YM2612 4-Operator FM Synthesis", desc: "Carrier-modulator phase modulation yielding metallic bell timbres and punchy FM bass." },
        { title: "32-Step Tracker & Bitcrusher", desc: "Extended 32-step pattern memory, per-track mute/solo, and 1-8 bit quantization." }
      ]
    }
  },
  'double-pendulum': {
    slug: 'double-pendulum',
    hasPlus: true,
    unlockThreshold: 300,
    badge: {
      tr: "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "4 REJİMLİ KAOS DİNAMİĞİ LABORATUVARI // RK4, LYAPUNOV & POINCARÉ",
      en: "4-REGIME CHAOS DYNAMICS LAB // RK4, LYAPUNOV & POINCARÉ"
    },
    description: {
      tr: "100-Sarkaçlı Lyapunov Şerit Ayrışması, Gerçek Zamanlı Faz Uzayı Poincaré Portresi, Fraktal Flip-Zamanı Havza Haritası ve Harmonik WebAudio Kaos Sonifikasyonu.",
      en: "100-Pendulum Lyapunov Ribbon Divergence, Real-Time Phase Space Poincaré Portrait, Fractal Flip-Time Basin Map, and Harmonic WebAudio Chaos Sonification."
    },
    features: {
      tr: [
        { title: "100-Sarkaç Lyapunov Şeridi", desc: "10⁻⁵ radyanlık mikro farkla başlayan 100 eşlenik sarkacın faz uzayında kelebek etkisiyle üssel ayrışması." },
        { title: "Faz Portresi & Fraktal Havza", desc: "Canlı açı-hız (θ, ω) Poincaré yörünge haritası ve ters dönme sürelerine göre taranmış interaktif başlangıç havzası." },
        { title: "Harmonik Kaos Ses Sentezi", desc: "Açısal ivmeler ve döngüsel taklalarla tetiklenen pentatonik FM çan sesleri ve dinamik filtre rezonansı." }
      ],
      en: [
        { title: "100-Pendulum Lyapunov Ribbon", desc: "Exponential phase divergence of 100 coupled pendulums initialized with 10⁻⁵ radian perturbations." },
        { title: "Phase Portrait & Fractal Basin", desc: "Live (θ, ω) Poincaré trajectory mapping and interactive flip-time initial condition basin explorer." },
        { title: "Harmonic Chaos Sonification", desc: "Angular acceleration and loop-driven pentatonic FM bell synthesis with dynamic filter resonance." }
      ]
    }
  },
  // Curated Special Item: Bytebeat has No Plus Mode Easter Egg Notification
  'bytebeat': {
    slug: 'bytebeat',
    hasPlus: false,
    hasNoPlusNotice: true,
    unlockThreshold: 300,
    noPlusMessage: {
      tr: "ÜZGÜNÜZ, BU DENEYİN BİR PLUS MODU YOK!",
      en: "SORRY, THIS EXPERIMENT DOES NOT HAVE A PLUS MODE!"
    }
  }
};

export function getPlusMode(slug: string): PlusModeConfig | undefined {
  return SANDBOX_PLUS_MODES[slug];
}

export function hasPlusMode(slug: string): boolean {
  return Boolean(SANDBOX_PLUS_MODES[slug]?.hasPlus);
}

export function hasNoPlusNotice(slug: string): boolean {
  return Boolean(SANDBOX_PLUS_MODES[slug]?.hasNoPlusNotice);
}

export function getNoPlusNotice(slug: string): PlusModeConfig | undefined {
  return SANDBOX_PLUS_MODES[slug]?.hasNoPlusNotice ? SANDBOX_PLUS_MODES[slug] : undefined;
}
