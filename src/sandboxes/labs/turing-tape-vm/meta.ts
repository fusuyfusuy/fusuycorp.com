/**
 * Bilingual TR/EN metadata, KaTeX formula, historical attributions, Plus Mode config,
 * sensory profile, and Terminal VFS specification for `turing-tape-vm`.
 */

import type { SandboxLearningData } from '../../../data/sandboxResources.ts';
import type { PlusModeConfig } from '../../../data/sandboxPlusModes.ts';
import type { SandboxSensoryProfile, ToyCategory } from '../../../data/sandboxCategories.ts';

export const TURING_SLUG = 'turing-tape-vm' as const;
export const TURING_CATEGORY: ToyCategory = 'automata';

export const TURING_SENSORY_PROFILE: SandboxSensoryProfile = {
  audio: 'interactive',
  motion: 'gentle',
  cognitiveLoad: 'high',
  calmSafe: true,
};

export const TURING_PLUS_CONFIG: PlusModeConfig = {
  slug: TURING_SLUG,
  hasPlus: true,
  unlockThreshold: 300,
  badge: {
    tr: 'SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR',
    en: 'SURPRISE! THIS EXPERIMENT HAS A PLUS MODE',
  },
  title: {
    tr: 'CANLI MEŞGUL KUNDUZ AVCISI // BUSY BEAVER HUNTER',
    en: 'LIVE BUSY BEAVER HUNTER // REAL-TIME RECORD RACER',
  },
  description: {
    tr: '3, 4 ve 5 durumlu rastgele TNF Turing makinelerini saniyede binlerce denemeyle yarıştırın; yeni S(n) adım ve Σ(n) birlik rekorları kırıldığında tek tıkla ana banda yükleyin.',
    en: 'Race thousands of random 3-, 4-, and 5-state TNF Turing machines per second; capture live S(n) shift and Σ(n) productivity record-breakers and load any discovery onto the main tape with one click.',
  },
  features: {
    tr: [
      {
        title: 'Sıfır-GC Canlı Yarış Motoru',
        desc: 'Deterministik PRNG ile TNF-normalleştirilmiş rastgele makineleri önceden ayrılmış TypedArray bantlarda anlık tarar.',
      },
      {
        title: 'Çift Liderlik Tablosu: S(n) & Σ(n)',
        desc: 'En uzun sürede duran (Shift) ve en fazla 1 yazan (Sigma) şampiyonları ayrı ayrı takip eder, son 8 rekoru listeler.',
      },
      {
        title: 'Tek Tıkla Rekor Yükleme',
        desc: 'Avcının bulduğu herhangi bir makineyi anında etkileşimli durum tablosuna ve 2D uzay-zaman diyagramına aktarın.',
      },
    ],
    en: [
      {
        title: 'Zero-GC Live Racing Engine',
        desc: 'Evaluates deterministic PRNG TNF-normalized machines on preallocated TypedArray scratch tapes at 60 FPS.',
      },
      {
        title: 'Dual Leaderboard: S(n) & Σ(n)',
        desc: 'Tracks both longest-running halting machines (Shift) and highest-ones writers (Sigma) with a live record ticker.',
      },
      {
        title: 'One-Click Discovery Load',
        desc: 'Load any newly discovered champion straight into the interactive transition table and 2D space-time diagram.',
      },
    ],
  },
};

