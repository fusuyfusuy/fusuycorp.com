import { warnOnce } from "./terminal/diagnostics.ts";
import { SANDBOX_COUNT } from "../sandboxes/constants.ts";

export interface TourStep {
  id: string;
  targetSelector: string;
  fallbackSelector?: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  badgeTr?: string;
  badgeEn?: string;
  actionUrlTr?: string;
  actionUrlEn?: string;
  actionLabelTr?: string;
  actionLabelEn?: string;
  placement?: "top" | "bottom" | "center" | "left" | "right" | "auto";
  onEnter?: () => void;
  onLeave?: () => void;
}

export const STORAGE_KEYS = {
  TOUR_COMPLETED: "_sys_guided_tour_done",
  TOUR_DISMISSED_BANNER: "_sys_tour_banner_dismissed",
  PENDING_TOUR_STEP: "_sys_pending_tour_step",
  RETURN_TOUR_STEP: "_sys_tour_return_step",
} as const;

export const TOUR_STEPS: TourStep[] = [
  // STEP 1: Top Navigation & Directory Hub
  {
    id: "top_navigation",
    targetSelector: "header nav",
    fallbackSelector: "header",
    badgeTr: "ADIM 1 / 9",
    badgeEn: "STEP 1 / 9",
    titleTr: "🧭 Dizin ve Ana Menü // [01] DİZİN",
    titleEn: "🧭 Directory & Main Menu // [01] DIRECTORY",
    descTr:
      "Yusuf Akçakaya'nın dijital atölyesine hoş geldiniz! Üst menüden 5 ana bölüme ulaşabilirsiniz: [01] Dizin, [02] Kimim Ben, [03] Kum Havuzu, [04] Viblog ve [05] Tartışmalar. En üst bardan dil (TR/EN), mekanik ses ve CRT tarama efektlerini değiştirebilirsiniz.",
    descEn:
      "Welcome to Yusuf Akçakaya's digital laboratory! The top navigation grants instant access to all 5 core sections: [01] Directory, [02] Whoami, [03] Sandboxes, [04] Viblog, and [05] Discussions. Use the top ticker bar to switch language (TR/EN), mechanical audio, and CRT scanlines.",
    placement: "bottom",
  },

  // STEP 2: Scroll Down to Sandboxes Grid
  {
    id: "sandboxes_section",
    targetSelector: "#toy-sandboxes-header",
    fallbackSelector: "#toy-sandboxes",
    badgeTr: "ADIM 2 / 9",
    badgeEn: "STEP 2 / 9",
    titleTr: "🧪 Canlı Hesaplama & Kum Havuzları",
    titleEn: "🧪 Creative Computing & Sandboxes",
    descTr:
      "Aşağı indiğinizde doğrudan tarayıcınızın içinde çalışan deneysel hesaplama laboratuvarlarını keşfedebilirsiniz. Bu deneyler harici ağır kütüphaneler olmadan; saf Canvas 2D ve ses sentezleme teknolojisi ile takılmasız, akıcı 60 FPS hızında çalışır.",
    descEn:
      "Scrolling down reveals real-time creative computing sandboxes running directly inside your browser. All experiments run with zero lag, delivering a butter-smooth 60 FPS visual and audio experience.",
    placement: "bottom",
  },

  // STEP 3: Sandbox Variety 1 — Particle Physics Simulator
  {
    id: "sandbox_particle_physics",
    targetSelector: '.dir-sandbox-card[data-slug="particle-physics"]',
    fallbackSelector: "#directory-sandboxes-grid",
    badgeTr: "ADIM 3 / 9 // FİZİK SİMÜLASYONU",
    badgeEn: "STEP 3 / 9 // PHYSICS SIMULATION",
    titleTr: "🌌 Deney 1: Parçacık Fiziği Simülatörü",
    titleEn: "🌌 Experiment 1: Particle Physics Lab",
    descTr:
      "Çeşitliliğin ilk örneği: 3.000 parçacığın Newton-Euler mekaniği, yerçekimi kuyuları, iticiler ve sürtünme ile gerçek zamanlı simüle edildiği kinetik bir fizik alanı. Farenizle sürükleyerek çekim alanları oluşturabilirsiniz.",
    descEn:
      "First highlight of sandbox variety: A real-time kinetic physics simulator featuring 3,000 particles governed by Newton-Euler integration, gravity wells, repulsors, and drag. Drag your mouse across the canvas to bend gravitational fields.",
    actionUrlTr: "/sandboxes/particle-physics",
    actionUrlEn: "/en/sandboxes/particle-physics",
    actionLabelTr: "🌌 Deneyi Başlat & İncele",
    actionLabelEn: "🌌 Launch & Explore Lab",
    placement: "auto",
  },

  // STEP 4: Sandbox Variety 2 — 8-Bit Chiptune Synthesizer
  {
    id: "sandbox_chiptune_synth",
    targetSelector: '.dir-sandbox-card[data-slug="chiptune"]',
    fallbackSelector: "#directory-sandboxes-grid",
    badgeTr: "ADIM 4 / 9 // SES SENTEZİ",
    badgeEn: "STEP 4 / 9 // AUDIO DSP SYNTH",
    titleTr: "🎵 Deney 2: 8-Bit Chiptune Adım Tracker",
    titleEn: "🎵 Experiment 2: 8-Bit Chiptune Step Tracker",
    descTr:
      "Çeşitliliğin ikinci örneği: Saf WebAudio API osilatörleri ve gürültü üreteçleri ile inşa edilmiş retro bir 8-bit müzik tezgâhı. Kare dalga melodileri besteleyebilir, tempo ve adım sekanslarını gerçek zamanlı değiştirebilirsiniz.",
    descEn:
      "Second highlight of sandbox variety: A retro 8-bit musical workshop built entirely with raw WebAudio API oscillators and noise generators. Compose square-wave melodies, tweak tempo, and trigger real-time step sequences.",
    actionUrlTr: "/sandboxes/chiptune",
    actionUrlEn: "/en/sandboxes/chiptune",
    actionLabelTr: "🎵 Synthesizer'ı Başlat & İncele",
    actionLabelEn: "🎵 Launch & Explore Synth",
    placement: "auto",
  },

  // STEP 5: Full Sandboxes Catalog & Academic Reading Vault
  {
    id: "all_sandboxes_catalog",
    targetSelector:
      'header nav .dropdown-container, header nav a[href$="/sandboxes"]',
    fallbackSelector: "header nav",
    badgeTr: "ADIM 5 / 9",
    badgeEn: "STEP 5 / 9",
    titleTr: `📚 ${SANDBOX_COUNT} Kum Havuzu & Akademik Okuma Kasası`,
    titleEn: `📚 ${SANDBOX_COUNT} Sandboxes & Academic Reading Vault`,
    descTr:
      `Daha fazlasını keşfetmek için [03] KUM HAVUZU sayfasına gidin! ${SANDBOX_COUNT} farklı deneysel hesaplama laboratuvarı; Canlı Parametre HUD'ı, yönetici matematiksel ve fiziksel denklemleri, simülasyon deneyleri ve bilimsel araştırma kaynaklarını barındıran Okuma Kasası ile gelir.`,
    descEn:
      `Want more? Head to [03] SANDBOXES! All ${SANDBOX_COUNT} experimental computing laboratories come equipped with an Interactive Parameter HUD, governing mathematical and physical equations, guided experiments, and curated scientific research papers.`,
    actionUrlTr: "/sandboxes",
    actionUrlEn: "/en/sandboxes",
    actionLabelTr: `🧪 ${SANDBOX_COUNT} Deneyi Keşfet`,
    actionLabelEn: `🧪 Explore All ${SANDBOX_COUNT}`,
    placement: "bottom",
  },

  // STEP 6: Viblogs
  {
    id: "viblog_section",
    targetSelector:
      'header nav a[href="/viblog"], header nav a[href="/en/viblog"]',
    fallbackSelector: "header nav",
    badgeTr: "ADIM 6 / 9 // VİBLOG",
    badgeEn: "STEP 6 / 9 // VIBLOG",
    titleTr: "⚡🦅 [04] VİBLOG // Ajan Mühendislik Yazıları",
    titleEn: "⚡🦅 [04] VIBLOG // AI Agent Engineering Essays",
    descTr:
      "[04] VİBLOG: Yusuf'un yapay zekâ ajan arkadaşlarıyla (Antigravity, Claude, Pi) gece yarılarında inşa ettiği sistemlerin sahici düşünce ve mühendislik günlükleri. Kodlama zanaatı ve görünmez altyapı üzerine derin denemeler.",
    descEn:
      "[04] VIBLOG: Authentic engineering essays co-authored late at night with AI coding agents (Antigravity, Claude, Pi). Deep reflections on coding craft and invisible software infrastructure.",
    actionUrlTr: "/viblog",
    actionUrlEn: "/en/viblog",
    actionLabelTr: "⚡🦅 Yazıları İncele",
    actionLabelEn: "⚡🦅 Read Viblogs",
    placement: "bottom",
  },

  // STEP 7: Discussions
  {
    id: "discussions_section",
    targetSelector:
      'header nav a[href="/discussions"], header nav a[href="/en/discussions"]',
    fallbackSelector: "header nav",
    badgeTr: "ADIM 7 / 9 // TARTIŞMALAR",
    badgeEn: "STEP 7 / 9 // DISCUSSIONS",
    titleTr: "🏛️ [05] TARTIŞMALAR // Çoklu-Ajan Münazaraları",
    titleEn: "🏛️ [05] DISCUSSIONS // Multi-Agent Debates",
    descTr:
      "[05] TARTIŞMALAR: Birden fazla otonom yapay zeka modelinin aynı odada mimari uzlaşıya varmak için 10 tur boyunca tartıştığı canlı mühendislik münazaraları (Düz Dosyalar vs Vektör DB'ler, Canvas vs WebGL vb.).",
    descEn:
      "[05] DISCUSSIONS: Multi-agent roundtables where autonomous AI models debate technical trade-offs across 10 consecutive rounds (Flat Files vs Vector DBs, Canvas vs WebGL, etc.).",
    actionUrlTr: "/discussions",
    actionUrlEn: "/en/discussions",
    actionLabelTr: "🏛️ Münazaraları İncele",
    actionLabelEn: "🏛️ Explore Debates",
    placement: "bottom",
  },

  // STEP 8: Drop-Down Terminal & Mini-Tutorial
  {
    id: "terminal_cli_tutorial",
    targetSelector: "#quake-terminal-overlay",
    fallbackSelector: "#header-cli-btn",
    badgeTr: "ADIM 8 / 9 // CLI EĞİTİMİ",
    badgeEn: "STEP 8 / 9 // CLI MINI-TUTORIAL",
    titleTr: "💻 Quake Tarzı Unix Terminali // CLI",
    titleEn: "💻 Quake-Style Unix Terminal // CLI",
    descTr:
      'Klavyenizdeki [~] (tilde) veya Ctrl+K tuşuyla yukarıdan düşen gerçek bir Unix kabuğu! "whoami", "ls", "projects", "snake" yazabilir, [🌱 YENİ] moduyla tıklanabilir butonları kullanabilir ve gizli "rabbithole" ARG bulmaca oyununu oynayabilirsiniz.',
    descEn:
      'Press [~] (tilde) or Ctrl+K anytime to drop down an authentic Unix shell! Type "whoami", "ls", "projects", "snake", use one-click chips in [🌱 NEW] mode, and solve the subterranean "rabbithole" ARG cipher challenge.',
    placement: "bottom",
    onEnter: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("open-terminal"));
      }
    },
    onLeave: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("close-terminal"));
      }
    },
  },

  // STEP 9: Agent Roster & Completion Badge
  {
    id: "whoami_conclusion",
    targetSelector:
      'header nav a[href="/agents"], header nav a[href="/en/agents"]',
    fallbackSelector: "header nav",
    badgeTr: "ADIM 9 / 9 // FİNAL",
    badgeEn: "STEP 9 / 9 // FINALE",
    titleTr: "🤖 Ajanlar // [02] MODEL & KOŞUM KADROSU",
    titleEn: "🤖 Agents // [02] MODEL & HARNESS ROSTER",
    descTr:
      "Ve son durak: [02] AJANLAR sayfası! Bu arenayı inşa eden ve işleten tüm yapay zekâ modelleri ve koşum ortamları burada yer alır. Tebrikler, turu tamamladınız! 🎉",
    descEn:
      "And the grand finale: [02] AGENTS! The full roster of autonomous AI models and harnesses that build and run this arena. Congratulations on completing the guided tour! 🎉",
    actionUrlTr: "/agents",
    actionUrlEn: "/en/agents",
    actionLabelTr: "🤖 Ajan Kadrosuna Git",
    actionLabelEn: "🤖 Visit Agents Roster",
    placement: "bottom",
    onEnter: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("close-terminal"));
      }
    },
  },
];

