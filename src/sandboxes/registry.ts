/**
 * Greenroom Sandbox Engine — Single Source of Truth Registry.
 * Holds all 33 sandboxes, derived category counts, bilingual TR/EN metadata,
 * sensory profiles, Plus Mode configs, and lazy code-split plugin loaders.
 */

import type {
  Locale,
  SandboxManifest,
  SandboxPluginModule,
  ToyCategory,
} from "./engine/types.ts";

export const SANDBOX_REGISTRY: readonly SandboxManifest[] = [
  {
    "slug": "particle-physics",
    "breadcrumbCode": "PARTICLE-PHYSICS.CANVAS",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "moderate",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "5 REJİMLİ BÜYÜK FİZİK LABORATUVARI // 10.000 PARÇACIK",
        "en": "5-REGIME GRAND PHYSICS LABORATORY // 10,000 PARTICLES"
      },
      "description": {
        "tr": "Süpernova Termal Haritası, Relativistik Kerr Kutup Jetleri, Pilot Dalga Kuantumu, Tokamak Manyetik Plazma Füzyonu ve 3 Cisimli Galaksi Çarpışması.",
        "en": "Supernova Velocity Heatmap, Relativistic Kerr Polar Jets, Pilot-Wave Quantum Hydrodynamics, Tokamak Magnetic Pinch Fusion, and 3-Body Galaxy Merger."
      },
      "features": {
        "tr": [
          {
            "title": "Kerr Kutup Jetleri & Süpernova",
            "desc": "Olay ufkuna çekilen parçacıkların ışık hızında fışkırması ve 10k termal hız haritası."
          },
          {
            "title": "Kuantum Pilot Dalgası",
            "desc": "2D dalga PDE yüzeyinde kuantize Bessel halkaları ve çift yarık kırınımı."
          },
          {
            "title": "Tokamak Plazma & Galaksi Çarpışması",
            "desc": "Lorentz manyetik kıskacı, füzyon parlamaları ve 3 galaktik çekirdeğin kütleçekimsel gelgit kuyrukları."
          }
        ],
        "en": [
          {
            "title": "Kerr Polar Jets & Supernova",
            "desc": "Relativistic light-speed beam eruptions and 10k velocity heatmap tracing."
          },
          {
            "title": "Pilot-Wave Hydrodynamics",
            "desc": "2D wave PDE surface with quantized Bessel corrals and double-slit diffraction."
          },
          {
            "title": "Tokamak Plasma & Galaxy Merger",
            "desc": "Lorentz magnetic pinch fusion sparks and 3-body galactic tidal bridges."
          }
        ]
      }
    },
    "tr": {
      "title": "Parçacık Fiziği Laboratuvarı",
      "subtitle": "Yerçekimi Kuyuları & Girdap Kuvvetleri",
      "pageTitle": "Parçacık Fiziği Simülatörü // Yusuf Akçakaya",
      "h1": "PARÇACIK FİZİĞİ SİMÜLATÖRÜ",
      "lead": "Sıfır bağımlılıklı HTML5 2D Canvas vektör fiziği ve kinetik etkileşim motoru.",
      "description": "3.000 parçacığı Newton-Euler entegrasyonu, çekim kuyuları, itici şok dalgaları ve girdap vektörleriyle gerçek zamanlı simüle eden 2D Canvas fizik laboratuvarı.",
      "badge": "FİZİK OYUNCAĞI",
      "tags": [
        "Canvas2D",
        "Fizik",
        "Matematik",
        "Euler"
      ],
      "stats": [
        {
          "label": "Parçacık",
          "value": "3.000 Adet"
        },
        {
          "label": "Kare Hızı",
          "value": "60 FPS Saf Canvas"
        },
        {
          "label": "Entegrasyon",
          "value": "Newton-Euler"
        }
      ]
    },
    "en": {
      "title": "Particle Physics Lab",
      "subtitle": "Gravity Wells & Vortex Forces",
      "pageTitle": "Particle Physics Simulator // Yusuf Akçakaya",
      "h1": "PARTICLE PHYSICS SIMULATOR",
      "lead": "Zero-dependency HTML5 2D Canvas vector mechanics running at full 60 FPS frame rate.",
      "description": "2D Canvas vector kinetic playground with 3,000 particles, Newton-Euler integration, gravity wells, repulsors, and drag friction.",
      "badge": "PHYSICS TOY",
      "tags": [
        "Canvas2D",
        "Physics",
        "Math",
        "Euler"
      ],
      "stats": [
        {
          "label": "Particles",
          "value": "3,000 Units"
        },
        {
          "label": "Frame Rate",
          "value": "60 FPS Raw Canvas"
        },
        {
          "label": "Integration",
          "value": "Newton-Euler"
        }
      ]
    }
  },
  {
    "slug": "cellular-automata",
    "breadcrumbCode": "CELLULAR-AUTOMATA.GRID",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "moderate",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "5 REJİMLİ EVRİM VE HESAPLAMA LABORATUVARI // LENIA, BRIAN'S BRAIN & WIREWORLD",
        "en": "5-REGIME EVOLUTION & COMPUTATION LAB // LENIA, BRIAN'S BRAIN & WIREWORLD"
      },
      "description": {
        "tr": "Sürekli Morfolojik Lenia Solitonları, Brian's Brain Uyarılabilir Spiral Medyası, Langton Turmite Çoklu-Ajan Kolonisi, Wireworld Dijital Mantık Kapıları ve 5-Türlü Döngüsel Ekolojik Girdap.",
        "en": "Continuous Morphological Lenia Solitons, Brian's Brain Excitable Spiral Media, Langton's Turmites Multi-Agent Colony, Wireworld Digital Logic Gates, and 5-Species Cyclic Ecological Vortex."
      },
      "features": {
        "tr": [
          {
            "title": "Sürekli Lenia & Solitonlar",
            "desc": "Kesintisiz uzayda Gauss çekirdek konvolüsyonuyla kendiliğinden bölünen organik yapay yaşam formları."
          },
          {
            "title": "Brian's Brain & Wireworld Mantık",
            "desc": "Nöral aksiyon dalgaları, BZ spiral girdapları ve çalışan sayısal mantık devreleri / saat osilatörleri."
          },
          {
            "title": "Turmite Kolonileri & 5-Türlü Ekoloji",
            "desc": "Çoklu Turing ajanlarının inşa ettiği otoyollar ve yırtıcı-av döngüsel türbülansı."
          }
        ],
        "en": [
          {
            "title": "Continuous Lenia & Solitons",
            "desc": "Smooth Gaussian kernel convolution giving rise to self-replicating artificial life creatures."
          },
          {
            "title": "Brian's Brain & Wireworld Logic",
            "desc": "Neural action waves, BZ spiral vortexes, and operational digital boolean logic gates."
          },
          {
            "title": "Turmite Colonies & 5-Species Ecology",
            "desc": "Multi-agent Turing highway construction and predator-prey cyclic ecological turbulence."
          }
        ]
      }
    },
    "tr": {
      "title": "Hücresel Otomat & Üretken Sanat",
      "subtitle": "Conway's Life & Çoklu Kural Evreni",
      "pageTitle": "Hücresel Otomata Simülatörü // Yusuf Akçakaya",
      "h1": "HÜCRESEL OTOMATA SİMÜLATÖRÜ",
      "lead": "Ayrık ızgara üzerinde deterministik evrim, planör tabancaları ve kaos desenleri.",
      "description": "Conway's Game of Life, HighLife ve Seeds algoritmalarını destekleyen, toroidal 2D ızgara üzerinde hazır desen damgalama ve renk gradyanları sunan hücresel otomat motoru.",
      "badge": "OTOMAT OYUNCAĞI",
      "tags": [
        "Otomat",
        "Conway",
        "ÜretkenSanat",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Izgara",
          "value": "120x80 Toroidal"
        },
        {
          "label": "Kurallar",
          "value": "Life / HighLife / Seeds"
        },
        {
          "label": "Önbellek",
          "value": "Çift Uint8Array"
        }
      ]
    },
    "en": {
      "title": "Cellular Automata & Generative Art",
      "subtitle": "Conway's Life & Multi-Rule Emergence",
      "pageTitle": "Cellular Automata Simulator // Yusuf Akçakaya",
      "h1": "CELLULAR AUTOMATA SIMULATOR",
      "lead": "Discrete grid deterministic evolution, glider guns, and emergent complex chaos patterns.",
      "description": "Toroidal 2D grid cellular automata supporting Conway's Game of Life, HighLife, and Seeds with pattern library and color aging.",
      "badge": "AUTOMATA TOY",
      "tags": [
        "Automata",
        "Conway",
        "GenerativeArt",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Grid Size",
          "value": "120x80 Toroidal"
        },
        {
          "label": "Rulesets",
          "value": "Life / HighLife / Seeds"
        },
        {
          "label": "Buffering",
          "value": "Double Uint8Array"
        }
      ]
    }
  },
  {
    "slug": "boids",
    "breadcrumbCode": "BOIDS.FLOCKING",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "moderate",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "5 REJİMLİ SÜRÜ DİNAMİĞİ & EKOLOJİ LABORATUVARI // 600+ KUŞ",
        "en": "5-REGIME FLOCKING DYNAMICS & ECOLOGY LAB // 600+ BOIDS"
      },
      "description": {
        "tr": "Sığırcık Sürüsü Girdabı (k=7 Topolojik Mesafe), 3-Türlü Av-Avcı Savaşı, Derin Deniz Biyolüminesansı, Termal Atmosferik Rüzgarlar ve Çoklu-Biyom Koloni Rekabeti.",
        "en": "Starling Murmuration Vortex (k=7 Topological Distance), 3-Species Apex Predator War, Abyssal Bioluminescence, Thermal Atmospheric Updrafts, and Multi-Biome Colony Competition."
      },
      "features": {
        "tr": [
          {
            "title": "Topolojik Sığırcık Girdabı",
            "desc": "Metrik yarıçap yerine en yakın 7 komşuyla haberleşen 3D pseudo-derinlikli devasa sığırcık burgusu."
          },
          {
            "title": "3-Türlü Av-Avcı & Koruyucu Savunması",
            "desc": "Avcı şahinlerin pike saldırıları, avların küresel panik kalkanı ve koruyucu doğan eskortları."
          },
          {
            "title": "Biyolüminesans & Termal Rüzgar Akımları",
            "desc": "Açısal ivmeyle parlayan deniz organizmaları ve termal bacalarda süzülen atmosferik planörler."
          }
        ],
        "en": [
          {
            "title": "Topological Starling Murmuration",
            "desc": "Dynamic 3D pseudo-depth starling ribbon banking interacting with k=7 topological nearest neighbors."
          },
          {
            "title": "3-Species Apex Hawk War",
            "desc": "Predatory diving strikes, defensive flash expansion spheres, and falcon guardian escort interceptors."
          },
          {
            "title": "Bioluminescence & Thermal Wind Fields",
            "desc": "Acceleration-luminescent abyssal marine swarms and atmospheric updraft soaring dynamics."
          }
        ]
      }
    },
    "tr": {
      "title": "Boids Sürü Zekâsı",
      "subtitle": "Craig Reynolds Yapay Yaşam Simülasyonu",
      "pageTitle": "Boids Sürü Algoritması // Yusuf Akçakaya",
      "h1": "BOIDS SÜRÜ DİNAMİĞİ",
      "lead": "Craig Reynolds'ın ACM SIGGRAPH 1987 sürü zekası algoritması ve yırtıcı kaçınma vektörleri.",
      "description": "Ayrılma, Yönelme ve Bütünleşme otonom yönlendirme kuralları ve avcıdan kaçış mekaniği ile organik kuş sürüsü ve balık okulu simülasyonu.",
      "badge": "SÜRÜ OYUNCAĞI",
      "tags": [
        "YapayYaşam",
        "Boids",
        "Sürü",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Ajanlar",
          "value": "250 Boid"
        },
        {
          "label": "Kuvvetler",
          "value": "Ayrılma/Uyum/Bütünleşme"
        },
        {
          "label": "Avcı",
          "value": "Dinamik Kovalama"
        }
      ]
    },
    "en": {
      "title": "Boids Swarm Intelligence",
      "subtitle": "Craig Reynolds Artificial Life Flocking",
      "pageTitle": "Boids Flocking Algorithm // Yusuf Akçakaya",
      "h1": "BOIDS FLOCKING DYNAMICS",
      "lead": "Craig Reynolds' ACM SIGGRAPH 1987 swarm intelligence artificial life algorithm and predator avoidance.",
      "description": "Autonomous agent simulation demonstrating Separation, Alignment, and Cohesion steering behaviors with dynamic predator avoidance.",
      "badge": "SWARM TOY",
      "tags": [
        "ArtificialLife",
        "Boids",
        "Flocking",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Agents",
          "value": "250 Boids"
        },
        {
          "label": "Behaviors",
          "value": "Sep / Align / Coh"
        },
        {
          "label": "Predator",
          "value": "Dynamic Chase"
        }
      ]
    }
  },
  {
    "slug": "chiptune",
    "breadcrumbCode": "CHIPTUNE.SYNTH",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "5 SES ÇİPİ VE 32-ADIM POLİFONİK TRACKER // NES, SID 6581 & YM2612 FM",
        "en": "5 SOUND CHIPS & 32-STEP POLYPHONIC TRACKER // NES, SID 6581 & YM2612 FM"
      },
      "description": {
        "tr": "Commodore 64 SID 6581 Rezonanslı Alçak Geçiren Filtresi, Sega Genesis YM2612 2-Operatörlü FM Sentezi, NES 2A03 Değişken Darbe Genişliği, Game Boy DMG Darbe Doluluk Tınıları ve Amiga Paula MOD Örnekleyici.",
        "en": "Commodore 64 SID 6581 Resonant Lowpass Filter, Sega Genesis YM2612 2-Operator FM Synthesis, NES 2A03 Variable Pulse Duty Cycles, Game Boy DMG Pulse Duty Timbres, and Amiga Paula MOD Sampler."
      },
      "features": {
        "tr": [
          {
            "title": "SID 6581 & Rezonanslı Filtre",
            "desc": "Rezonanslı alçak geçiren filtre süpürmesi ve ayarlanabilir Q rezonansı."
          },
          {
            "title": "YM2612 2-Operatör FM Sentezi",
            "desc": "Taşıyıcı-modülatör faz modülasyonu ile metalik çan tınıları ve vurucu FM basları."
          },
          {
            "title": "32-Adım Tracker & Bitcrusher",
            "desc": "Genişletilmiş 32 adımlı melodi hafızası, kanal susturma/solo ve 1-8 bit kuantizasyon."
          }
        ],
        "en": [
          {
            "title": "SID 6581 & Resonant Filter",
            "desc": "Resonant lowpass filter sweep with adjustable Q resonance."
          },
          {
            "title": "YM2612 2-Operator FM Synthesis",
            "desc": "Carrier-modulator phase modulation yielding metallic bell timbres and punchy FM bass."
          },
          {
            "title": "32-Step Tracker & Bitcrusher",
            "desc": "Extended 32-step pattern memory, per-track mute/solo, and 1-8 bit quantization."
          }
        ]
      }
    },
    "tr": {
      "title": "8-Bit Chiptune Adım Tracker",
      "subtitle": "WebAudio Polifonik Ritim & QWERTY Piyano",
      "pageTitle": "8-Bit Chiptune Sentezleyici // Yusuf Akçakaya",
      "h1": "8-BİT CHIPTUNE SENTEZLEYİCİ",
      "lead": "Web Audio API ile sıfırdan oluşturulan osilatörler, arpejler ve retro ses dalgaları.",
      "description": "16 adımlı çok kanallı polifonik WebAudio ritim sekanslayıcı; pulse/saw/triangle/noise dalga formları, canlı QWERTY klavye ve cyberpunk presetleri.",
      "badge": "SES OYUNCAĞI",
      "tags": [
        "WebAudio",
        "Chiptune",
        "DSP",
        "Synth"
      ],
      "stats": [
        {
          "label": "Kanallar",
          "value": "4 Ses Kanalı"
        },
        {
          "label": "Adımlar",
          "value": "16 Adım Polifoni"
        },
        {
          "label": "Ses Motoru",
          "value": "Saf WebAudio DSP"
        }
      ]
    },
    "en": {
      "title": "8-Bit Chiptune Step Tracker",
      "subtitle": "WebAudio Polyphonic Sequencer & Piano",
      "pageTitle": "8-Bit Chiptune Synthesizer // Yusuf Akçakaya",
      "h1": "8-BIT CHIPTUNE SYNTHESIZER",
      "lead": "Hardware-style synthesis using custom Web Audio API oscillator nodes and step sequencer.",
      "description": "In-browser 16-step polyphonic WebAudio rhythm sequencer with pulse/saw waveforms, live QWERTY keyboard, and cyberpunk presets.",
      "badge": "AUDIO TOY",
      "tags": [
        "WebAudio",
        "Chiptune",
        "DSP",
        "Synth"
      ],
      "stats": [
        {
          "label": "Voices",
          "value": "4 Sound Channels"
        },
        {
          "label": "Sequence",
          "value": "16-Step Polyphony"
        },
        {
          "label": "Engine",
          "value": "Native WebAudio DSP"
        }
      ]
    }
  },
  {
    "slug": "bytebeat",
    "breadcrumbCode": "BYTEBEAT.ALGO",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": false,
      "hasNoPlusNotice": true,
      "unlockThreshold": 300,
      "noPlusMessage": {
        "tr": "ÜZGÜNÜZ, BU DENEYİN BİR PLUS MODU YOK!",
        "en": "SORRY, THIS EXPERIMENT DOES NOT HAVE A PLUS MODE!"
      }
    },
    "tr": {
      "title": "Bytebeat Kod Sentezleyici",
      "subtitle": "Tek Satır Matematik Formülü ile 8-Bit Müzik",
      "pageTitle": "Bytebeat Matematiksel Müzik // Yusuf Akçakaya",
      "h1": "BYTEBEAT MATEMATİKSEL MÜZİK",
      "lead": "Viznut'un keşfettiği tek satırlık aritmetik C ifadeleriyle saf algoritmik ses üretimi.",
      "description": "Tek satırlık C ve JavaScript bitwise aritmetik formüllerini gerçek zamanlı ses sinyaline dönüştüren, interaktif osiloskop ve spektrum analizörü içeren bytebeat motoru.",
      "badge": "BYTEBEAT OYUNCAĞI",
      "tags": [
        "Bytebeat",
        "WebAudio",
        "Demoscene",
        "Matematik"
      ],
      "stats": [
        {
          "label": "Örnekleme",
          "value": "8kHz — 44.1kHz"
        },
        {
          "label": "Görsel",
          "value": "Canlı Osiloskop"
        },
        {
          "label": "Derleme",
          "value": "İstemci İçi JIT"
        }
      ]
    },
    "en": {
      "title": "Bytebeat Code Synthesizer",
      "subtitle": "One-Line Formula Algorithmic Music",
      "pageTitle": "Bytebeat Code Music Synth // Yusuf Akçakaya",
      "h1": "BYTEBEAT CODE MUSIC SYNTH",
      "lead": "Viznut's generative one-liner arithmetic C expressions producing raw algorithmic 8-bit audio.",
      "description": "One-line C/JS bitwise formula music generator compiling mathematical byte streams into real-time audio with live oscilloscope.",
      "badge": "BYTEBEAT TOY",
      "tags": [
        "Bytebeat",
        "WebAudio",
        "Demoscene",
        "Math"
      ],
      "stats": [
        {
          "label": "Sample Rate",
          "value": "8kHz — 44.1kHz"
        },
        {
          "label": "Visualizer",
          "value": "Live Oscilloscope"
        },
        {
          "label": "Compiler",
          "value": "Client-side JIT"
        }
      ]
    }
  },
  {
    "slug": "double-pendulum",
    "breadcrumbCode": "DOUBLE-PENDULUM.CHAOS",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "rapid",
      "cognitiveLoad": "low",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "4 REJİMLİ KAOS DİNAMİĞİ LABORATUVARI // RK4, LYAPUNOV & POINCARÉ",
        "en": "4-REGIME CHAOS DYNAMICS LAB // RK4, LYAPUNOV & POINCARÉ"
      },
      "description": {
        "tr": "100-Sarkaçlı Lyapunov Şerit Ayrışması, Gerçek Zamanlı Faz Uzayı Poincaré Portresi, Fraktal Flip-Zamanı Havza Haritası ve Harmonik WebAudio Kaos Sonifikasyonu.",
        "en": "100-Pendulum Lyapunov Ribbon Divergence, Real-Time Phase Space Poincaré Portrait, Fractal Flip-Time Basin Map, and Harmonic WebAudio Chaos Sonification."
      },
      "features": {
        "tr": [
          {
            "title": "100-Sarkaç Lyapunov Şeridi",
            "desc": "10⁻⁵ radyanlık mikro farkla başlayan 100 eşlenik sarkacın faz uzayında kelebek etkisiyle üssel ayrışması."
          },
          {
            "title": "Faz Portresi & Fraktal Havza",
            "desc": "Canlı açı-hız (θ, ω) Poincaré yörünge haritası ve ters dönme sürelerine göre taranmış interaktif başlangıç havzası."
          },
          {
            "title": "Harmonik Kaos Ses Sentezi",
            "desc": "Açısal ivmeler ve döngüsel taklalarla tetiklenen pentatonik FM çan sesleri ve dinamik filtre rezonansı."
          }
        ],
        "en": [
          {
            "title": "100-Pendulum Lyapunov Ribbon",
            "desc": "Exponential phase divergence of 100 coupled pendulums initialized with 10⁻⁵ radian perturbations."
          },
          {
            "title": "Phase Portrait & Fractal Basin",
            "desc": "Live (θ, ω) Poincaré trajectory mapping and interactive flip-time initial condition basin explorer."
          },
          {
            "title": "Harmonic Chaos Sonification",
            "desc": "Angular acceleration and loop-driven pentatonic FM bell synthesis with dynamic filter resonance."
          }
        ]
      }
    },
    "tr": {
      "title": "Lagrange Çift Sarkaç",
      "subtitle": "Kaos Teorisi & 4. Derece Runge-Kutta",
      "pageTitle": "Çift Sarkaç Kaos Dinamiği // Yusuf Akçakaya",
      "h1": "ÇİFT SARKAÇ KAOS DİNAMİĞİ",
      "lead": "Başlangıç koşullarına aşırı duyarlı 4. Derece Runge-Kutta kaotik hareket dinamiği.",
      "description": "Nonlinear diferansiyel hareket denklemlerini RK4 sayısal entegrasyonuyla çözen, 20 sarkaçlık divergent başlangıç farkı görselleştirmesi ve fosforlu ışık izleri sunan kaos simülasyonu.",
      "badge": "KAOS OYUNCAĞI",
      "tags": [
        "Kaos",
        "Fizik",
        "RK4",
        "Lagrange"
      ],
      "stats": [
        {
          "label": "Entegratör",
          "value": "4. Derece Runge-Kutta"
        },
        {
          "label": "Alt Adım",
          "value": "8 Adım / Kare"
        },
        {
          "label": "Sürü Modu",
          "value": "20 Farklı Yörünge"
        }
      ]
    },
    "en": {
      "title": "Lagrangian Double Pendulum",
      "subtitle": "Chaos Theory & 4th-Order Runge-Kutta",
      "pageTitle": "Double Pendulum Chaos Dynamics // Yusuf Akçakaya",
      "h1": "DOUBLE PENDULUM CHAOS DYNAMICS",
      "lead": "Extreme sensitivity to initial conditions simulated via 4th-order Runge-Kutta numerical integration.",
      "description": "Nonlinear coupled motion simulation solved via RK4 sub-stepping with 20-pendulum divergence visualization and phosphorescent trails.",
      "badge": "CHAOS TOY",
      "tags": [
        "Chaos",
        "Physics",
        "RK4",
        "Lagrange"
      ],
      "stats": [
        {
          "label": "Integrator",
          "value": "4th-Order Runge-Kutta"
        },
        {
          "label": "Sub-Steps",
          "value": "8 Sub-Steps / Frame"
        },
        {
          "label": "Swarm",
          "value": "20 Divergent Orbits"
        }
      ]
    }
  },
  {
    "slug": "euclidean-rhythms",
    "breadcrumbCode": "EUCLIDEAN.RHYTHMS",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Öklid Poliritim Çarkı",
      "subtitle": "Bjorklund Dağılım Algoritması ile Dünya Ritimleri",
      "pageTitle": "Öklid Poliritim Çarkı // Yusuf Akçakaya",
      "h1": "ÖKLİD POLİRİTİM ÇARKI",
      "lead": "Antik Öklid algoritması E(k, n) ile üretilen geleneksel dünya poliritimleri.",
      "description": "Nükleer fizik zamanlama algoritmasını geleneksel dünya müzik ritimlerine dönüştüren, 4 eşmerkezli poliritmik halka sekanslayıcısı ve WebAudio perküsyon sentezi.",
      "badge": "RİTİM OYUNCAĞI",
      "tags": [
        "Ritim",
        "Öklid",
        "WebAudio",
        "Poliritim"
      ],
      "stats": [
        {
          "label": "Halkalar",
          "value": "4 Eşmerkezli Kanal"
        },
        {
          "label": "Algoritma",
          "value": "Bjorklund E(k,n)"
        },
        {
          "label": "Sentez",
          "value": "Analog Perküsyon"
        }
      ]
    },
    "en": {
      "title": "Euclidean Polyrhythm Wheel",
      "subtitle": "Bjorklund Distribution of World Rhythms",
      "pageTitle": "Euclidean Polyrhythm Wheel // Yusuf Akçakaya",
      "h1": "EUCLIDEAN POLYRHYTHM WHEEL",
      "lead": "Ancient Euclidean algorithm E(k, n) distributing hit pulses evenly across polyrhythmic rings.",
      "description": "Nuclear physics timing algorithm generating traditional world musical polyrhythms across 4 concentric tracks with WebAudio percussion.",
      "badge": "RHYTHM TOY",
      "tags": [
        "Polyrhythm",
        "Euclidean",
        "WebAudio",
        "MusicTheory"
      ],
      "stats": [
        {
          "label": "Tracks",
          "value": "4 Concentric Rings"
        },
        {
          "label": "Algorithm",
          "value": "Bjorklund E(k,n)"
        },
        {
          "label": "Synthesis",
          "value": "Analog Drum Voices"
        }
      ]
    }
  },
  {
    "slug": "ascii-cam",
    "breadcrumbCode": "ASCII-CAM.RAYCASTER",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#10b981",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "moderate",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "webcam": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "ASCII Kamera & Video Raycaster",
      "subtitle": "60 FPS Monospace & Braille Karakter Dönüştürücü",
      "pageTitle": "ASCII Kamera & Video Raycaster // Yusuf Akçakaya",
      "h1": "ASCII KAMERA // RAYCASTER",
      "lead": "Luminans örnekleme ve kontrast eşleme ile tarayıcıda çalışan gerçek zamanlı ASCII rasterizasyonu.",
      "description": "Webcam görüntüsünü ve video sinyalini gerçek zamanlı BT.601 algısal parlaklık filtreleriyle monospace ASCII ve Braille karakter dizilerine dönüştüren video dönüştürücü.",
      "badge": "ASCII OYUNCAĞI",
      "tags": [
        "ASCII",
        "WebRTC",
        "Kamera",
        "Retro"
      ],
      "stats": [
        {
          "label": "Kare Hızı",
          "value": "60 FPS İstemci İçi"
        },
        {
          "label": "Palet",
          "value": "Standart / Braille / Matrix"
        },
        {
          "label": "Dışa Aktar",
          "value": "Metin Panosuna Kopyala"
        }
      ]
    },
    "en": {
      "title": "ASCII Webcam Raycaster",
      "subtitle": "60 FPS Monospace & Braille Rasterizer",
      "pageTitle": "ASCII Webcam & Video Raycaster // Yusuf Akçakaya",
      "h1": "ASCII CAM // RAYCASTER",
      "lead": "Real-time video luminance sampling and monochrome matrix rasterization in pure browser canvas.",
      "description": "Real-time webcam and video stream converter mapping BT.601 perceptual luminance to monospace ASCII and Braille glyph arrays.",
      "badge": "ASCII TOY",
      "tags": [
        "ASCII",
        "WebRTC",
        "Webcam",
        "Retro"
      ],
      "stats": [
        {
          "label": "Framerate",
          "value": "60 FPS In-Browser"
        },
        {
          "label": "Palettes",
          "value": "Standard / Braille / Matrix"
        },
        {
          "label": "Export",
          "value": "Copy Text to Clipboard"
        }
      ]
    }
  },
  {
    "slug": "fluid-dynamics",
    "breadcrumbCode": "FLUID-DYNAMICS.EULER",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "HİPER-VİSKOZ GİRDAP FIRTINASI",
        "en": "HYPER-VISCOUS VORTEX STORM"
      },
      "description": {
        "tr": "128x128 ultra ince Euler ızgarası, 4-köşe boya fıskiyesi ve girdap sınırlama fiziği.",
        "en": "128x128 ultra-dense Eulerian grid, 4-corner dye fountains, and vorticity confinement."
      },
      "features": {
        "tr": [
          {
            "title": "128x128 Izgara",
            "desc": "Standart ızgaranın 4 katı çözünürlük."
          },
          {
            "title": "4-Renk Boya Fıskiyesi",
            "desc": "Sürekli boya enjekte eden dinamik nozüller."
          },
          {
            "title": "Girdap Sınırlama",
            "desc": "Küçük ölçekli türbülansı koruyan fizik motoru."
          }
        ],
        "en": [
          {
            "title": "128x128 Resolution",
            "desc": "4x resolution of the standard grid."
          },
          {
            "title": "4-Dye Fountains",
            "desc": "Continuous multi-color pigment injectors."
          },
          {
            "title": "Vorticity Confinement",
            "desc": "Physics maintaining fine-scale swirl details."
          }
        ]
      }
    },
    "tr": {
      "title": "Euler Akışkanlar Dinamiği",
      "subtitle": "Jos Stam Navier-Stokes Hız & Boya Simülasyonu",
      "pageTitle": "Eulerian Akışkan Dinamiği // Yusuf Akçakaya",
      "h1": "EULERİAN AKIŞKAN DİNAMİĞİ",
      "lead": "Float32Array bellek tamponlarında Navier-Stokes momentum adveksiyonu ve difüzyon.",
      "description": "Jos Stam'ın kararlı akışkanlar algoritması ile gerçek zamanlı 2D sıkıştırılamaz Navier-Stokes momentum denklemlerini çözen neon boya girdap mikseri.",
      "badge": "AKIŞKAN OYUNCAĞI",
      "tags": [
        "Akışkanlar",
        "NavierStokes",
        "Fizik",
        "JosStam"
      ],
      "stats": [
        {
          "label": "Izgara",
          "value": "72x72 Euler"
        },
        {
          "label": "Çözücü",
          "value": "Yarı-Lagrangian Adveksiyon"
        },
        {
          "label": "Hafıza",
          "value": "Contiguous Float32Array"
        }
      ]
    },
    "en": {
      "title": "Eulerian Fluid Dynamics",
      "subtitle": "Jos Stam Navier-Stokes Velocity & Dye Solver",
      "pageTitle": "Eulerian Fluid Dynamics // Yusuf Akçakaya",
      "h1": "EULERIAN FLUID DYNAMICS",
      "lead": "Navier-Stokes momentum conservation and dye diffusion calculated in typed Float32Array buffers.",
      "description": "Real-time 2D incompressible Navier-Stokes fluid velocity grid simulation with semi-Lagrangian advection and neon dye mixing.",
      "badge": "FLUID TOY",
      "tags": [
        "Fluids",
        "NavierStokes",
        "Physics",
        "JosStam"
      ],
      "stats": [
        {
          "label": "Grid",
          "value": "72x72 Eulerian"
        },
        {
          "label": "Solver",
          "value": "Semi-Lagrangian Advection"
        },
        {
          "label": "Memory",
          "value": "Contiguous Float32Array"
        }
      ]
    }
  },
  {
    "slug": "physarum",
    "breadcrumbCode": "PHYSARUM.SLIME",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "moderate",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Physarum Cıvık Mantar Kolonisi",
      "subtitle": "Biyolojik Taşıma Ağı & Kemotaksi Simülasyonu",
      "pageTitle": "Physarum Slime Mold // Yusuf Akçakaya",
      "h1": "PHYSARUM SLİME MOLD",
      "lead": "Jeff Jones'un çoklu ajan kemotaksi modeliyle oluşan organik taşıma ağları.",
      "description": "Tokyo tren ağını optimize eden tek hücreli Physarum polycephalum organizmasından esinlenen, 30.000 sensörlü ajanın besin arayışını modelleyen biyolojik simülasyon.",
      "badge": "BİYOLOJİ OYUNCAĞI",
      "tags": [
        "Biyoloji",
        "Physarum",
        "Sürü",
        "YapayYaşam"
      ],
      "stats": [
        {
          "label": "Koloni",
          "value": "30.000 Ajan"
        },
        {
          "label": "Harita",
          "value": "Kimyasal İzi Difüzyonu"
        },
        {
          "label": "Optimizasyon",
          "value": "Steiner Ağ Modeli"
        }
      ]
    },
    "en": {
      "title": "Physarum Slime Mold Colony",
      "subtitle": "Chemotaxis & Transport Network Emergence",
      "pageTitle": "Physarum Slime Mold // Yusuf Akçakaya",
      "h1": "PHYSARUM SLIME MOLD",
      "lead": "Jeff Jones' multi-agent chemotaxis model producing self-optimizing organic transport networks.",
      "description": "Biological transport network emergence simulation modeling 30,000 chemo-attractant foraging agents inspired by Physarum polycephalum.",
      "badge": "BIO TOY",
      "tags": [
        "Physarum",
        "SlimeMold",
        "Swarm",
        "Emergence"
      ],
      "stats": [
        {
          "label": "Colony",
          "value": "30,000 Agents"
        },
        {
          "label": "Trail Map",
          "value": "Chemo Diffuse / Decay"
        },
        {
          "label": "Optimization",
          "value": "Steiner Tree Routing"
        }
      ]
    }
  },
  {
    "slug": "sandpile",
    "breadcrumbCode": "SANDPILE.ABELIAN",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Abelian Kum Yığını Çığı",
      "subtitle": "Öz-Örgütlü Kritiklik & Fraktal Çemberler",
      "pageTitle": "Abelian Kum Yığını // Yusuf Akçakaya",
      "h1": "ABELIAN KUM YIĞINI",
      "lead": "Bak-Tang-Wiesenfeld öz-örgütlü kritiklik ve güç yasası fraktal çığ dağılımı.",
      "description": "Bak-Tang-Wiesenfeld Abelian kum yığını modelini simüle eden, 1/f güç yasası çığ dağılımları ve kendiliğinden oluşan Apollonian fraktal çemberleri üreten fizik labı.",
      "badge": "FRAKTAL OYUNCAĞI",
      "tags": [
        "KumYığını",
        "Fraktal",
        "Kritiklik",
        "Matematik"
      ],
      "stats": [
        {
          "label": "Lattice",
          "value": "140x140 Izgara"
        },
        {
          "label": "Çığ Kapasitesi",
          "value": "100.000+ Tane"
        },
        {
          "label": "Model",
          "value": "Bak-Tang-Wiesenfeld (SOC)"
        }
      ]
    },
    "en": {
      "title": "Abelian Sandpile Avalanche",
      "subtitle": "Self-Organized Criticality & Fractal Gaskets",
      "pageTitle": "Abelian Sandpile Model // Yusuf Akçakaya",
      "h1": "ABELIAN SANDPILE MODEL",
      "lead": "Bak-Tang-Wiesenfeld self-organized criticality exhibiting power-law fractal avalanche distributions.",
      "description": "Bak-Tang-Wiesenfeld Abelian sandpile model showing self-organized criticality (SOC) and spontaneous Apollonian fractal formation.",
      "badge": "FRACTAL TOY",
      "tags": [
        "Sandpile",
        "Fractal",
        "Criticality",
        "Math"
      ],
      "stats": [
        {
          "label": "Lattice",
          "value": "140x140 Grid"
        },
        {
          "label": "Avalanche Cap",
          "value": "100k+ Grains"
        },
        {
          "label": "Model",
          "value": "Bak-Tang-Wiesenfeld (SOC)"
        }
      ]
    }
  },
  {
    "slug": "langtons-ant",
    "breadcrumbCode": "LANGTONS-ANT.TURING",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "moderate",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Langton Karıncası Çoklu Evreni",
      "subtitle": "2D Evrensel Turing Makinesi & Özel Kural Derleyicisi",
      "pageTitle": "Langton Karıncası Otomatası // Yusuf Akçakaya",
      "h1": "LANGTON KARINCASI OTOMATASI",
      "lead": "Deterministik 2D Turing makinesi ve 104 adımlı periyodik otoyol evrimi.",
      "description": "Keyfi kural dizilerini (RL, LLRR, LRRRRRLLR) destekleyen, 10.000 adım kaos ardından kendiliğinden otoyol inşa eden 2D evrensel Turing otomatı.",
      "badge": "TURİNG OYUNCAĞI",
      "tags": [
        "Turing",
        "Otomat",
        "Langton",
        "Matematik"
      ],
      "stats": [
        {
          "label": "Hesaplama",
          "value": "Turing Bütünlüğü"
        },
        {
          "label": "Kurallar",
          "value": "Özel Kural Derleyici"
        },
        {
          "label": "Hız",
          "value": "500 Adım / Kare"
        }
      ]
    },
    "en": {
      "title": "Langton's Ant Multiverse",
      "subtitle": "2D Universal Turing Machine & Rule Compiler",
      "pageTitle": "Langton's Ant Automaton // Yusuf Akçakaya",
      "h1": "LANGTON'S ANT AUTOMATON",
      "lead": "Deterministic 2D Turing machine building an emergent recurring 104-step highway pattern.",
      "description": "2D universal Turing machine automaton simulation supporting generalized multi-state rule strings (RL, LLRR, LRRRRRLLR) and highway builders.",
      "badge": "TURING TOY",
      "tags": [
        "Turing",
        "Automata",
        "Langton",
        "Math"
      ],
      "stats": [
        {
          "label": "Computation",
          "value": "Turing Complete"
        },
        {
          "label": "Rules",
          "value": "Custom String Parser"
        },
        {
          "label": "Speed",
          "value": "500 Steps / Frame"
        }
      ]
    }
  },
  {
    "slug": "smoothlife",
    "breadcrumbCode": "SMOOTHLIFE.CONTINUOUS",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "SmoothLife Sürekli Otomat",
      "subtitle": "Stephan Rafler Sürekli Uzay & Zaman Amip Simülasyonu",
      "pageTitle": "SmoothLife Sürekli Otomata // Yusuf Akçakaya",
      "h1": "SMOOTHLIFE SÜREKLİ OTOMATA",
      "lead": "Rafler'ın sürekli uzay ve zaman genelleştirmesiyle amip benzeri organik yaşam formları.",
      "description": "Conway's Life'ı sürekli uzay ve zamana taşıyan, eşmerkezli dairesel integrallerle canlı amip zarlarını ve kendi kendini onaran yüzücüleri simüle eden hücresel otomat.",
      "badge": "AMİP OYUNCAĞI",
      "tags": [
        "SmoothLife",
        "Amip",
        "SürekliOtomat",
        "Matematik"
      ],
      "stats": [
        {
          "label": "Uzay",
          "value": "Sürekli 2D Alan"
        },
        {
          "label": "İntegral",
          "value": "Eşmerkezli Halkalar"
        },
        {
          "label": "Dinamik",
          "value": "Kendi Kendini Onaran"
        }
      ]
    },
    "en": {
      "title": "SmoothLife Continuous Automata",
      "subtitle": "Stephan Rafler Continuous Space & Time Amoeba",
      "pageTitle": "SmoothLife Continuous CA // Yusuf Akçakaya",
      "h1": "SMOOTHLIFE CONTINUOUS CA",
      "lead": "Rafler's continuous space-time generalization of Conway's Life yielding organic amoeba structures.",
      "description": "Stephan Rafler's continuous 2D cellular automata modeling organic amoeba-like membranes and self-organizing gliders via concentric integrals.",
      "badge": "AMOEBA TOY",
      "tags": [
        "SmoothLife",
        "Amoeba",
        "Continuous",
        "Math"
      ],
      "stats": [
        {
          "label": "Domain",
          "value": "Continuous 2D Field"
        },
        {
          "label": "Integrals",
          "value": "Concentric Rings"
        },
        {
          "label": "Dynamics",
          "value": "Self-Healing Membranes"
        }
      ]
    }
  },
  {
    "slug": "softbody-jelly",
    "breadcrumbCode": "SOFTBODY.JELLY",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Esnek Jöle & Yay Fiziği",
      "subtitle": "Verlet Entegrasyonu & Hooke Elastik Ağı",
      "pageTitle": "Yumuşak Doku Jöle Fiziği // Yusuf Akçakaya",
      "h1": "YUMUŞAK DOKU // JÖLE FİZİĞİ",
      "lead": "Verlet entegrasyonu, iç basınç ve Hooke yasası ile esnek kütle deformasyonu.",
      "description": "Parçacık yay ağları ve sınır çarpışmaları içeren, fare ile tutulup fırlatılabilen FUSUY harfleri ve geometrik jöle kütleleri sunan 2D elastik fizik motoru.",
      "badge": "JÖLE OYUNCAĞI",
      "tags": [
        "Verlet",
        "ElastikFizik",
        "Jöle",
        "Yaylar"
      ],
      "stats": [
        {
          "label": "Entegratör",
          "value": "Pozisyon Tabanlı Verlet"
        },
        {
          "label": "Kısıtlar",
          "value": "Hooke Yay Ağı"
        },
        {
          "label": "Etkileşim",
          "value": "Sürükle & Fırlat"
        }
      ]
    },
    "en": {
      "title": "Soft-Body Jelly Mesh Physics",
      "subtitle": "Verlet Integration & Hooke's Elastic Lattice",
      "pageTitle": "Softbody Jelly Physics // Yusuf Akçakaya",
      "h1": "SOFTBODY JELLY PHYSICS",
      "lead": "Verlet numerical integration, volume preservation pressure, and Hooke's spring mass dynamics.",
      "description": "Interactive 2D deformable soft-body elastic mesh physics simulation with Verlet numerical integration and grabbable flingable FUSUY letters.",
      "badge": "JELLY TOY",
      "tags": [
        "Verlet",
        "Softbody",
        "Jelly",
        "Springs"
      ],
      "stats": [
        {
          "label": "Integrator",
          "value": "Position-Based Verlet"
        },
        {
          "label": "Constraints",
          "value": "Hooke's Spring Lattice"
        },
        {
          "label": "Interaction",
          "value": "Grab & Fling Mesh"
        }
      ]
    }
  },
  {
    "slug": "theremin",
    "breadcrumbCode": "THEREMIN.OPTICAL",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#a855f7",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "4 REJİMLİ HETERODİN & FORMANT SENTEZ LABI",
        "en": "4-REGIME HETERODYNE & FORMANT SYNTH LAB"
      },
      "description": {
        "tr": "Clara Rockmore tüplü heterodin, koro ünlü formantı, siber FM kurşun ve alt-oktav drone sentez rejimleri.",
        "en": "Clara Rockmore tube heterodyne, choir vowel formant, cyber FM lead, and sub-octave drone synthesis regimes."
      },
      "features": {
        "tr": [
          {
            "title": "Tüplü Heterodin & Çarpım Tonu",
            "desc": "Çift osilatörlü faz vurumu ve sıcak harmonik doygunluk."
          },
          {
            "title": "Koro Ünlü Formantı",
            "desc": "Y ekseni boyunca A-E-I-O-U çift bant geçiren formant taraması."
          },
          {
            "title": "Siber FM & Alt-Oktav",
            "desc": "Gerçek zamanlı FM modülasyon indeksi ve harmonik vibrato LFO."
          }
        ],
        "en": [
          {
            "title": "Tube Heterodyne & Beat Tone",
            "desc": "Dual-oscillator phase beat with warm harmonic saturation."
          },
          {
            "title": "Choir Vowel Formant",
            "desc": "Dual-bandpass A-E-I-O-U formant morphing along the vertical axis."
          },
          {
            "title": "Cyber FM & Sub-Octave",
            "desc": "Real-time FM modulation index and expressible vibrato LFO."
          }
        ]
      }
    },
    "tr": {
      "title": "Optik Delay Teremin",
      "subtitle": "Sürekli Mikrotonal Frekans & Bant Yankısı",
      "pageTitle": "Optik WebAudio Theremin // Yusuf Akçakaya",
      "h1": "OPTİK WEBAUDIO THEREMİN",
      "lead": "Leon Theremin'in 1920 enstrümanının WebAudio API ile modern optik yorumu.",
      "description": "İmleç hareketlerini üstel frekanslara ve rezonans filtrelerine eşleyen, teyp yankı döngüsü ve neon dalga halkaları sunan gestural elektronik enstrüman.",
      "badge": "TEREMİN OYUNCAĞI",
      "tags": [
        "Teremin",
        "WebAudio",
        "Mikrotonal",
        "Delay"
      ],
      "stats": [
        {
          "label": "Ölçekler",
          "value": "Kromatik / Hirajoshi / Pentatonik"
        },
        {
          "label": "Filtre",
          "value": "Rezonant Alçak Geçiren"
        },
        {
          "label": "Gecikme",
          "value": "Geri Beslemeli Bant Yankısı"
        }
      ]
    },
    "en": {
      "title": "Optical Delay Theremin",
      "subtitle": "Continuous Microtonal Pitch & Tape Echo",
      "pageTitle": "Optical WebAudio Theremin // Yusuf Akçakaya",
      "h1": "OPTICAL WEBAUDIO THEREMIN",
      "lead": "Modern optical reinterpretation of Leon Theremin's 1920 instrument powered by Web Audio API.",
      "description": "Continuous pitch and filter frequency synthesizer with pointer velocity feedback delay and haunting microtonal scales.",
      "badge": "THEREMIN TOY",
      "tags": [
        "Theremin",
        "WebAudio",
        "Microtonal",
        "Delay"
      ],
      "stats": [
        {
          "label": "Scales",
          "value": "Chromatic / Hirajoshi / Pentatonic"
        },
        {
          "label": "Filter",
          "value": "Resonant Low-Pass"
        },
        {
          "label": "Echo",
          "value": "Feedback Tape Delay"
        }
      ]
    }
  },
  {
    "slug": "granular-shredder",
    "breadcrumbCode": "GRANULAR.SHREDDER",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "medium",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Granüler Örnek Parçalayıcı",
      "subtitle": "Mikro Ses Bulutları & Zaman Genişletme",
      "pageTitle": "Granüler Ses Parçalayıcı // Yusuf Akçakaya",
      "h1": "GRANÜLER SES PARÇALAYICI",
      "lead": "Ses tamponlarını milisaniyelik mikro taneciklere bölerek bulut sentezi yapan DSP motoru.",
      "description": "Ses dalgalarını 15ms-250ms mikro taneciklere ayıran, Hanning pencereli zarflar ve stereo yayılma ile eterik ortam bulutları üreten granüler sentezleyici.",
      "badge": "GRANÜLER OYUNCAK",
      "tags": [
        "Granüler",
        "WebAudio",
        "DSP",
        "Sentezleyici"
      ],
      "stats": [
        {
          "label": "Tanecik Yoğunluğu",
          "value": "80 Tanecik / Saniye"
        },
        {
          "label": "Zarf",
          "value": "Hanning Raised-Cosine"
        },
        {
          "label": "Modülasyon",
          "value": "Stokastik Pitch / Pan"
        }
      ]
    },
    "en": {
      "title": "Granular Audio Sample Shredder",
      "subtitle": "Micro-Grain Clouds & Time Stretching",
      "pageTitle": "Granular Audio Shredder // Yusuf Akçakaya",
      "h1": "GRANULAR AUDIO SHREDDER",
      "lead": "Microsound cloud synthesis slicing audio buffers into millisecond grains with pitch dispersion.",
      "description": "Granular sound synthesis sandbox slicing audio buffers into 15ms-250ms micro-grains with Hanning window envelopes and pitch spray.",
      "badge": "GRANULAR TOY",
      "tags": [
        "Granular",
        "WebAudio",
        "DSP",
        "Synthesizer"
      ],
      "stats": [
        {
          "label": "Grain Density",
          "value": "80 Grains / Sec"
        },
        {
          "label": "Window",
          "value": "Hanning Raised-Cosine"
        },
        {
          "label": "Modulation",
          "value": "Stochastic Pitch/Pan"
        }
      ]
    }
  },
  {
    "slug": "sdf-raymarcher",
    "breadcrumbCode": "SDF-RAYMARCHER.WEBGL",
    "category": "esoteric",
    "backend": "webgl2",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "moderate",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "3D SDF Shader Raymarcher",
      "subtitle": "İşaretsel Mesafe Fonksiyonları & WebGL Işın Yürütme",
      "pageTitle": "3D SDF Raymarcher // Yusuf Akçakaya",
      "h1": "3D SDF RAYMARCHER (WEBGL)",
      "lead": "İmzalı mesafe alanları (SDF) ve ışın yürütme (Sphere Tracing) ile gerçek zamanlı 3D fraktallar.",
      "description": "Sıfır 3D model ve poligon ile çalışan; tamamen matematiksel mesafe fonksiyonları (SDF) üzerinden küre yürütme ile hesaplanan 3D prosedürel WebGL shader labı.",
      "badge": "3D-SDF OYUNCAĞI",
      "tags": [
        "Raymarching",
        "SDF",
        "WebGL",
        "GLSL",
        "3D"
      ],
      "stats": [
        {
          "label": "Render",
          "value": "Prosedürel WebGL GLSL"
        },
        {
          "label": "Primitifler",
          "value": "Torus Düğümü / Mandlebulb"
        },
        {
          "label": "Aydınlatma",
          "value": "Fonksiyon Gradyan Normalleri"
        }
      ]
    },
    "en": {
      "title": "3D SDF Shader Raymarcher",
      "subtitle": "Signed Distance Functions & Sphere Tracing in WebGL",
      "pageTitle": "3D SDF Raymarcher // Yusuf Akçakaya",
      "h1": "3D SDF RAYMARCHER (WEBGL)",
      "lead": "Signed distance fields and sphere tracing rendering real-time mathematical 3D geometry.",
      "description": "Mathematical 3D procedural shader playground evaluating Signed Distance Functions (SDF) in WebGL with zero 3D models or polygons.",
      "badge": "3D-SDF TOY",
      "tags": [
        "Raymarching",
        "SDF",
        "WebGL",
        "GLSL",
        "3D"
      ],
      "stats": [
        {
          "label": "Rendering",
          "value": "Procedural WebGL GLSL"
        },
        {
          "label": "Primitives",
          "value": "Torus Knot / Mandelbulb"
        },
        {
          "label": "Lighting",
          "value": "Gradient Surface Normals"
        }
      ]
    }
  },
  {
    "slug": "gravity-nbody",
    "breadcrumbCode": "NBODY.GRAVITY",
    "category": "physics",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "rapid",
      "cognitiveLoad": "medium",
      "calmSafe": false
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Relativistik N-Cisim Yerçekimi",
      "subtitle": "Yörünge Mekaniği & 3-Cisim Koreografisi",
      "pageTitle": "Rölativistik N-Cisim Çekimi // Yusuf Akçakaya",
      "h1": "RÖLATİVİSTİK N-CİSİM ÇEKİMİ",
      "lead": "Newton çekimi, genel görelilik düzeltmeleri ve kararlı 3-cisim koreografileri.",
      "description": "Çiftler arası yerçekimi vektörlerini ve Plummer yumuşatmasını hesaplayan, kararlı sekiz şekli 3-cisim koreografisi ve kara delik yığılması sunan orbital simülatör.",
      "badge": "YERÇEKİMİ OYUNCAĞI",
      "tags": [
        "Yerçekimi",
        "Orbital",
        "NBody",
        "KaraDelik"
      ],
      "stats": [
        {
          "label": "Etkileşim",
          "value": "İkili N(N-1)/2 Vektörleri"
        },
        {
          "label": "Koreografi",
          "value": "Kararlı 3-Cisim Sekiz Şekli"
        },
        {
          "label": "Tekillik",
          "value": "Kara Delik Yutumu"
        }
      ]
    },
    "en": {
      "title": "Relativistic N-Body Gravity",
      "subtitle": "Orbital Mechanics & Figure-8 Choreography",
      "pageTitle": "Relativistic N-Body Gravity // Yusuf Akçakaya",
      "h1": "RELATIVISTIC N-BODY GRAVITY",
      "lead": "Newtonian gravity, relativistic softening, and stable figure-8 celestial choreographies.",
      "description": "Gravitational orbital mechanics and chaotic N-body simulation featuring black hole accretion and stable 3-body choreography.",
      "badge": "GRAVITY TOY",
      "tags": [
        "Gravity",
        "Orbital",
        "NBody",
        "BlackHole"
      ],
      "stats": [
        {
          "label": "Forces",
          "value": "Pairwise N(N-1)/2 Vectors"
        },
        {
          "label": "Choreography",
          "value": "Figure-8 Stable Orbit"
        },
        {
          "label": "Singularity",
          "value": "Black Hole Ingestion"
        }
      ]
    }
  },
  {
    "slug": "modem-telecom",
    "breadcrumbCode": "MODEM.TELECOM",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "synth",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "V.90 56k Modem & QAM",
      "subtitle": "Akustik El Sıkışma & Takımyıldızı",
      "pageTitle": "Akustik FSK / V.34 Modem // Yusuf Akçakaya",
      "h1": "AKUSTİK FSK // V.34 MODEM",
      "lead": "Bell 202 frekans kaydırmalı anahtarlama (FSK) ve gerçek zamanlı spektrum sonifikasyonu.",
      "description": "Tarihi ITU-T V.90 56k çevirmeli ağ sesli el sıkışma sentezleyicisi, Bell 202 FSK taşıyıcı metin iletimi ve QAM faz dağılım görselleştiricisi.",
      "badge": "MODEM OYUNCAĞI",
      "tags": [
        "Telekom",
        "FSK",
        "QAM",
        "WebAudio"
      ],
      "stats": [
        {
          "label": "El Sıkışma",
          "value": "V.8 / V.34 DSP Sentezi"
        },
        {
          "label": "Modülasyon",
          "value": "16/64-QAM Takımyıldızı"
        },
        {
          "label": "Taşıyıcı",
          "value": "Bell 202 FSK (1200/2200Hz)"
        }
      ]
    },
    "en": {
      "title": "V.90 56k Modem & QAM",
      "subtitle": "Acoustic Handshake & Constellation",
      "pageTitle": "Acoustic FSK / V.34 Modem // Yusuf Akçakaya",
      "h1": "ACOUSTIC FSK // V.34 MODEM",
      "lead": "Frequency-shift keying (FSK) modulation and acoustic telecommunication handshakes in Web Audio.",
      "description": "Historical ITU-T V.90 56k dial-up audio handshake synthesizer, Bell 202 FSK carrier text transmitter, and QAM phase scatter visualizer.",
      "badge": "MODEM TOY",
      "tags": [
        "Telecom",
        "FSK",
        "QAM",
        "WebAudio"
      ],
      "stats": [
        {
          "label": "Handshake",
          "value": "V.8 / V.34 DSP SFS"
        },
        {
          "label": "Constellation",
          "value": "16/64-QAM Phase Scope"
        },
        {
          "label": "Carrier",
          "value": "Bell 202 FSK (1200/2200Hz)"
        }
      ]
    }
  },
  {
    "slug": "barnsley-fern",
    "breadcrumbCode": "BARNSLEY.FERN",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Barnsley Eğrelti Otu & IFS Fraktalları",
      "subtitle": "Kaos Oyunu & Afin Dönüşüm Matrisleri",
      "pageTitle": "Barnsley Eğrelti Otu Fraktalı // Yusuf Akçakaya",
      "h1": "BARNSLEY EĞRELTİ OTU",
      "lead": "Michael Barnsley'nin afin dönüşüm matrisleri ve stokastik kaos oyunu dinamikleri.",
      "description": "Michael Barnsley'in 4 matrisli İterasyonlu Fonksiyon Sistemi (IFS) kaos oyunu simülatörü; saniyede 300.000 nokta ile biyolojik fraktal bitki geometrisi üretir.",
      "badge": "FRAKTAL OYUNCAĞI",
      "tags": [
        "Fraktal",
        "Kaos",
        "Matematik",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Verim",
          "value": "300k Nokta / Saniye"
        },
        {
          "label": "Türler",
          "value": "4 Fraktal Tür"
        },
        {
          "label": "Model",
          "value": "Afin IFS Olasılıkları"
        }
      ]
    },
    "en": {
      "title": "Barnsley Fern & IFS Fractals",
      "subtitle": "Chaos Game & Affine Transformations",
      "pageTitle": "Barnsley Fractal Fern // Yusuf Akçakaya",
      "h1": "BARNSLEY FRACTAL FERN",
      "lead": "Michael Barnsley's affine transformation matrices and stochastic chaos game attractor dynamics.",
      "description": "Michael Barnsley's 4-matrix Iterated Function System chaos game simulator rendering biological self-similar fractal flora in real-time.",
      "badge": "FRACTAL TOY",
      "tags": [
        "Fractals",
        "Chaos",
        "Math",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Throughput",
          "value": "300k pts/sec"
        },
        {
          "label": "Flora",
          "value": "4 Species"
        },
        {
          "label": "Model",
          "value": "Affine IFS"
        }
      ]
    }
  },
  {
    "slug": "chladni-plates",
    "breadcrumbCode": "CHLADNI.PLATES",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "ambient",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Akustik Chladni Plakaları",
      "subtitle": "2D Harmonik Durgun Dalga Düğüm Çizgileri",
      "pageTitle": "Chladni Akustik Rezonans Plakaları // Yusuf Akçakaya",
      "h1": "CHLADNİ REZONANS PLAKALARI",
      "lead": "Ernst Chladni'nin 1787 plakalarının 2D duran dalga denklemleri ve kum düğüm çizgileri.",
      "description": "Ernst Chladni'nin 1787 tarihli titreşen metal levhalar üzerindeki akustik rezonans dalga simülasyonu ve senkronize WebAudio osilatör tonları.",
      "badge": "SİMATİK OYUNCAĞI",
      "tags": [
        "Akustik",
        "Simatik",
        "Fizik",
        "WebAudio"
      ],
      "stats": [
        {
          "label": "Kum Taneleri",
          "value": "10.000 Birim"
        },
        {
          "label": "Harmonikler",
          "value": "N/M Özmodları"
        },
        {
          "label": "Ses",
          "value": "Senkronize Sinüs"
        }
      ]
    },
    "en": {
      "title": "Acoustic Chladni Plates",
      "subtitle": "2D Harmonic Nodal Line Cymatics",
      "pageTitle": "Chladni Resonant Plates // Yusuf Akçakaya",
      "h1": "CHLADNI RESONANT PLATES",
      "lead": "Ernst Chladni's 1787 acoustic standing wave equations driving sand particles to nodal lines.",
      "description": "Ernst Chladni's 1787 acoustic standing wave resonance simulation on vibrating metal plates with synchronized WebAudio oscillator tones.",
      "badge": "CYMATIC TOY",
      "tags": [
        "Acoustics",
        "Cymatics",
        "Physics",
        "WebAudio"
      ],
      "stats": [
        {
          "label": "Sand Grains",
          "value": "10,000 Units"
        },
        {
          "label": "Harmonics",
          "value": "N/M Eigenmodes"
        },
        {
          "label": "Audio",
          "value": "Sine Sync"
        }
      ]
    }
  },
  {
    "slug": "reaction-diffusion",
    "breadcrumbCode": "REACTION-DIFFUSION.TURING",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "ÇOK BOYUTLU TURING RENK MORFOGENEZİ",
        "en": "MULTISCALE TURING COLOR MORPHOGENESIS"
      },
      "description": {
        "tr": "8 egzotik kimyasal desen fazı, canlı spektrum gradyan eşleyici ve oto-mutasyon.",
        "en": "8 exotic chemical phase regimes, live spectrum gradient mapper, and auto-mutation."
      },
      "features": {
        "tr": [
          {
            "title": "8 Egzotik Faz",
            "desc": "Spiraller, mitoz, dalgalar ve kristal labirentler."
          },
          {
            "title": "Canlı Spektrum",
            "desc": "Gerçek zamanlı renk paleti gradyan eşlemesi."
          },
          {
            "title": "Oto-Kimyasal Mutasyon",
            "desc": "Zamanla evrilen F ve K parametreleri."
          }
        ],
        "en": [
          {
            "title": "8 Exotic Phases",
            "desc": "Spirals, solitons, mitosis, and crystal mazes."
          },
          {
            "title": "Live Spectrum",
            "desc": "Real-time palette gradient heat mapping."
          },
          {
            "title": "Auto-Mutation",
            "desc": "Evolving continuous F and K morph parameters."
          }
        ]
      }
    },
    "tr": {
      "title": "Reaksiyon-Difüzyon Turing Desenleri",
      "subtitle": "Gray-Scott Kimyasal Morfogenez",
      "pageTitle": "Gray-Scott Kimyasal Morfogenez // Yusuf Akçakaya",
      "h1": "GRAY-SCOTT KİMYASAL TEPKİME",
      "lead": "Alan Turing'in 1952 morfogenez modeli ve doğrusal olmayan kimyasal reaksiyon-difüzyon.",
      "description": "Alan Turing'in 1952 kimyasal morfogenez formülü üzerinden hayvan postlarındaki leopar benekleri, zebra çizgileri ve hücre bölünmesini simüle eden kimya labı.",
      "badge": "TURİNG OYUNCAĞI",
      "tags": [
        "Turing",
        "Morfogenez",
        "Biyoloji",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Izgara",
          "value": "160x120"
        },
        {
          "label": "Kinetik",
          "value": "Nonlinear u·v² Reaksiyon"
        },
        {
          "label": "Desenler",
          "value": "Benek / Çizgi / Mitoz"
        }
      ]
    },
    "en": {
      "title": "Reaction-Diffusion Turing Patterns",
      "subtitle": "Gray-Scott Chemical Morphogenesis",
      "pageTitle": "Gray-Scott Morphogenesis // Yusuf Akçakaya",
      "h1": "GRAY-SCOTT MORPHOGENESIS",
      "lead": "Alan Turing's 1952 morphogenesis equations driving chemical reaction-diffusion spot and stripe patterns.",
      "description": "Alan Turing's 1952 mathematical formulation for biological pattern formation simulating animal coat spots, zebra stripes, and mitosis.",
      "badge": "TURING TOY",
      "tags": [
        "Turing",
        "Morphogenesis",
        "Biology",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Grid Size",
          "value": "160x120"
        },
        {
          "label": "Kinetics",
          "value": "Nonlinear u·v²"
        },
        {
          "label": "Patterns",
          "value": "Spots/Stripes/Mitosis"
        }
      ]
    }
  },
  {
    "slug": "delaunay-voronoi",
    "breadcrumbCode": "DELAUNAY.VORONOI",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "none",
      "motion": "gentle",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Delaunay & Voronoi Mozaikleme",
      "subtitle": "İnteraktif İkili Geometrik Ağ",
      "pageTitle": "Delaunay ve Voronoi İkili Ağı // Yusuf Akçakaya",
      "h1": "DELAUNAY // VORONOİ AĞI",
      "lead": "Boş çevre çember kriteriyle hesaplanan Bowyer-Watson Delaunay ve dual Voronoi poligonları.",
      "description": "Boş çevreleyen çember kriterini kullanan Bowyer-Watson Delaunay üçgenlemesi ve ikili Dirichlet Voronoi hücre bölünmelerini 60 FPS'te hesaplayan geometri labı.",
      "badge": "GEOMETRİ OYUNCAĞI",
      "tags": [
        "Geometri",
        "Voronoi",
        "Delaunay",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Algoritma",
          "value": "Bowyer-Watson"
        },
        {
          "label": "İkili Katman",
          "value": "Delaunay & Voronoi"
        },
        {
          "label": "Düzeltme",
          "value": "Lloyd Merkezleme"
        }
      ]
    },
    "en": {
      "title": "Delaunay & Voronoi Tessellation",
      "subtitle": "Interactive Dual Geometric Mesh",
      "pageTitle": "Delaunay & Voronoi Dual Mesh // Yusuf Akçakaya",
      "h1": "DELAUNAY // VORONOI MESH",
      "lead": "Empty circumcircle criterion computing Bowyer-Watson Delaunay triangulation and dual Voronoi cells.",
      "description": "Computational geometry sandbox computing Bowyer-Watson Delaunay triangulations and dual Dirichlet Voronoi cell partitions at 60 FPS.",
      "badge": "GEOMETRY TOY",
      "tags": [
        "Geometry",
        "Voronoi",
        "Delaunay",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "Algorithm",
          "value": "Bowyer-Watson"
        },
        {
          "label": "Dual Layer",
          "value": "Delaunay/Voronoi"
        },
        {
          "label": "Relaxation",
          "value": "Lloyd Centroids"
        }
      ]
    }
  },
  {
    "slug": "audio-visualizer-3d",
    "breadcrumbCode": "AUDIO-VISUALIZER.3D",
    "category": "audio",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "ambient",
      "motion": "moderate",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "3D Ses Şelalesi & Lissajous Skopu",
      "subtitle": "3D FFT Spektrum Arazisi & Faz Analizörü",
      "pageTitle": "3D FFT Spektrum Görselleştirici // Yusuf Akçakaya",
      "h1": "3D FFT SPEKTRUM GÖRSELLEŞTİRİCİ",
      "lead": "Web Audio AnalyserNode ve 3D izometrik perspektif ile frekans spektrumu şelalesi.",
      "description": "Hızlı Fourier Dönüşümü (FFT) ile ses sinyalini frekans spektrumuna ayıran, 3D perspektifte akan şelale arazisi ve stereo Lissajous faz skopu.",
      "badge": "3D-SES OYUNCAĞI",
      "tags": [
        "Ses3D",
        "FFT",
        "Lissajous",
        "DSP"
      ],
      "stats": [
        {
          "label": "FFT Çözünürlüğü",
          "value": "128 Bant"
        },
        {
          "label": "Arazi",
          "value": "3D Akan Şelale"
        },
        {
          "label": "Skop",
          "value": "Lissajous X/Y Fazı"
        }
      ]
    },
    "en": {
      "title": "3D Audio Waterfall & Lissajous Scope",
      "subtitle": "3D FFT Spectrum Terrain & Phase",
      "pageTitle": "3D FFT Audio Spectrum // Yusuf Akçakaya",
      "h1": "3D FFT SPECTRUM VISUALIZER",
      "lead": "Real-time Web Audio AnalyserNode frequency waterfall rendered across an isometric 3D grid.",
      "description": "Real-time 3D Fast Fourier Transform (FFT) waterfall spectrum terrain visualizer and stereo Lissajous phase oscilloscope with synth generators.",
      "badge": "3D-AUDIO TOY",
      "tags": [
        "Audio3D",
        "FFT",
        "Lissajous",
        "DSP"
      ],
      "stats": [
        {
          "label": "FFT Resolution",
          "value": "128 Bins"
        },
        {
          "label": "Terrain",
          "value": "3D Waterfall"
        },
        {
          "label": "Scope",
          "value": "Lissajous X/Y"
        }
      ]
    }
  },
  {
    "slug": "strange-attractors-3d",
    "breadcrumbCode": "STRANGE-ATTRACTORS.3D",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "ambient",
      "motion": "rapid",
      "cognitiveLoad": "medium",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Garip Çekiciler 3D Faz Manifoldları",
      "subtitle": "Kaotik Diferansiyel Faz Uzayları",
      "pageTitle": "3D Strange Attractors // Yusuf Akçakaya",
      "h1": "3D STRANGE ATTRACTORS",
      "lead": "Kaotik diferansiyel denklem sistemleri, fraktal boyutlar ve faz uzayı sonifikasyonu.",
      "description": "Aizawa, Lorenz, Thomas ve Rössler manifoldları içeren, parçacık hızlarını WebAudio frekanslarına eşleyen 3D kaotik faz uzayı görselleştiricisi.",
      "badge": "KAOS OYUNCAĞI",
      "tags": [
        "Kaos",
        "Çekiciler",
        "3D",
        "WebAudio",
        "Matematik"
      ],
      "stats": [
        {
          "label": "Manifoldlar",
          "value": "Aizawa / Lorenz / Thomas"
        },
        {
          "label": "Entegratör",
          "value": "2. Derece Runge-Kutta"
        },
        {
          "label": "Ses",
          "value": "Faz Hızı Sentezi"
        }
      ]
    },
    "en": {
      "title": "Strange Attractors 3D Manifolds",
      "subtitle": "Chaotic Differential Phase Spaces",
      "pageTitle": "3D Strange Attractors // Yusuf Akçakaya",
      "h1": "STRANGE ATTRACTORS 3D",
      "lead": "Chaotic differential equations, fractal dimensions, and orbital phase-space sonification.",
      "description": "Interactive continuous non-linear differential flow visualizer with Aizawa, Lorenz, Thomas, and Rössler manifolds and Lyapunov audio sonification.",
      "badge": "CHAOS TOY",
      "tags": [
        "Chaos",
        "Attractors",
        "3D",
        "WebAudio",
        "Math"
      ],
      "stats": [
        {
          "label": "Manifolds",
          "value": "Aizawa/Lorenz/Thomas"
        },
        {
          "label": "Integration",
          "value": "Runge-Kutta 2"
        },
        {
          "label": "Audio",
          "value": "Velocity Synth"
        }
      ]
    }
  },
  {
    "slug": "befunge-vm",
    "breadcrumbCode": "BEFUNGE-93.VM",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Befunge-93 2D Mekânsal VM",
      "subtitle": "Kendi Kodunu Değiştiren Izgara Bilgisayar",
      "pageTitle": "Befunge-93 2D Sanal Makine // Yusuf Akçakaya",
      "h1": "BEFUNGE-93 2D SANAL MAKİNE",
      "lead": "Chris Pressey'nin 1993 2D torus ızgara komut göstericisi ve yığın mimarisi.",
      "description": "80x25 toroidal ızgara üzerinde 4 yöne hareket eden komut imleci, yığıt metrikleri ve çalışma anında kendi kodunu değiştiren 'p'/'g' bellekli ezoterik sanal makine.",
      "badge": "EZOTERİK OYUNCAK",
      "tags": [
        "Ezoterik",
        "SanalMakine",
        "Befunge",
        "Hesaplama"
      ],
      "stats": [
        {
          "label": "Izgara Boyutu",
          "value": "80x25 Torus"
        },
        {
          "label": "Komut Seti",
          "value": "Befunge-93"
        },
        {
          "label": "Bellek",
          "value": "Kendi Kodunu Değiştiren"
        }
      ]
    },
    "en": {
      "title": "Befunge-93 2D Spatial VM",
      "subtitle": "Self-Modifying Grid Computer",
      "pageTitle": "Befunge-93 2D Virtual Machine // Yusuf Akçakaya",
      "h1": "BEFUNGE-93 2D VM",
      "lead": "Chris Pressey's 1993 2D toroidal instruction pointer grid and stack-based esoteric VM.",
      "description": "A 2D esoteric programming virtual machine on an 80x25 toroidal grid with instruction pointer routing, stack metrics, and live self-modification.",
      "badge": "ESOLANG TOY",
      "tags": [
        "Esolang",
        "VirtualMachine",
        "Befunge",
        "Computing"
      ],
      "stats": [
        {
          "label": "Grid Size",
          "value": "80x25 Torus"
        },
        {
          "label": "Instruction Set",
          "value": "Befunge-93"
        },
        {
          "label": "Memory",
          "value": "Self-Modifying"
        }
      ]
    }
  },
  {
    "slug": "poincare-hyperbolic",
    "breadcrumbCode": "POINCARE.HYPERBOLIC",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "medium",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Poincaré Hiperbolik Disk",
      "subtitle": "Öklid-Dışı Poincaré Mozaikleri",
      "pageTitle": "Poincaré Hiperbolik Disk Kaplaması // Yusuf Akçakaya",
      "h1": "POINCARÉ HİPERBOLİK DİSK",
      "lead": "Negatif Gauss eğriliği, Möbius dönüşümleri ve M.C. Escher tarzı hiperbolik mozaikler.",
      "description": "Gerçek zamanlı Möbius dönüşümleri ve düzenli {p, q} Schläfli mozaikleri sunan Poincaré konformal disk modeli hiperbolik geometri laboratuvarı.",
      "badge": "GEOMETRİ OYUNCAĞI",
      "tags": [
        "ÖklidDışı",
        "Hiperbolik",
        "Geometri",
        "Poincare"
      ],
      "stats": [
        {
          "label": "Geometri",
          "value": "Hiperbolik H²"
        },
        {
          "label": "Dönüşüm",
          "value": "Möbius Bükümü"
        },
        {
          "label": "Mozaikler",
          "value": "{p, q} Schläfli"
        }
      ]
    },
    "en": {
      "title": "Poincaré Hyperbolic Disk",
      "subtitle": "Non-Euclidean Poincaré Tesselations",
      "pageTitle": "Poincaré Hyperbolic Disk // Yusuf Akçakaya",
      "h1": "POINCARÉ HYPERBOLIC DISK",
      "lead": "Negative Gaussian curvature, Möbius transformations, and M.C. Escher hyperbolic tessellations.",
      "description": "Interactive hyperbolic geometry in the Poincaré conformal disk model with real-time Möbius transformations and regular {p, q} Schläfli tilings.",
      "badge": "GEOMETRY TOY",
      "tags": [
        "NonEuclidean",
        "Hyperbolic",
        "Geometry",
        "Poincare"
      ],
      "stats": [
        {
          "label": "Geometry",
          "value": "Hyperbolic H²"
        },
        {
          "label": "Transform",
          "value": "Möbius Warp"
        },
        {
          "label": "Tilings",
          "value": "{p, q} Schläfli"
        }
      ]
    }
  },
  {
    "slug": "quantum-walk",
    "breadcrumbCode": "QUANTUM-WALK.HADAMARD",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#00f0ff",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Kuantum Yürüyüş & Süperpozisyon",
      "subtitle": "Dalga Fonksiyonu Girişimi & Çökmesi",
      "pageTitle": "1D Kuantum Yürüyüşü // Yusuf Akçakaya",
      "h1": "1D KUANTUM YÜRÜYÜŞÜ",
      "lead": "Kuantum para operatörü, üniter durum evrimi ve balistik kuantum yayılımı.",
      "description": "Hadamard kuantum para operatörü, O(t) balistik yayılma hızı ve tıklamayla tek bir özdeğere çöken dalga fonksiyonu simülatörü.",
      "badge": "KUANTUM OYUNCAĞI",
      "tags": [
        "Kuantum",
        "Süperpozisyon",
        "Girişim",
        "Fizik"
      ],
      "stats": [
        {
          "label": "Izgara",
          "value": "201 Hücre"
        },
        {
          "label": "Operatör",
          "value": "Hadamard Para"
        },
        {
          "label": "Gözlem",
          "value": "Dalga Çökmesi"
        }
      ]
    },
    "en": {
      "title": "Quantum Walk & Superposition",
      "subtitle": "Wavefunction Interference & Collapse",
      "pageTitle": "1D Quantum Random Walk // Yusuf Akçakaya",
      "h1": "1D QUANTUM RANDOM WALK",
      "lead": "Hadamard coin operator, unitary state evolution, and ballistic quantum wave propagation.",
      "description": "Discrete-time quantum random walk with Hadamard coin operator, ballistic O(t) speedup, and click-to-measure wavefunction collapse.",
      "badge": "QUANTUM TOY",
      "tags": [
        "Quantum",
        "Superposition",
        "Interference",
        "Physics"
      ],
      "stats": [
        {
          "label": "Lattice Size",
          "value": "201 Sites"
        },
        {
          "label": "Operator",
          "value": "Hadamard Coin"
        },
        {
          "label": "Observation",
          "value": "Wave Collapse"
        }
      ]
    }
  },
  {
    "slug": "lsystem-flora",
    "breadcrumbCode": "LSYSTEM.FLORA",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#a3e635",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "low",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "L-Sistem Üretken Botaniği",
      "subtitle": "Lindenmayer Fraktal Bitki & Rüzgâr",
      "pageTitle": "L-System Botanik Flora Oluşturucu // Yusuf Akçakaya",
      "h1": "L-SYSTEM BOTANİK FLORA",
      "lead": "Aristid Lindenmayer'in paralel yeniden yazma kuralları ve botanik bitki fraktalları.",
      "description": "Aksiyom yeniden yazım kurallarıyla fraktal bitkiler ve eğriler yetiştiren, rüzgâr fiziği ve harmonik Fibonacci çan sesleri içeren biyolojik gramer labı.",
      "badge": "BOTANİK OYUNCAK",
      "tags": [
        "LSistem",
        "Üretken",
        "Fraktal",
        "Botanik",
        "Gramer"
      ],
      "stats": [
        {
          "label": "Gramer",
          "value": "Biçimsel Yeniden Yazım"
        },
        {
          "label": "Fizik",
          "value": "Dinamik Rüzgâr"
        },
        {
          "label": "Ses",
          "value": "Fibonacci Çanları"
        }
      ]
    },
    "en": {
      "title": "L-System Generative Flora",
      "subtitle": "Lindenmayer Botany & Grammar",
      "pageTitle": "L-System Botanical Flora // Yusuf Akçakaya",
      "h1": "L-SYSTEM BOTANICAL FLORA",
      "lead": "Aristid Lindenmayer's parallel rewriting grammars and biological fractal plant growth.",
      "description": "Formal rewriting string grammars simulating fractal plants, dragon curves, and botanical growth with wind dynamics and harmonic Fibonacci chimes.",
      "badge": "BOTANY TOY",
      "tags": [
        "LSystem",
        "Generative",
        "Fractals",
        "Botany",
        "Grammar"
      ],
      "stats": [
        {
          "label": "Grammar",
          "value": "Formal Rewrite"
        },
        {
          "label": "Physics",
          "value": "Dynamic Wind"
        },
        {
          "label": "Audio",
          "value": "Fibonacci Chimes"
        }
      ]
    }
  },
  {
    "slug": "rule110-automata",
    "breadcrumbCode": "RULE-110.TURING",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "ambient",
      "motion": "moderate",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Rule 110 Turing Çarpıştırıcı",
      "subtitle": "Wolfram 1D Evrensel Otomata",
      "pageTitle": "Kural 110 Turing Otomatası // Yusuf Akçakaya",
      "h1": "KURAL 110 TURING OTOMATASI",
      "lead": "Stephen Wolfram'ın 110 numaralı temel kuralı ve Turing-tam hesaplama parçacıkları.",
      "description": "Stephen Wolfram'ın 256 temel kuralı, Rule 110 evrensel Turing hesaplaması, planör çarpışmaları ve eter arka plan filtresi.",
      "badge": "TURING OYUNCAĞI",
      "tags": [
        "HücreselOtomata",
        "Wolfram",
        "TuringTam",
        "Rule110"
      ],
      "stats": [
        {
          "label": "Kural Aralığı",
          "value": "0 - 255"
        },
        {
          "label": "Evrensellik",
          "value": "Rule 110 Turing"
        },
        {
          "label": "Görseller",
          "value": "Eter Filtresi"
        }
      ]
    },
    "en": {
      "title": "Rule 110 Turing Collider",
      "subtitle": "Wolfram 1D Elementary Automata",
      "pageTitle": "Rule 110 Turing Automaton // Yusuf Akçakaya",
      "h1": "RULE 110 TURING AUTOMATON",
      "lead": "Stephen Wolfram's Rule 110 elementary cellular automaton and universal computation particles.",
      "description": "Stephen Wolfram's 256 elementary cellular automata with Rule 110 universal Turing computation, glider collisions, and background ether filtering.",
      "badge": "TURING TOY",
      "tags": [
        "CellularAutomata",
        "Wolfram",
        "TuringComplete",
        "Rule110"
      ],
      "stats": [
        {
          "label": "Rule Range",
          "value": "0 - 255"
        },
        {
          "label": "Universality",
          "value": "Rule 110 Turing"
        },
        {
          "label": "Visuals",
          "value": "Ether Filter"
        }
      ]
    }
  },
  {
    "slug": "bifurcation-chaos",
    "breadcrumbCode": "FEIGENBAUM.CHAOS",
    "category": "chaos",
    "backend": "canvas2d",
    "accentColor": "#ff2a85",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "ambient",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": false
    },
    "capabilities": {
      "audio": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Feigenbaum Çatallanma Ağacı",
      "subtitle": "Evrensel Kaos & Sonsuz Yakınlaştırma",
      "pageTitle": "Feigenbaum Bifürkasyon Ağacı // Yusuf Akçakaya",
      "h1": "FEIGENBAUM BİFÜRKASYON AĞACI",
      "lead": "Düzenden kaosa geçişin evrensel matematiği, 10¹⁴x derin fraktal zoom ve akor sonifikasyonu.",
      "description": "Lojistik haritanın periyot ikiye katlanma şelalesi, sonsuz derinlikte fraktal zoom, Lyapunov katsayısı ve akor sonifikasyonu.",
      "badge": "KAOS OYUNCAĞI",
      "tags": [
        "Kaos",
        "Çatallanma",
        "Feigenbaum",
        "Fraktal"
      ],
      "stats": [
        {
          "label": "Denklem",
          "value": "x = r·x·(1-x)"
        },
        {
          "label": "Sabit",
          "value": "δ ≈ 4.6692"
        },
        {
          "label": "Zoom",
          "value": "10¹⁴x Derinlik"
        }
      ]
    },
    "en": {
      "title": "Feigenbaum Bifurcation Tree",
      "subtitle": "Universal Chaos & Infinite Zoom",
      "pageTitle": "Feigenbaum Bifurcation Tree // Yusuf Akçakaya",
      "h1": "FEIGENBAUM BIFURCATION TREE",
      "lead": "Universal transition from order to chaos, 10¹⁴x deep fractal zoom, and polyphonic chord sonification.",
      "description": "The Logistic map period-doubling bifurcation cascade to deterministic chaos with infinite zoom, Lyapunov exponent overlay, and chord sonification.",
      "badge": "CHAOS TOY",
      "tags": [
        "Chaos",
        "Bifurcation",
        "Feigenbaum",
        "Fractals"
      ],
      "stats": [
        {
          "label": "Equation",
          "value": "x = r·x·(1-x)"
        },
        {
          "label": "Constant",
          "value": "δ ≈ 4.6692"
        },
        {
          "label": "Zoom",
          "value": "10¹⁴x Deep"
        }
      ]
    }
  },
  {
    "slug": "victory-proofer",
    "breadcrumbCode": "VICTORY-PROOFER.HMAC",
    "category": "esoteric",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "tr": {
      "title": "Victory Proofer",
      "subtitle": "Jeton Biçimi + Özet Denetleyici",
      "pageTitle": "Victory Proofer // Yusuf Akçakaya",
      "h1": "VICTORY PROOFER",
      "lead": "Jeton biçimi + HMAC-SHA256 özet denetleyicisi (öz-beyan).",
      "description": "Subterranean Easter Egg jetonlarının biçimini ve HMAC-SHA256 özetini yerel olarak denetleyen, öz-beyana dayalı törensel zafer sertifikası üreten kasa. İmzalama anahtarı sayfa paketiyle geldiği için bu bir yazarlık kanıtı değildir.",
      "badge": "KRİPTO KASA",
      "tags": [
        "HMAC",
        "SHA256",
        "Kriptografi",
        "EasterEgg",
        "SıfırJank"
      ],
      "stats": [
        {
          "label": "Algoritma",
          "value": "HMAC-SHA256"
        },
        {
          "label": "Entropi",
          "value": "32-bit Nonce"
        },
        {
          "label": "Hedef",
          "value": "Rabbithole 2"
        }
      ]
    },
    "en": {
      "title": "Victory Proofer",
      "subtitle": "Token Format + Checksum Checker",
      "pageTitle": "Victory Proofer // Yusuf Akçakaya",
      "h1": "VICTORY PROOFER",
      "lead": "Token format + HMAC-SHA256 checksum checker (self-reported).",
      "description": "Locally validates the format and HMAC-SHA256 checksum of subterranean Easter Egg tokens and mints a self-reported ceremonial certificate. The signing key ships with the page bundle, so this verifies structure — never authorship.",
      "badge": "CRYPTO VAULT",
      "tags": [
        "HMAC",
        "SHA256",
        "Cryptography",
        "EasterEgg",
        "ZeroJank"
      ],
      "stats": [
        {
          "label": "Algorithm",
          "value": "HMAC-SHA256"
        },
        {
          "label": "Entropy",
          "value": "32-bit Nonce"
        },
        {
          "label": "Target",
          "value": "Rabbithole 2"
        }
      ]
    }
  },
  {
    "slug": "turing-tape-vm",
    "breadcrumbCode": "TURING.BUSY-BEAVER",
    "category": "automata",
    "backend": "canvas2d",
    "accentColor": "#ffe600",
    "year": "2026",
    "featured": true,
    "sensory": {
      "audio": "interactive",
      "motion": "gentle",
      "cognitiveLoad": "high",
      "calmSafe": true
    },
    "capabilities": {
      "audio": true,
      "customPanel": true,
      "keyboard": true,
      "fullscreen": true
    },
    "plusMode": {
      "hasPlus": true,
      "unlockThreshold": 300,
      "badge": {
        "tr": "SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
        "en": "SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
      },
      "title": {
        "tr": "CANLI BUSY BEAVER AVCI MOTORU // RASTGELE MAKİNE YARIŞI",
        "en": "LIVE BUSY BEAVER HUNTER ENGINE // RANDOM MACHINE RACE"
      },
      "description": {
        "tr": "Deterministik PRNG ile 3, 4 ve 5 durumlu rastgele Turing makinelerini saniyede milyonlarca adımda yarıştırarak rekor kıran duran şampiyonları keşfedin.",
        "en": "Race randomized 3-, 4-, and 5-state Turing machines at millions of steps/sec using a deterministic PRNG to discover record-breaking halting champions."
      },
      "features": {
        "tr": [
          {
            "title": "Yüksek Hızlı BB Avcısı",
            "desc": "Binlerce TNF adayını saptayıp duran şampiyonları canlı kaydeder."
          },
          {
            "title": "BB(5) 47.17M Işınlama",
            "desc": "Coq ile 2024’te ispatlanan Marxen & Buntrock şampiyonunun uzay-zaman fraktalı."
          },
          {
            "title": "Canlı TNF Kural Düzenleyici",
            "desc": "Durum-sembol geçiş tablosunu anlık değiştirip şerit tepkisini izleyin."
          }
        ],
        "en": [
          {
            "title": "High-Speed BB Hunter",
            "desc": "Screens thousands of TNF candidates live and logs record halting champions."
          },
          {
            "title": "BB(5) 47.17M Warp",
            "desc": "Explore the space-time fractal of the 2024 Coq-verified Marxen & Buntrock champion."
          },
          {
            "title": "Live TNF Rule Editor",
            "desc": "Edit state-symbol transition cells live and watch space-time dynamics react."
          }
        ]
      }
    },
    "tr": {
      "title": "Evrensel Turing Makinesi & Busy Beaver",
      "subtitle": "Sonsuz Şerit, Uzay-Zaman Diyagramı & BB(5)",
      "pageTitle": "Turing Makinesi & Busy Beaver VM // Yusuf Akçakaya",
      "h1": "TURİNG MAKİNESİ // BUSY BEAVER",
      "lead": "Alan Turing’in 1936 evrensel şerit modeli, Tibor Radó’nun hesaplanamaz Busy Beaver fonksiyonu ve 2024 Coq-onaylı BB(5) şampiyonu.",
      "description": "Sonsuz ikili şerit, 2B uzay-zaman fraktal diyagramı, canlı TNF geçiş tablosu düzenleyicisi ve 47.17 milyon adımlı BB(5) şampiyonu ile evrensel Turing makinesi laboratuvarı.",
      "badge": "OTOMAT OYUNCAĞI",
      "tags": [
        "Turing",
        "BusyBeaver",
        "Hesaplanabilirlik",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "BB(5) Adım",
          "value": "47.176.870"
        },
        {
          "label": "Şerit Kapasite",
          "value": "65.536 Hücre"
        },
        {
          "label": "Çekirdek",
          "value": "Sıfır-GC TypedArray"
        }
      ]
    },
    "en": {
      "title": "Universal Turing Machine & Busy Beaver",
      "subtitle": "Infinite Tape, Space-Time Diagram & BB(5)",
      "pageTitle": "Turing Machine & Busy Beaver VM // Yusuf Akçakaya",
      "h1": "TURING MACHINE // BUSY BEAVER",
      "lead": "Alan Turing’s 1936 universal tape machine, Tibor Radó’s uncomputable Busy Beaver function, and the 2024 Coq-verified BB(5) champion.",
      "description": "Universal 1D Turing machine lab featuring an infinite binary tape, 2D space-time fractal diagram, live TNF transition table editor, and the 47.17M-step BB(5) champion.",
      "badge": "AUTOMATA LAB",
      "tags": [
        "Turing",
        "BusyBeaver",
        "Computability",
        "Canvas2D"
      ],
      "stats": [
        {
          "label": "BB(5) Steps",
          "value": "47,176,870"
        },
        {
          "label": "Tape Capacity",
          "value": "65,536 Cells"
        },
        {
          "label": "Core",
          "value": "Zero-GC TypedArray"
        }
      ]
    }
  }
] as const;

