export interface PlusModeFeature {
  title: string;
  desc: string;
}

export interface PlusModeConfig {
  slug: string;
  hasPlus: boolean;
  badge: { tr: string; en: string };
  title: { tr: string; en: string };
  description: { tr: string; en: string };
  features: {
    tr: PlusModeFeature[];
    en: PlusModeFeature[];
  };
}

export const SANDBOX_PLUS_MODES: Record<string, PlusModeConfig> = {
  'particle-physics': {
    slug: 'particle-physics',
    hasPlus: true,
    badge: {
      tr: "✨ SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "✨ SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "KOZMİK SÜPERNOVA // 10.000 PARÇACIK",
      en: "COSMIC SUPERNOVA // 10,000 PARTICLES"
    },
    description: {
      tr: "10 kat parçacık yoğunluğu, gökkuşağı hız termal haritası ve olay ufku kara delik tekilliği.",
      en: "10x particle density, rainbow velocity heatmap trace, and Event Horizon black hole singularity."
    },
    features: {
      tr: [
        { title: "10.000 Parçacık", desc: "Aşırı yoğun kinetik parçacık alanı." },
        { title: "Hız Termal Haritası", desc: "Hıza göre renk değiştiren spektrum izleri." },
        { title: "Kara Delik Tekilliği", desc: "Olay ufkunda zamanı büken çekim kuyusu." }
      ],
      en: [
        { title: "10,000 Particles", desc: "Ultra-dense kinetic particle field." },
        { title: "Velocity Heatmap", desc: "Dynamic color-shifting spectrum vectors." },
        { title: "Event Horizon", desc: "Spacetime-warping black hole singularity." }
      ]
    }
  },
  'boids': {
    slug: 'boids',
    hasPlus: true,
    badge: {
      tr: "✨ SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "✨ SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "3-TÜRLÜ AV-AVCI EKOLOJİSİ",
      en: "3-SPECIES PREDATOR-PREY ECOLOGY"
    },
    description: {
      tr: "Lider kuşlar, avcı şahinler ve sürü savunma koruyucu dinamikleri.",
      en: "Flock leaders, apex predatory falcons, and protective murmuration shields."
    },
    features: {
      tr: [
        { title: "3 Farklı Tür", desc: "Avcılar, avlar ve koruyuculardan oluşan ekosistem." },
        { title: "Sürü Lideri", desc: "Sürünün yönünü belirleyen otonom lider kuş." },
        { title: "Rüzgar Türbülansı", desc: "Havadaki dinamik termal rüzgar akımları." }
      ],
      en: [
        { title: "3 Species Ecology", desc: "Ecosystem of predators, prey, and protectors." },
        { title: "Flock Leader", desc: "Autonomous guide steering murmuration paths." },
        { title: "Thermal Wind", desc: "Dynamic atmospheric cross-current turbulence." }
      ]
    }
  },
  'fluid-dynamics': {
    slug: 'fluid-dynamics',
    hasPlus: true,
    badge: {
      tr: "✨ SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "✨ SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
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
    badge: {
      tr: "✨ SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "✨ SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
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
    badge: {
      tr: "✨ SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR",
      en: "✨ SURPRISE! THIS EXPERIMENT HAS A PLUS MODE"
    },
    title: {
      tr: "32-ADIM POLİFONİK FM TRACKER",
      en: "32-STEP POLYPHONIC FM TRACKER"
    },
    description: {
      tr: "32 adımlı melodi dizici, FM modülasyonu ve teyp yankı döngüsü.",
      en: "Extended 32-step sequence grid, FM modulation, and tape-delay feedback loop."
    },
    features: {
      tr: [
        { title: "32-Adım Izgara", desc: "2 kat uzunlukta polifonik sekans örüntüsü." },
        { title: "FM Modülasyonu", desc: "Metalik tınılar ve zengin harmonikler." },
        { title: "Teyp Yankı Döngüsü", desc: "Analog teyp doygunluğu ve geri besleme." }
      ],
      en: [
        { title: "32-Step Sequence", desc: "Double-length polyphonic pattern memory." },
        { title: "FM Synthesis", desc: "Metallic timbres and rich harmonic overtones." },
        { title: "Tape Delay Loop", desc: "Analog tape saturation and echo feedback." }
      ]
    }
  }
};

export function getPlusMode(slug: string): PlusModeConfig | undefined {
  return SANDBOX_PLUS_MODES[slug];
}

export function hasPlusMode(slug: string): boolean {
  return Boolean(SANDBOX_PLUS_MODES[slug]?.hasPlus);
}