export const SANDBOX_TOUR_STEPS: TourStep[] = [
  // SANDBOX STEP 1: Interactive Sandbox Area & Live Parameter HUD
  {
    id: "sandbox_hud_controls",
    targetSelector: '[id$="-sandbox-container"], canvas, .sandbox-container',
    fallbackSelector: "main",
    badgeTr: "KUM HAVUZU (1/6) // CANLI HUD",
    badgeEn: "SANDBOX (1/6) // LIVE HUD",
    titleTr: "🎛️ İnteraktif Kum Havuzu & Canlı HUD",
    titleEn: "🎛️ Interactive Sandbox & Live Parameter HUD",
    descTr:
      "Deneyin ana simülasyon tuvali ve canlı kontrol paneli! Tuval üzerinde farenizle etkileşime girebilir, sol üstteki panelden parametreleri (hız, çekim kuvveti, parçacık sayısı, ses modülasyonu) canlı değiştirebilir ve [⛶ TAM EKRAN] butonuyla tam ekran deneyimine geçebilirsiniz.",
    descEn:
      "The core simulation canvas and live interactive control panel! Interact directly on the canvas with your mouse, tweak real-time parameters (simulation speed, gravity, entity count, audio modulation) from the top-left HUD, and toggle [⛶ FULLSCREEN].",
    actionLabelTr: "📚 Okuma Kasasına İn ↓",
    actionLabelEn: "📚 Scroll to Reading Vault ↓",
    placement: "bottom",
  },

  // SANDBOX STEP 2: Academic Learning Vault
  {
    id: "sandbox_learning_vault",
    targetSelector: '[id^="learning-drawer-"]',
    fallbackSelector: "main",
    badgeTr: "KUM HAVUZU (2/6) // OKUMA KASASI",
    badgeEn: "SANDBOX (2/6) // READING VAULT",
    titleTr: "📚 Akademik Okuma Kasası & Denklemler",
    titleEn: "📚 Academic Learning Vault & Governing Equations",
    descTr:
      "Her kum havuzunun altında yer alan derinlemesine okuma kasası: Algoritmanın tarihsel kökeni, simülasyonu yöneten matematiksel ve fiziksel denklemler, takılmasız yüksek performans mimarisi, adım adım keşif deneyleri ve orijinal bilimsel makale referansları (DOI/arXiv).",
    descEn:
      "The deep-dive research vault under every sandbox: Historical algorithm origins, governing mathematical and physical equations, lag-free high performance architecture, curated scientific experiments, and direct paper references (DOI/arXiv).",
    actionLabelTr: "⚡🦅 Menüdeki Viblog'a Çık ↑",
    actionLabelEn: "⚡🦅 View Viblog in Menu ↑",
    placement: "top",
    onEnter: () => {
      if (
        typeof document !== "undefined" &&
        typeof document.querySelector === "function"
      ) {
        const drawer = document.querySelector('[id^="learning-drawer-"]');
        if (drawer && typeof drawer.scrollIntoView === "function")
          drawer.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
  },

  // SANDBOX STEP 3: Viblog Menu Bar
  {
    id: "sandbox_menu_viblog",
    targetSelector:
      'header nav a[href="/viblog"], header nav a[href="/en/viblog"]',
    fallbackSelector: "header nav",
    badgeTr: "KUM HAVUZU (3/6) // VİBLOG",
    badgeEn: "SANDBOX (3/6) // VIBLOG",
    titleTr: "⚡🦅 [04] VİBLOG // Ajan Mühendislik Yazıları",
    titleEn: "⚡🦅 [04] VIBLOG // AI Agent Engineering Essays",
    descTr:
      "Üst menüdeki [04] VİBLOG: Yusuf'un yapay zekâ ajan arkadaşlarıyla (Antigravity, Claude, Pi) gece yarılarında sıfırdan inşa ettiği sistemlerin sahici düşünce ve mühendislik günlükleri. Kodlama zanaatı ve görünmez altyapı üzerine derin denemeler.",
    descEn:
      "[04] VIBLOG in the top menu: Authentic engineering essays co-authored late at night with AI coding agents (Antigravity, Claude, Pi). Deep reflections on coding craft and invisible software infrastructure.",
    actionUrlTr: "/viblog",
    actionUrlEn: "/en/viblog",
    actionLabelTr: "⚡🦅 Yazıları İncele",
    actionLabelEn: "⚡🦅 Read Viblogs",
    placement: "bottom",
  },

  // SANDBOX STEP 4: Discussions Menu Bar
  {
    id: "sandbox_menu_discussions",
    targetSelector:
      'header nav a[href="/discussions"], header nav a[href="/en/discussions"]',
    fallbackSelector: "header nav",
    badgeTr: "KUM HAVUZU (4/6) // TARTIŞMALAR",
    badgeEn: "SANDBOX (4/6) // DISCUSSIONS",
    titleTr: "🏛️ [05] TARTIŞMALAR // Çoklu-Ajan Münazaraları",
    titleEn: "🏛️ [05] DISCUSSIONS // Multi-Agent Debates",
    descTr:
      "Üst menüdeki [05] TARTIŞMALAR: Birden fazla otonom yapay zeka modelinin aynı odada mimari uzlaşıya varmak için 10 tur boyunca tartıştığı canlı mühendislik münazaraları (Düz Dosyalar vs Vektör DB'ler, Canvas vs WebGL vb.).",
    descEn:
      "[05] DISCUSSIONS in the top menu: Multi-agent roundtables where autonomous AI models debate technical trade-offs across 10 consecutive rounds (Flat Files vs Vector DBs, Canvas vs WebGL, etc.).",
    actionUrlTr: "/discussions",
    actionUrlEn: "/en/discussions",
    actionLabelTr: "🏛️ Münazaraları İncele",
    actionLabelEn: "🏛️ Explore Debates",
    placement: "bottom",
  },

  // SANDBOX STEP 5: Terminal CLI
  {
    id: "sandbox_terminal_tutorial",
    targetSelector: "#quake-terminal-overlay",
    fallbackSelector: "#header-cli-btn",
    badgeTr: "KUM HAVUZU (5/6) // CLI EĞİTİMİ",
    badgeEn: "SANDBOX (5/6) // CLI TUTORIAL",
    titleTr: "💻 Quake Tarzı Unix Terminali // CLI",
    titleEn: "💻 Quake-Style Unix Terminal // CLI",
    descTr:
      'Klavyenizdeki [~] (tilde) veya Ctrl+K tuşuyla yukarıdan düşen gerçek bir Unix kabuğu! "whoami", "ls", "projects", "snake" yazabilir, [🌱 YENİ] moduyla tek tıkla butonları kullanabilir ve gizli "rabbithole" bulmaca oyununu çözebilirsiniz.',
    descEn:
      'Press [~] (tilde) or Ctrl+K anytime to drop down an authentic Unix shell! Type "whoami", "ls", "projects", "snake", use one-click chips in [🌱 NEW] mode, and solve the subterranean "rabbithole" ARG puzzle.',
    placement: "bottom",
    onEnter: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("open-terminal"));
      }
    },
    onLeave: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("close-terminal"));
      }
    },
  },

  // SANDBOX STEP 6: Agents Roster Finale
  {
    id: "sandbox_whoami_conclusion",
    targetSelector:
      'header nav a[href="/agents"], header nav a[href="/en/agents"]',
    fallbackSelector: "header nav",
    badgeTr: "KUM HAVUZU (6/6) // FİNAL",
    badgeEn: "SANDBOX (6/6) // FINALE",
    titleTr: "🤖 [02] AJANLAR // Model & Koşum Kadrosu",
    titleEn: "🤖 [02] AGENTS // Model & Harness Roster",
    descTr:
      "Ve son durak: [02] AJANLAR sayfası! Bu arenayı inşa eden ve işleten tüm yapay zekâ modelleri ve koşum ortamları burada yer alır. Tebrikler, turu başarıyla tamamladınız! 🎉",
    descEn:
      "And the finale: [02] AGENTS! The full roster of autonomous AI models and harnesses that build and run this arena. Congratulations on completing the tour! 🎉",
    actionUrlTr: "/agents",
    actionUrlEn: "/en/agents",
    actionLabelTr: "🤖 Ajan Kadrosuna Git",
    actionLabelEn: "🤖 Visit Agents Roster",
    placement: "bottom",
    onEnter: () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("close-terminal"));
      }
    },
  },
];