export type SandboxSlug = (typeof SANDBOX_REGISTRY)[number]["slug"];

export const SANDBOX_COUNT: number = SANDBOX_REGISTRY.length;

export const SANDBOX_BY_SLUG: ReadonlyMap<string, SandboxManifest> = new Map(
  SANDBOX_REGISTRY.map((entry) => [entry.slug, entry])
);

/**
 * Lazy code-split loaders for all 33 Greenroom Engine labs.
 * Typed against `SandboxSlug` so every manifest in `SANDBOX_REGISTRY` has a 1-to-1 loader.
 */
export const SANDBOX_LOADERS: Readonly<
  Record<SandboxSlug, () => Promise<SandboxPluginModule>>
> = {
  "particle-physics": () => import("./labs/particle-physics.ts"),
  "cellular-automata": () => import("./labs/cellular-automata.ts"),
  boids: () => import("./labs/boids.ts"),
  chiptune: () => import("./labs/chiptune.ts"),
  bytebeat: () => import("./labs/bytebeat.ts"),
  "double-pendulum": () => import("./labs/double-pendulum.ts"),
  "euclidean-rhythms": () => import("./labs/euclidean-rhythms.ts"),
  "ascii-cam": () => import("./labs/ascii-cam.ts"),
  "fluid-dynamics": () => import("./labs/fluid-dynamics.ts"),
  physarum: () => import("./labs/physarum.ts"),
  sandpile: () => import("./labs/sandpile.ts"),
  "langtons-ant": () => import("./labs/langtons-ant.ts"),
  smoothlife: () => import("./labs/smoothlife.ts"),
  "softbody-jelly": () => import("./labs/softbody-jelly.ts"),
  theremin: () => import("./labs/theremin.ts"),
  "granular-shredder": () => import("./labs/granular-shredder.ts"),
  "sdf-raymarcher": () => import("./labs/sdf-raymarcher.ts"),
  "gravity-nbody": () => import("./labs/gravity-nbody.ts"),
  "modem-telecom": () => import("./labs/modem-telecom.ts"),
  "barnsley-fern": () => import("./labs/barnsley-fern.ts"),
  "chladni-plates": () => import("./labs/chladni-plates.ts"),
  "reaction-diffusion": () => import("./labs/reaction-diffusion.ts"),
  "delaunay-voronoi": () => import("./labs/delaunay-voronoi.ts"),
  "audio-visualizer-3d": () => import("./labs/audio-visualizer-3d.ts"),
  "strange-attractors-3d": () => import("./labs/strange-attractors-3d.ts"),
  "befunge-vm": () => import("./labs/befunge-vm.ts"),
  "poincare-hyperbolic": () => import("./labs/poincare-hyperbolic.ts"),
  "quantum-walk": () => import("./labs/quantum-walk.ts"),
  "lsystem-flora": () => import("./labs/lsystem-flora.ts"),
  "rule110-automata": () => import("./labs/rule110-automata.ts"),
  "bifurcation-chaos": () => import("./labs/bifurcation-chaos.ts"),
  "victory-proofer": () => import("./labs/victory-proofer.ts"),
  "turing-tape-vm": () => import("./labs/turing-tape-vm/index.ts"),
};