export const TURING_LEARNING_EN: SandboxLearningData = {
  id: TURING_SLUG,
  title: 'Universal 1D Turing Machine & Busy Beaver Lab',
  tagline:
    'Deterministic 1D infinite tape VM, bbchallenge TNF compiler, 2D space-time fractal plotter, and BB(5) 47.17M-step warp engine.',
  historicalContext:
    'Introduced by Alan Turing in "On Computable Numbers" (1936) to formalize mechanical computation and prove the undecidability of the Halting Problem. In 1962, Tibor Radó defined the uncomputable Busy Beaver functions Σ(n) and S(n): Lin & Radó solved n=3 (1965), Allen Brady solved n=4 (1983), Heiner Marxen & Jürgen Buntrock discovered the 47,176,870-step BB(5) champion (1990), and the bbchallenge community formally verified BB(5) in Coq (2024).',
  mathFormula:
    '\\delta: Q \\times \\{0,1\\} \\to \\{0,1\\} \\times \\{L,R\\} \\times (Q \\cup \\{H\\}), \\quad S(5)=47{,}176{,}870,\\; \\Sigma(5)=4{,}098',
  algorithmSummary:
    'Executes packed flat TypedArray transition tables on a bounded 65,536-cell Uint8Array tape at ~90M steps/sec. Projects tape slices into an auto-rescaling 2D space-time ring buffer (preserving exact fractal cone geometry from 33 cells up to 16,385+ cells), supports live TNF rule editing and cell toggling, and drives Nyquist-safe WebAudio state sonification.',
  experiments: [
    {
      label: 'BB(5) 47.17M-Step Coq-Verified Warp',
      instruction:
        'Select "BB(5) Champion (47.17M)" and click "WARP TO HALT" (or raise speed to 500k/tick).',
      expectedResult:
        'Watch the iconic triangular BB(5) highway/tree fractal unfold across the 2D space-time diagram before halting at exact step S(5) = 47,176,870 with Σ(5) = 4,098 ones across 12,289 cells.',
    },
    {
      label: 'BB(3) Shift vs Sigma Divergence',
      instruction:
        'Run "BB(3) Shift Champion S(3)=21" step-by-step, then switch to "BB(3) Sigma Champion Σ(3)=6".',
      expectedResult:
        'Observe that n=3 is the first state count where the longest-running machine (21 steps, 5 ones) differs from the most-productive machine (14 steps, 6 ones).',
    },
    {
      label: 'Antihydra BB(6) Open Problem',
      instruction:
        'Load "Antihydra — BB(6) Cryptid", set speed to 25k/tick, and watch the transition hit counter for F0 (---).',
      expectedResult:
        'Antihydra simulates a Collatz-like iteration whose halting status is an open mathematical problem — F0 remains at 0 hits as the space-time cone expands.',
    },
    {
      label: 'Live TNF Rule Surgery',
      instruction:
        'Load "BB(4) Champion", click any transition cell in the state table (e.g. C0 = 1RH) to mutate its write bit, direction, or next state, then reset and run.',
      expectedResult:
        'A single-bit flip in the transition table transforms a 107-step champion into an immediate halter, chaotic bouncer, or infinite glider.',
    },
    {
      label: 'Live Busy Beaver Hunter Race',
      instruction:
        'Unlock and enable "⚡ PLUS" mode, choose 3 or 4 states in the Hunter panel, and start the live race.',
      expectedResult:
        'Watch thousands of random TNF machines race per second; click any record-breaking discovery to inspect its space-time fractal on the main tape.',
      isPlus: true,
    },
  ],
  resources: [
    {
      title: 'On Computable Numbers, with an Application to the Entscheidungsproblem',
      type: 'paper',
      authorOrSource: 'Alan M. Turing (1936)',
      url: 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf',
      description:
        'The foundational 1936 paper introducing the Turing machine and proving the undecidability of the Halting Problem.',
    },
    {
      title: 'On Non-Computable Functions (Busy Beaver Game)',
      type: 'paper',
      authorOrSource: 'Tibor Radó (1962), Bell System Technical Journal',
      url: 'https://en.wikipedia.org/wiki/Busy_beaver',
      description:
        'Original definition of the Busy Beaver productivity Σ(n) and maximum shift S(n) functions.',
    },
    {
      title: 'The Busy Beaver Challenge (BB(5) Coq Formal Proof, 2024)',
      type: 'tool',
      authorOrSource: 'bbchallenge.org Community (2022–2024)',
      url: 'https://bbchallenge.org/',
      description:
        'Collaborative open verification project that formally proved BB(5) = 47,176,870 in Coq and catalogs BB(6) cryptids like Antihydra.',
    },
    {
      title: 'Attacking the Busy Beaver 5',
      type: 'paper',
      authorOrSource: 'Heiner Marxen & Jürgen Buntrock (1990)',
      url: 'http://turbotm.de/~heiner/BB/mabu90.html',
      description:
        'Discovery of the legendary 47,176,870-step 5-state Busy Beaver machine and TNF search techniques.',
    },
  ],
};