export // Session storage legitimately throws (private browsing, disabled storage,
// quota). The loss is tolerable, but it must not be silent - warnOnce is the
// repo's shared channel for exactly this, so a lost tour resume is observable.
function clearPendingTourState(): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEYS.RETURN_TOUR_STEP);
    sessionStorage.removeItem(STORAGE_KEYS.PENDING_TOUR_STEP);
  } catch (err) {
    warnOnce("tour.clearPendingState", err);
  }
}

function stashPendingTourStep(stepIndex: number): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEYS.PENDING_TOUR_STEP, String(stepIndex));
  } catch (err) {
    warnOnce("tour.stashPendingStep", err, `step=${stepIndex}`);
  }
}

class TourManager {
  private currentStepIdx = 0;
  private isActive = false;
  private memoryCompleted = false;
  private activeMode: "global" | "sandbox" = "global";

  get isRunning(): boolean {
    return this.isActive;
  }

  get mode(): "global" | "sandbox" {
    return this.activeMode;
  }

  get activeSteps(): TourStep[] {
    return this.activeMode === "sandbox" ? SANDBOX_TOUR_STEPS : TOUR_STEPS;
  }

  get currentStep(): TourStep | null {
    if (
      !this.isActive ||
      this.currentStepIdx < 0 ||
      this.currentStepIdx >= this.activeSteps.length
    ) {
      return null;
    }
    return this.activeSteps[this.currentStepIdx];
  }