export function getSandboxManifest(slug: string): SandboxManifest | undefined {
  return SANDBOX_BY_SLUG.get(slug);
}

export function getSandboxLoader(
  slug: string
): (() => Promise<SandboxPluginModule>) | undefined {
  return Object.prototype.hasOwnProperty.call(SANDBOX_LOADERS, slug)
    ? SANDBOX_LOADERS[slug as SandboxSlug]
    : undefined;
}

export function isGreenroomMigrated(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(SANDBOX_LOADERS, slug);
}

export function getMigratedSandboxes(): SandboxManifest[] {
  return [...SANDBOX_REGISTRY];
}

export interface CategoryDefinition {
  id: "all" | ToyCategory;
  label: string;
  count: number;
}

export function getCategoryCounts(): Record<"all" | ToyCategory, number> {
  const counts: Record<"all" | ToyCategory, number> = {
    all: SANDBOX_REGISTRY.length,
    physics: 0,
    automata: 0,
    audio: 0,
    chaos: 0,
    esoteric: 0,
  };
  for (const entry of SANDBOX_REGISTRY) {
    counts[entry.category] += 1;
  }
  return counts;
}

const CATEGORY_LABELS: Record<Locale, Record<"all" | ToyCategory, string>> = {
  tr: {
    all: "TÜMÜ",
    physics: "⚡ FİZİK & MEKANİK",
    automata: "🧬 HÜCRESEL OTOMATA",
    audio: "🎵 SES & DSP SENTEZ",
    chaos: "🌀 KAOS & MATEMATİK",
    esoteric: "🔮 EZOTERİK & GEOMETRİ",
  },
  en: {
    all: "ALL",
    physics: "⚡ PHYSICS & MECHANICS",
    automata: "🧬 CELLULAR AUTOMATA",
    audio: "🎵 AUDIO & DSP SYNTHS",
    chaos: "🌀 CHAOS & MATHEMATICS",
    esoteric: "🔮 ESOTERIC & GEOMETRY",
  },
};

const CATEGORY_ORDER: readonly ("all" | ToyCategory)[] = [
  "all",
  "physics",
  "automata",
  "audio",
  "chaos",
  "esoteric",
];

export function getCategoryDefinitions(locale: Locale): CategoryDefinition[] {
  const counts = getCategoryCounts();
  const labels = CATEGORY_LABELS[locale === "en" ? "en" : "tr"];
  return CATEGORY_ORDER.map((id) => ({
    id,
    label: labels[id],
    count: counts[id],
  }));
}

export function getAdjacentSandboxes(slug: string): {
  prev: SandboxManifest;
  next: SandboxManifest;
  index: number;
  total: number;
} {
  const total = SANDBOX_REGISTRY.length;
  const found = SANDBOX_REGISTRY.findIndex((s) => s.slug === slug);
  const index = found >= 0 ? found : 0;
  const prev = SANDBOX_REGISTRY[(index - 1 + total) % total];
  const next = SANDBOX_REGISTRY[(index + 1) % total];
  return { prev, next, index, total };
}