export const TURING_LEARNING_TR: SandboxLearningData = {
  id: TURING_SLUG,
  title: 'Evrensel 1D Turing Makinesi & Busy Beaver Lab',
  tagline:
    'Deterministik 1D sonsuz bant VM, bbchallenge TNF derleyici, 2D uzay-zaman fraktal çizici ve BB(5) 47.17M adımlık ışık hızı motoru.',
  historicalContext:
    'Alan Turing tarafından 1936 tarihli "On Computable Numbers" makalesinde mekanik hesaplamayı tanımlamak ve Durma Probleminin karar verilemezliğini kanıtlamak için ortaya konuldu. Tibor Radó 1962\'de hesaplanamaz Meşgul Kunduz (Busy Beaver) fonksiyonları Σ(n) ve S(n)\'i tanımladı: Lin & Radó n=3\'ü (1965), Allen Brady n=4\'ü (1983) çözdü; Heiner Marxen & Jürgen Buntrock 47.176.870 adımlık BB(5) şampiyonunu keşfetti (1990) ve bbchallenge topluluğu BB(5)\'i Coq ile resmen kanıtladı (2024).',
  mathFormula:
    '\\delta: Q \\times \\{0,1\\} \\to \\{0,1\\} \\times \\{L,R\\} \\times (Q \\cup \\{H\\}), \\quad S(5)=47{,}176{,}870,\\; \\Sigma(5)=4{,}098',
  algorithmSummary:
    'Paketli düz TypedArray geçiş tablolarını 65.536 hücrelik sınırlı Uint8Array bantta ~90M adım/sn hızla yürütür. Bant dilimlerini otomatik ölçeklenen 2D uzay-zaman halka tamponuna yansıtarak 33 hücreden 16.385+ hücreye kadar gerçek fraktal koni geometrisini korur; canlı TNF kural düzenleme, bant hücresi tıklama ve Nyquist güvenli WebAudio sonifikasyonu sunar.',
  experiments: [
    {
      label: 'BB(5) 47.17M Adım Coq Onaylı Işık Hızı',
      instruction:
        '"BB(5) Şampiyonu (47.17M)" presetini seçin ve "DURANA KADAR IŞINLA" (WARP) butonuna basın (veya hızı 500k/kare yapın).',
      expectedResult:
        'İkonik üçgen BB(5) otoyol/ağaç fraktalının 2D uzay-zaman diyagramında açılışını ve tam S(5) = 47.176.870. adımda 12.289 hücrede Σ(5) = 4.098 birlikle duruşunu izleyin.',
    },
    {
      label: 'BB(3) Adım ve Birlik Şampiyonu Ayrışması',
      instruction:
        '"BB(3) Adım Şampiyonu S(3)=21" makinesini adım adım izleyin, ardından "BB(3) Birlik Şampiyonu Σ(3)=6" presetine geçin.',
      expectedResult:
        'n=3\'ün en uzun çalışan makine (21 adım, 5 birlik) ile en çok 1 yazan makinenin (14 adım, 6 birlik) ayrıştığı ilk durum sayısı olduğunu görün.',
    },
    {
      label: 'Antihydra BB(6) Açık Problemi',
      instruction:
        '"Antihydra — BB(6) Kriptidi" presetini yükleyin, hızı 25k/kare yapın ve geçiş tablosundaki F0 (---) sayaç hücresini izleyin.',
      expectedResult:
        'Antihydra, durup durmadığı hâlâ bilinmeyen Collatz benzeri bir yineleme çalıştırır; uzay-zaman konisi genişlerken F0 sıfırda kalır.',
    },
    {
      label: 'Canlı TNF Kural Cerrahisi',
      instruction:
        '"BB(4) Şampiyonu"nu yükleyin, durum tablosundaki herhangi bir geçiş hücresine (örn. C0 = 1RH) tıklayıp yazma bitini, yönünü veya hedef durumunu değiştirip sıfırlayın.',
      expectedResult:
        'Geçiş tablosundaki tek bir bit değişikliği 107 adımlık şampiyonu anında duran bir makineye, kaotik zıplayana veya sonsuz planöre dönüştürür.',
    },
    {
      label: 'Canlı Meşgul Kunduz Avcısı Yarışı',
      instruction:
        '"⚡ PLUS" modunu açın, Avcı panelinden 3 veya 4 durum seçin ve canlı yarışı başlatın.',
      expectedResult:
        'Saniyede binlerce rastgele TNF makinesinin yarışmasını izleyin; rekor kıran herhangi bir keşfe tıklayıp uzay-zaman fraktalını ana bantta inceleyin.',
      isPlus: true,
    },
  ],
  resources: [
    {
      title: 'On Computable Numbers, with an Application to the Entscheidungsproblem',
      type: 'paper',
      authorOrSource: 'Alan M. Turing (1936)',
      url: 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf',
      description:
        'Turing makinesini tanımlayan ve Durma Probleminin karar verilemezliğini kanıtlayan 1936 tarihli temel makale.',
    },
    {
      title: 'On Non-Computable Functions (Meşgul Kunduz Oyunu)',
      type: 'paper',
      authorOrSource: 'Tibor Radó (1962), Bell System Technical Journal',
      url: 'https://en.wikipedia.org/wiki/Busy_beaver',
      description:
        'Meşgul Kunduz üretkenlik Σ(n) ve maksimum adım S(n) fonksiyonlarının özgün tanımı.',
    },
    {
      title: 'The Busy Beaver Challenge (BB(5) Coq Resmi Kanıtı, 2024)',
      type: 'tool',
      authorOrSource: 'bbchallenge.org Topluluğu (2022–2024)',
      url: 'https://bbchallenge.org/',
      description:
        'BB(5) = 47.176.870 sonucunu Coq ile resmen kanıtlayan ve Antihydra gibi BB(6) kriptidlerini kataloglayan açık doğrulama projesi.',
    },
    {
      title: 'Attacking the Busy Beaver 5',
      type: 'paper',
      authorOrSource: 'Heiner Marxen & Jürgen Buntrock (1990)',
      url: 'http://turbotm.de/~heiner/BB/mabu90.html',
      description:
        'Efsanevi 47.176.870 adımlık 5 durumlu Meşgul Kunduz makinesinin keşfi ve TNF arama yöntemleri.',
    },
  ],
};