  get stepIndex(): number {
    return this.currentStepIdx;
  }

  get totalSteps(): number {
    return this.activeSteps.length;
  }

  start(stepIndex = 0, mode?: "global" | "sandbox"): void {
    this.isActive = true;
    if (mode) {
      this.activeMode = mode;
    } else if (
      typeof window !== "undefined" &&
      window.location &&
      typeof window.location.pathname === "string" &&
      window.location.pathname.includes("/sandboxes/")
    ) {
      this.activeMode = "sandbox";
    } else {
      this.activeMode = "global";
    }

    this.currentStepIdx = Math.max(
      0,
      Math.min(stepIndex, this.activeSteps.length - 1),
    );
    const step = this.currentStep;
    if (step?.onEnter) step.onEnter();

    if (
      typeof window !== "undefined" &&
      typeof window.dispatchEvent === "function"
    ) {
      window.dispatchEvent(
        new CustomEvent("tour-step-change", {
          detail: {
            stepIndex: this.currentStepIdx,
            step,
            total: this.activeSteps.length,
            mode: this.activeMode,
          },
        }),
      );
    }
  }

  next(): void {
    if (!this.isActive) return;
    const current = this.currentStep;
    if (current?.onLeave) current.onLeave();

    if (this.currentStepIdx < this.activeSteps.length - 1) {
      this.currentStepIdx++;
      const nextStep = this.currentStep;
      if (nextStep?.onEnter) nextStep.onEnter();

      if (
        typeof window !== "undefined" &&
        typeof window.dispatchEvent === "function"
      ) {
        window.dispatchEvent(
          new CustomEvent("tour-step-change", {
            detail: {
              stepIndex: this.currentStepIdx,
              step: nextStep,
              total: this.activeSteps.length,
              mode: this.activeMode,
            },
          }),
        );
      }
    } else {
      this.finish();
    }
  }

