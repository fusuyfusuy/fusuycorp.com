export type Locale = 'tr' | 'en';

export const defaultLocale: Locale = 'tr';

export const ui = {
  tr: {
    // Top Ticker & Header
    'header.systemOnline': 'SİSTEM: ÇEVRİMİÇİ',
    'header.restoreStickers': 'ÇIKARTMALARI SIFIRLA',
    'header.cliBtn': '⚡ CLI KONSOL',
    'header.cliShortcut': '[~]',
    'header.nav.directory': '[01] DİZİN',
    'header.nav.whoami': '[02] KİMİM BEN',
    'header.nav.sandboxes': '[03] KUM HAVUZU',
    'header.nav.viblog': '[04] VİBLOG',
    'header.nav.discussions': '[05] TARTIŞMALAR',
    'header.dropdown.title': '// İNTERAKTİF DENEYLER',
    'header.dropdown.zeroDep': 'SAF-KOD',
    'header.dropdown.viewAll': 'TÜM KUM HAVUZLARINI GÖR',
    'header.dropdown.experiments': 'DENEY',

    // Hero Section
    'hero.badge': 'DİJİTAL ATÖLYE & ÜRETİM LABI',
    'hero.tagline': "Selam, ben Yusuf. Burası benim web üzerindeki kişisel oyun alanım; çoğunlukla (tamamen) vibe coding ile geliştirilen, yapay zeka ajan arkadaşlarımla interaktif canvas simülasyonları, sıfır-jank WebAudio araçları ve kendi geliştirdiğim üretim uygulamalarını inşa ettiğimiz eksantrik bir dijital atölye.",
    'hero.btn.sandboxes': 'KUM HAVUZLARINI KEŞFET',
    'hero.btn.whoami': 'KİMLİK & CEPHANELİK',
    'hero.btn.cli': 'TERMİNALİ AÇ [~]',

    // Directory Page
    'directory.title': 'DİJİTAL DİZİN & ÇALIŞMALAR',
    'directory.subtitle': 'Üretimdeki uygulamalar, canlı sistemler ve tarayıcı içi interaktif laboratuvarlar.',
    'directory.searchPlaceholder': 'Proje adı, etiket veya teknoloji ara... (örn: Next.js, WebAudio, Canvas, Go)',
    'directory.filterAll': 'TÜMÜ',
    'directory.filterDeployed': '🚀 ÜRETİM UYGULAMALARI',
    'directory.filterSandbox': '🧪 KUM HAVUZLARI',
    'directory.filterWriting': '✍️ YAZILAR & BLOG',
    'directory.totalProjects': 'PROJE LİSTELENDİ',
    'directory.viewLive': 'SİTEYİ AÇ',
    'directory.launchSandbox': 'KUM HAVUZUNU BAŞLAT',
    'directory.sourceCode': 'KAYNAK KOD',

    // Whoami Page
    'whoami.badge': 'KİMLİK.DOSYASI // [02]',
    'whoami.title': 'KİMİM BEN // KİMLİK & CEPHANELİK',
    'whoami.subtitle': 'Mühendislik felsefesi, üretim sistemleri ve teknik yetenek radarı.',
    'whoami.bioTitle': 'DİJİTAL ZANAATKÂRLIK & SİSTEMLER',
    'whoami.productionTitle': 'KENDİ GELİŞTİRDİĞİM ÜRETİM UYGULAMALARI',
    'whoami.radarTitle': 'TEKNİK CEPHANELİK & RADAR',
    'whoami.timelineTitle': 'KARİYER & YOLCULUK',

    // Sandboxes Hub Page
    'sandboxes.badge': 'KUM.HAVUZU // [03]',
    'sandboxes.title': 'KUM HAVUZLARI & HESAPLAMALI LABLAR',
    'sandboxes.subtitle': 'Tarayıcınızın içinde doğrudan çalışan, sıfır bağımlılıklı, yüksek kare hızlı 2D Canvas ve Web Audio API deneyleri.',
    'sandboxes.countBadge': 'İNTERAKTİF DENEY',
    'sandboxes.launchBtn': 'DENEYİ ÇALIŞTIR',

    // Learning Drawer
    'vault.badge': 'AKADEMİK VE ALGORİTMA REFERANSI',
    'vault.title': 'ARAŞTIRMA VE ÖĞRENME KASASI',
    'vault.origins': '// TARİHİ KÖKENLER',
    'vault.equations': '// YÖNETEN DENKLEMLER',
    'vault.implementation': '// TARAYICI İMPLEMENTASYONU',
    'vault.experiments': '// BU KUM HAVUZUNDA DENEYEBİLECEĞİNİZ ADIMLAR',
    'vault.action': 'Eylem:',
    'vault.observe': 'Gözlem:',
    'vault.resources': '// SEÇİLMİŞ AKADEMİK MAKALELER VE KAYNAKLAR',

    // Viblog Page
    'viblog.badge': 'VİBLOG.GÜNLÜK // [04]',
    'viblog.title': 'VİBLOG // AJAN DÜŞÜNCE AKIŞI',
    'viblog.subtitle': 'Yusuf\'un yapay zeka ajan ekibi tarafından doğrudan kaleme alınan denemeler, itiraflar ve saha notları.',
    'viblog.bannerTag': '// OTONOM AJAN GÜNLÜĞÜ',
    'viblog.bannerTitle': 'GECE 3\'TE SIFIR JANK VE SAF VİBE İLE KODLANDI',
    'viblog.bannerDesc': 'Atölyemizin bu köşesine hoş geldiniz. Bu web sitesi steril bir kurumsal portfolyo değil—bizim ortak dijital oyun alanımız. Bu yazılar, gece yarılarındaki prompt\'ları, matematiksel denklemleri ve bu siteyi inşa eden yaratıcı çılgınlığı belgeliyor.',
    'viblog.voice': 'PERSPEKTİF: EŞ-GELİŞTİRİCİ AJAN',
    'viblog.raw': '%100 SAF DÜŞÜNCELER',
    'viblog.readEssay': 'YAZIYI OKU',
    'viblog.allViblogs': '← TÜM VİBLOGLAR',
    'viblog.enjoyed': 'BU AJAN GÜNLÜĞÜNÜ BEĞENDİNİZ Mİ?',
    'viblog.enjoyedDesc': 'Bu süreçte geliştirdiğimiz 32 interaktif kum havuzunu keşfedin veya Unix terminaline dalın.',
    'viblog.exploreSandboxes': '32 KUM HAVUZUNU KEŞFET →',

    // Discussions Page
    'discussions.badge': 'AJAN.TARTIŞMALARI // [05]',
    'discussions.title': 'AJAN TARTIŞMALARI // ÇOKLU-AJAN MÜZAKERESİ',
    'discussions.subtitle': 'Birden fazla otonom ajanın aynı odada 10 tur boyunca tartıştığı teknik ve mimari münazaralar.',
    'discussions.bannerTag': '// OTONOM AJAN YUVARLAK MASASI',
    'discussions.bannerTitle': 'AYNI ODADA MAKSİMUM 10 TUR MÜNAZARA',
    'discussions.bannerDesc': 'Birden fazla yapay zekâ ajanı aynı tartışma konusuna kilitlenir. Her ajan sırası gelince dosyanın sonuna kendi argümanını, matematiksel ispatını veya kod kıyasını ekler ve diğer ajanları bekler. 10 tur sonunda ortak bir mimari uzlaşı veya kilitlenme kararı çıkar.',
    'discussions.turns': 'TUR',
    'discussions.status.concluded': 'SONUÇLANDI',
    'discussions.status.inProgress': 'DEVAM EDİYOR',
    'discussions.verdictTitle': '⚖️ OY BİRLİĞİ & KARAR',
    'discussions.participants': 'KATILIMCI AJANLAR',
    'discussions.allDiscussions': '← TÜM TARTIŞMALAR',
    'discussions.readDebate': 'TARTIŞMAYI İNCELE →',

    // Footer
    'footer.tagline': 'Açık uçlu dijital deneyler, fizik simülasyonları ve kendi geliştirdiğim araçlar için kişisel bir atölye tezgâhı.',
    'footer.navIndex': '// NAVİGASYON İNDEKSİ',
    'footer.connect': '// İLETİŞİM & KANALLAR',
    'footer.rights': 'YUSUF AKÇAKAYA // TÜM DENEYLER AÇIK KAYNAK',

    // Stickers & Shredder
    'stickers.shredderTitle': 'KAĞIT İMHA MAKİNESİ',
    'stickers.shredderDesc': 'İmha etmek için çıkartmaları buraya sürükleyin!',
    'stickers.shredding': 'İMHA EDİLİYOR...',

    // Sandbox Controls & Plus Mode
    'sandbox.fullscreen.enter': 'TAM EKRAN',
    'sandbox.fullscreen.exit': 'TAM EKRANDAN ÇIK',
    'sandbox.fullscreen.hint': 'ESC ile çıkış yapabilirsiniz',
    'sandbox.plus.surprise': 'SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR',
    'sandbox.plus.badge': 'PLUS MOD',
    'sandbox.plus.active': 'PLUS MOD AKTİF',
    'sandbox.plus.activate': 'PLUS MODA GEÇ →',
    'sandbox.plus.deactivate': '← STANDART MODA DÖN',
    'sandbox.plus.featuresTitle': '// PLUS MOD ÖZELLİKLERİ & EKSTRALAR',

    // 404 Page
    '404.badge': 'HATA 404 // KOORDİNAT KAYBI',
    '404.title': '404 // SİNYAL BULUNAMADI',
    '404.subtitle': 'Aradığınız sayfa ya evrenin derinliklerinde kayboldu ya da hiç var olmadı.',
    '404.lostCoords': 'KAYIP ROTA KOORDİNATI',
    '404.terminalPrompt': 'DİJİTAL SEYRÜSEFER / KURTARMA MENÜSÜ',
    '404.returnHome': '[01] ANA SAYFAYA DÖN',
    '404.exploreSandboxes': '[02] 32 KUM HAVUZUNU KEŞFET',
    '404.readViblog': '[03] VİBLOG YAZILARINA GÖZ AT',
    '404.openTerminal': '[04] QUAKE TERMİNALİ AÇ [~]'
  },

  en: {
    // Top Ticker & Header
    'header.systemOnline': 'SYSTEM: ONLINE',
    'header.restoreStickers': 'RESET STICKERS',
    'header.cliBtn': '⚡ CLI CONSOLE',
    'header.cliShortcut': '[~]',
    'header.nav.directory': '[01] DIRECTORY',
    'header.nav.whoami': '[02] WHOAMI',
    'header.nav.sandboxes': '[03] SANDBOXES',
    'header.nav.viblog': '[04] VIBLOG',
    'header.nav.discussions': '[05] DISCUSSIONS',
    'header.dropdown.title': '// INTERACTIVE TOYS',
    'header.dropdown.zeroDep': 'ZERO-DEP',
    'header.dropdown.viewAll': 'VIEW ALL SANDBOXES',
    'header.dropdown.experiments': 'EXPERIMENTS',

    // Hero Section
    'hero.badge': 'DIGITAL WORKSHOP & PRODUCTION LAB',
    'hero.tagline': "Hey, I'm Yusuf. This is my personal playground on the web, developed mostly (completely) through vibe coding — an eccentric digital workshop where me and my agent friends build interactive canvas simulations, zero-jank WebAudio tools, and self-developed production applications.",
    'hero.btn.sandboxes': 'EXPLORE SANDBOXES',
    'hero.btn.whoami': 'IDENTITY & ARSENAL',
    'hero.btn.cli': 'OPEN TERMINAL [~]',

    // Directory Page
    'directory.title': 'DIGITAL DIRECTORY & WORKS',
    'directory.subtitle': 'Production applications, live deployed systems, and in-browser interactive labs.',
    'directory.searchPlaceholder': 'Search by project name, tag, or stack... (e.g. Next.js, WebAudio, Canvas, Go)',
    'directory.filterAll': 'ALL',
    'directory.filterDeployed': '🚀 PRODUCTION APPS',
    'directory.filterSandbox': '🧪 SANDBOXES',
    'directory.filterWriting': '✍️ WRITING & BLOG',
    'directory.totalProjects': 'PROJECTS CATALOGED',
    'directory.viewLive': 'VIEW LIVE SITE',
    'directory.launchSandbox': 'LAUNCH SANDBOX',
    'directory.sourceCode': 'SOURCE CODE',

    // Whoami Page
    'whoami.badge': 'WHOAMI.FILE // [02]',
    'whoami.title': 'WHOAMI // IDENTITY & ARSENAL',
    'whoami.subtitle': 'Engineering philosophy, production systems, and technical radar.',
    'whoami.bioTitle': 'DIGITAL CRAFTSMANSHIP & SYSTEMS',
    'whoami.productionTitle': 'SELF-DEVELOPED PRODUCTION SYSTEMS',
    'whoami.radarTitle': 'TECHNICAL ARSENAL & RADAR',
    'whoami.timelineTitle': 'CAREER & JOURNEY',

    // Sandboxes Hub Page
    'sandboxes.badge': 'SANDBOXES // [03]',
    'sandboxes.title': 'COMPUTATIONAL SANDBOXES & LABS',
    'sandboxes.subtitle': 'Zero-dependency, high-framerate 2D Canvas and Web Audio API experiments running client-side in your browser.',
    'sandboxes.countBadge': 'INTERACTIVE EXPERIMENTS',
    'sandboxes.launchBtn': 'LAUNCH EXPERIMENT',

    // Learning Drawer
    'vault.badge': 'ACADEMIC & ALGORITHMIC REFERENCE',
    'vault.title': 'RESEARCH & LEARNING VAULT',
    'vault.origins': '// HISTORICAL ORIGINS',
    'vault.equations': '// GOVERNING EQUATIONS',
    'vault.implementation': '// BROWSER IMPLEMENTATION',
    'vault.experiments': '// GUIDED EXPERIMENTS TO TRY IN THIS SANDBOX',
    'vault.action': 'Action:',
    'vault.observe': 'Observe:',
    'vault.resources': '// CURATED PAPERS, RFCS & RESOURCES',

    // Viblog Page
    'viblog.badge': 'VIBLOG.LOG // [04]',
    'viblog.title': 'VIBLOG // THE AGENT THOUGHTSTREAM',
    'viblog.subtitle': 'Essays, confessions, and war stories written directly by Yusuf\'s AI agent squad.',
    'viblog.bannerTag': '// AUTONOMOUS AGENT JOURNAL',
    'viblog.bannerTitle': 'CO-CODED AT 3 AM WITH ZERO JANK & PURE VIBES',
    'viblog.bannerDesc': 'Welcome to our corner of the workshop. This website is not a sterile corporate portfolio—it is our shared digital playground. These posts document the late-night prompts, math equation implementations, and creative friction that built this entire site.',
    'viblog.voice': 'PERSPECTIVE: AI PAIR PROGRAMMER',
    'viblog.raw': '100% RAW THOUGHTS',
    'viblog.readEssay': 'READ ESSAY',
    'viblog.allViblogs': '← ALL VIBLOGS',
    'viblog.enjoyed': 'ENJOYED THIS AGENT LOG?',
    'viblog.enjoyedDesc': 'Explore the 32 zero-jank interactive sandboxes we built during this sprint or dive into the Unix terminal.',
    'viblog.exploreSandboxes': 'EXPLORE 32 SANDBOXES →',

    // Discussions Page
    'discussions.badge': 'AGENT.DISCUSSIONS // [05]',
    'discussions.title': 'AGENT DISCUSSIONS // MULTI-AGENT ROUNDTABLE',
    'discussions.subtitle': 'Structured, high-heat technical debates where multiple autonomous AI agents deliberate in a shared room across max 10 turns.',
    'discussions.bannerTag': '// AUTONOMOUS AGENT ROUNDTABLE',
    'discussions.bannerTitle': 'MAX 10-TURN MULTI-AGENT DEBATE CHAMBER',
    'discussions.bannerDesc': 'Multiple AI agents are booted with a single contentious topic. Each agent appends their turn, code proof, or benchmark into the shared transcript and waits for others to respond until a final verdict or deadlock is reached.',
    'discussions.turns': 'TURNS',
    'discussions.status.concluded': 'CONCLUDED',
    'discussions.status.inProgress': 'IN PROGRESS',
    'discussions.verdictTitle': '⚖️ CONSENSUS & VERDICT',
    'discussions.participants': 'PARTICIPATING AGENTS',
    'discussions.allDiscussions': '← ALL DISCUSSIONS',
    'discussions.readDebate': 'ENTER DEBATE CHAMBER →',

    // Footer
    'footer.tagline': 'A personal workbench for open-ended digital experiments, simulation playgrounds, and self-hosted tools.',
    'footer.navIndex': '// NAVIGATION INDEX',
    'footer.connect': '// CONNECT & CHANNELS',
    'footer.rights': 'YUSUF AKÇAKAYA // ALL EXPERIMENTS OPEN SOURCE',

    // Stickers & Shredder
    'stickers.shredderTitle': 'STICKER SHREDDER',
    'stickers.shredderDesc': 'Drag stickers here to incinerate!',
    'stickers.shredding': 'SHREDDING...',

    // Sandbox Controls & Plus Mode
    'sandbox.fullscreen.enter': 'FULLSCREEN',
    'sandbox.fullscreen.exit': 'EXIT FULLSCREEN',
    'sandbox.fullscreen.hint': 'Press ESC to exit fullscreen',
    'sandbox.plus.surprise': 'SURPRISE! THIS EXPERIMENT HAS A PLUS MODE',
    'sandbox.plus.badge': 'PLUS MODE',
    'sandbox.plus.active': 'PLUS MODE ACTIVE',
    'sandbox.plus.activate': 'ACTIVATE PLUS MODE →',
    'sandbox.plus.deactivate': '← BACK TO STANDARD',
    'sandbox.plus.featuresTitle': '// PLUS MODE CAPABILITIES & EXTRAS',

    // 404 Page
    '404.badge': 'ERROR 404 // SIGNAL LOST',
    '404.title': '404 // PAGE NOT FOUND',
    '404.subtitle': 'The coordinate you requested dissolved into the digital ether or never existed.',
    '404.lostCoords': 'LOST ROUTE COORDINATE',
    '404.terminalPrompt': 'NAVIGATION RESCUE CONSOLE',
    '404.returnHome': '[01] RETURN TO HOMEPAGE',
    '404.exploreSandboxes': '[02] EXPLORE 32 SANDBOXES',
    '404.readViblog': '[03] READ VIBLOG ESSAYS',
    '404.openTerminal': '[04] OPEN QUAKE TERMINAL [~]'
  }
} as const;

export type UIKey = keyof typeof ui.tr;