export const TURING_PROJECT_CARD = {
  tr: {
    id: TURING_SLUG,
    title: 'TURING TAPE VM // BUSY BEAVER',
    desc: 'Evrensel 1D Turing makinesi, canlı TNF derleyici, 2D uzay-zaman fraktalı, Coq onaylı BB(5) 47.17M adım motoru ve Plus Mode Avcısı.',
    tags: ['Turing 1936', 'Busy Beaver', 'BB(5) 47.17M', 'Space-Time'],
    href: `/sandboxes/${TURING_SLUG}`,
  },
  en: {
    id: TURING_SLUG,
    title: 'TURING TAPE VM // BUSY BEAVER',
    desc: 'Universal 1D Turing machine, live TNF compiler, 2D space-time fractal plotter, Coq-verified BB(5) 47.17M-step warp engine, and Plus Mode Hunter.',
    tags: ['Turing 1936', 'Busy Beaver', 'BB(5) 47.17M', 'Space-Time'],
    href: `/en/sandboxes/${TURING_SLUG}`,
  },
} as const;

export const TURING_VFS_ENTRIES = {
  tr: {
    filename: 'turing-tape-vm.run',
    content:
      'ROTA: /sandboxes/turing-tape-vm\nAÇIKLAMA: Evrensel 1D Turing Makinesi, canlı bbchallenge TNF editörü, 2D uzay-zaman fraktalı ve BB(5) 47.17M adım Meşgul Kunduz laboratuvarı.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/turing-tape-vm" yazın.',
  },
  en: {
    filename: 'turing-tape-vm.run',
    content:
      'ROUTE: /en/sandboxes/turing-tape-vm\nDESCRIPTION: Universal 1D Turing Machine, live bbchallenge TNF editor, 2D space-time fractal plotter, and BB(5) 47.17M-step Busy Beaver lab.\nLAUNCH: Type "goto /en/sandboxes/turing-tape-vm" to launch in browser.',
  },
} as const;