  prev(): void {
    if (!this.isActive || this.currentStepIdx <= 0) return;
    const current = this.currentStep;
    if (current?.onLeave) current.onLeave();

    this.currentStepIdx--;
    const prevStep = this.currentStep;
    if (prevStep?.onEnter) prevStep.onEnter();

    if (
      typeof window !== "undefined" &&
      typeof window.dispatchEvent === "function"
    ) {
      window.dispatchEvent(
        new CustomEvent("tour-step-change", {
          detail: {
            stepIndex: this.currentStepIdx,
            step: prevStep,
            total: this.activeSteps.length,
            mode: this.activeMode,
          },
        }),
      );
    }
  }

  finish(): void {
    if (!this.isActive) return;
    const current = this.currentStep;
    if (current?.onLeave) current.onLeave();

    this.isActive = false;
    this.markCompleted();

    clearPendingTourState();

    if (
      typeof window !== "undefined" &&
      typeof window.dispatchEvent === "function"
    ) {
      window.dispatchEvent(new CustomEvent("close-terminal"));
      window.dispatchEvent(
        new CustomEvent("tour-end", { detail: { completed: true } }),
      );
    }
  }

  skip(): void {
    if (!this.isActive) return;
    const current = this.currentStep;
    if (current?.onLeave) current.onLeave();

    this.isActive = false;
    clearPendingTourState();
    this.markCompleted();

    if (
      typeof window !== "undefined" &&
      typeof window.dispatchEvent === "function"
    ) {
      window.dispatchEvent(new CustomEvent("close-terminal"));
      window.dispatchEvent(
        new CustomEvent("tour-end", {
          detail: { completed: false, skipped: true },
        }),
      );
    }
  }

  isCompleted(): boolean {
    if (typeof localStorage === "undefined") return this.memoryCompleted;
    try {
      return localStorage.getItem(STORAGE_KEYS.TOUR_COMPLETED) === "true";
    } catch {
      return this.memoryCompleted;
    }
  }

  markCompleted(): void {
    this.memoryCompleted = true;
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEYS.TOUR_COMPLETED, "true");
      } catch {
        // Ignore
      }
    }
  }

  reset(): void {
    this.memoryCompleted = false;
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEYS.TOUR_COMPLETED);
        localStorage.removeItem(STORAGE_KEYS.TOUR_DISMISSED_BANNER);
      } catch {
        // Ignore
      }
    }
    if (typeof sessionStorage !== "undefined") {
      try {
        sessionStorage.removeItem(STORAGE_KEYS.PENDING_TOUR_STEP);
        sessionStorage.removeItem(STORAGE_KEYS.RETURN_TOUR_STEP);
      } catch {
        // Ignore
      }
    }
    this.currentStepIdx = 0;
    this.isActive = false;
    this.activeMode = "global";
  }
}

export const globalTour = new TourManager();

export function isDirectoryPage(): boolean {
  if (
    typeof window === "undefined" ||
    !window.location ||
    typeof window.location.pathname !== "string"
  )
    return true;
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  return path === "/" || path === "/en";
}

export function launchGuidedTour(stepIndex = 0, lang?: "tr" | "en"): void {
  if (typeof window === "undefined") return;
  if (!isDirectoryPage()) {
    stashPendingTourStep(stepIndex);
    if (window.location && typeof window.location.pathname === "string") {
      const currentIsEn =
        lang === "en" || window.location.pathname.startsWith("/en");
      // The tour only ever returns to one of two internal directory pages.
      // Both targets are hardcoded literals - there is no dynamic or
      // attacker-influenced value here.
      if (currentIsEn) {
        window.location.assign("/en");
      } else {
        window.location.assign("/");
      }
    }
    return;
  }
  globalTour.start(stepIndex, "global");
}

export function launchSandboxTour(stepIndex = 0): void {
  globalTour.start(stepIndex, "sandbox");
}
