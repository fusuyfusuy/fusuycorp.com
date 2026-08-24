import type { ProjectItem } from '../data/projects';
import type { Locale } from './ui';

export const localizedProjects: Record<Locale, ProjectItem[]> = {
  tr: [
    // 1. Daginikmasa.com Blog
    {
      id: "daginikmasa",
      title: "daginikmasa.com",
      subtitle: "El Emeği, Saf Uzun Yazılar & Kişisel Blog",
      description: "Yapay zeka çöpünden ve yüzeysel içeriklerden arındırılmış; sistem mimarisi, mühendislik felsefesi ve derin düşünceler üzerine el emeği uzun yazılar barındıran dijital bahçem.",
      category: "deployed",
      status: "live",
      tags: ["Yazı", "Blog", "NoSlop", "Sistemler", "DijitalBahçe"],
      href: "https://daginikmasa.com",
      isExternal: true,
      badge: "KİŞİSEL BLOG",
      accentColor: "#9d4edd",
      featured: true,
      year: "2026",
      stats: [
        { label: "Biçim", value: "Uzun Yazılar" },
        { label: "Felsefe", value: "El Emeği & Saf" },
        { label: "Odak", value: "Deneme & Teknoloji" }
      ]
    },
    // 2. Hepyeni.net
    {
      id: "hepyeni",
      title: "hepyeni.net",
      subtitle: "Ortaklaşa Medya Öneri, Oylama & Tüketim Takip Platformu",
      description: "Kitap, film, müzik ve podcast kulüpleri için ortaklaşa öneri, deterministik SHA-256 oylama ve tüketim takibi sunan Bun üzerinde Next.js 16 (React 19) ve PocketBase (SQLite/WAL) platformu.",
      category: "deployed",
      status: "live",
      tags: ["Next.js", "Bun", "PocketBase", "SQLite", "MedyaTakip", "React19"],
      href: "https://hepyeni.net",
      repoUrl: "https://github.com/fusuycorp/hepyeni",
      isExternal: true,
      badge: "SOSYAL PLATFORM",
      accentColor: "#ff2a85",
      featured: true,
      year: "2025",
      stats: [
        { label: "Çalışma Ortamı", value: "Bun 1.3" },
        { label: "Veritabanı", value: "PocketBase/WAL" },
        { label: "Sağlayıcılar", value: "TMDB/Spotify/Books" }
      ]
    },
    // 3. Bountools
    {
      id: "bountools",
      title: "bountools.com & boun.cr",
      subtitle: "Üniversite Ders Planlama, Arşiv & Arama Motoru",
      description: "Boğaziçi Üniversitesi öğrencileri için ders arama, çakışma önleyici program oluşturucu ve 100.000+ materyali anında tarayan Meilisearch destekli tam metin akademik arşiv.",
      category: "deployed",
      status: "live",
      tags: ["FastAPI", "Python", "Meilisearch", "Redis", "PostgreSQL", "Docker"],
      href: "https://bountools.com",
      repoUrl: "https://github.com/fusuycorp/boun-archive",
      isExternal: true,
      badge: "CANLI ÜRÜN",
      accentColor: "#00f0ff",
      featured: true,
      year: "2024",
      stats: [
        { label: "İndeks", value: "100k+ Döküman" },
        { label: "Arama Hızı", value: "<10ms P99" },
        { label: "Arka Uç", value: "FastAPI + Meilisearch" }
      ]
    },
    // 4. 3D Filament Finder
    {
      id: "filament-finder",
      title: "filament.bogazici.app",
      subtitle: "Gerçek Zamanlı 3D Filament Fiyat Takip & Karşılaştırma",
      description: "300+ filament markasının anlık fiyat, gramaj, yoğunluk ve renk stok verilerini otomatik kazıyan ve birim gram maliyetini hesaplayan Meilisearch tabanlı fiyat karşılaştırma motoru.",
      category: "deployed",
      status: "live",
      tags: ["Astro", "FastAPI", "Meilisearch", "Python", "WebScraping"],
      href: "https://filament.bogazici.app",
      repoUrl: "https://github.com/fusuycorp/3d-filament-finder",
      isExternal: true,
      badge: "VERİ ANALİZİ",
      accentColor: "#ffe600",
      featured: true,
      year: "2025",
      stats: [
        { label: "Ürün Sayısı", value: "300+ SKU" },
        { label: "Kazıma", value: "Otomatik Cron" },
        { label: "Ön Yüz", value: "Astro SSR" }
      ]
    },
    // 5. Geriden.com
    {
      id: "geriden",
      title: "geriden.com",
      subtitle: "Yakın Tarih & Olay Özeti Bilgi Motoru (Out of the Loop)",
      description: "Son 5-10-20 yılda gerçekleşen, kaçırılmış veya unutulmuş önemli olaylar, gelişmeler ve kültürel dönüm noktaları hakkında bağlamsal bilgi sunan retrospektif bilgi ve özet platformu.",
      category: "deployed",
      status: "live",
      tags: ["Retrospektif", "Tarih", "Olaylar", "BilgiMotoru", "KültürelHafıza"],
      href: "https://geriden.com",
      isExternal: true,
      badge: "BİLGİ MOTORU",
      accentColor: "#10b981",
      featured: true,
      year: "2026",
      stats: [
        { label: "Zaman Dilimi", value: "Son 5-10-20 Yıl" },
        { label: "Konsept", value: "Out of the Loop" },
        { label: "Odak", value: "Bağlamsal Özetler" }
      ]
    },
    // 6. Atlas Bountools
    {
      id: "atlas-bountools",
      title: "atlas.bountools.com",
      subtitle: "YÖK Atlas Üniversite Tercih & Kontenjan İntelijansı",
      description: "Türkiye'deki tüm üniversite taban puanları, başarı sıralamaları ve kontenjan doluluk trendlerini görselleştiren interaktif tercih analiz arayüzü.",
      category: "deployed",
      status: "live",
      tags: ["React", "FastAPI", "DataViz", "Chart.js", "Python"],
      href: "https://atlas.bountools.com",
      isExternal: true,
      badge: "VERİ ATLASI",
      accentColor: "#a855f7",
      featured: true,
      year: "2024",
      stats: [
        { label: "Kapsam", value: "Tüm TR Üniversiteleri" },
        { label: "Veri Kaynağı", value: "YÖK Atlas" },
        { label: "Ön Yüz", value: "React SPA" }
      ]
    },
    // 7. fusuyfusuy/dot-agents
    {
      id: "dot-agents",
      title: "fusuyfusuy/dot-agents",
      subtitle: "Ajan Tabanlı Geliştirme İçin Hazır Araç Seti & Kural Motoru",
      description: "Yapay zeka ajanları ile insan geliştiriciler arasında yüksek hızlı, sıfır jank ve deterministik eş-kodlama iş akışları kuran açık kaynaklı kural ve araç seti.",
      category: "deployed",
      status: "live",
      tags: ["AI-Ajanları", "AçıkKaynak", "GeliştiriciAraçları", "İşAkışı", "CLI", "Otomasyon"],
      href: "https://github.com/fusuyfusuy/dot-agents",
      repoUrl: "https://github.com/fusuyfusuy/dot-agents",
      isExternal: true,
      badge: "AJAN ARAÇLARI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Tür", value: "Ajan Araç Kiti" },
        { label: "Erişim", value: "Açık Kaynak" },
        { label: "Odak", value: "Deterministik İş Akışı" }
      ]
    },

    // --- ALL 20 SANDBOXES (TURKISH) ---
    {
      id: "particle-physics",
      title: "Parçacık Fiziği Laboratuvarı",
      subtitle: "Yerçekimi Kuyuları & Girdap Kuvvetleri",
      description: "3.000 parçacığı Newton-Euler entegrasyonu, çekim kuyuları, itici şok dalgaları ve girdap vektörleriyle gerçek zamanlı simüle eden 2D Canvas fizik laboratuvarı.",
      category: "sandbox",
      status: "live",
      tags: ["Canvas2D", "Fizik", "Matematik", "Euler"],
      href: "/sandboxes/particle-physics",
      isExternal: false,
      badge: "FİZİK OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Parçacık", value: "3.000 Adet" },
        { label: "Kare Hızı", value: "60 FPS Saf Canvas" },
        { label: "Entegrasyon", value: "Newton-Euler" }
      ]
    },
    {
      id: "cellular-automata",
      title: "Hücresel Otomat & Üretken Sanat",
      subtitle: "Conway's Life & Çoklu Kural Evreni",
      description: "Conway's Game of Life, HighLife ve Seeds algoritmalarını destekleyen, toroidal 2D ızgara üzerinde hazır desen damgalama ve renk gradyanları sunan hücresel otomat motoru.",
      category: "sandbox",
      status: "live",
      tags: ["Otomat", "Conway", "ÜretkenSanat", "Canvas2D"],
      href: "/sandboxes/cellular-automata",
      isExternal: false,
      badge: "OTOMAT OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Izgara", value: "120x80 Toroidal" },
        { label: "Kurallar", value: "Life / HighLife / Seeds" },
        { label: "Önbellek", value: "Çift Uint8Array" }
      ]
    },
    {
      id: "boids",
      title: "Boids Sürü Zekâsı",
      subtitle: "Craig Reynolds Yapay Yaşam Simülasyonu",
      description: "Ayrılma, Yönelme ve Bütünleşme otonom yönlendirme kuralları ve avcıdan kaçış mekaniği ile organik kuş sürüsü ve balık okulu simülasyonu.",
      category: "sandbox",
      status: "live",
      tags: ["YapayYaşam", "Boids", "Sürü", "Canvas2D"],
      href: "/sandboxes/boids",
      isExternal: false,
      badge: "SÜRÜ OYUNCAĞI",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Ajanlar", value: "250 Boid" },
        { label: "Kuvvetler", value: "Ayrılma/Uyum/Bütünleşme" },
        { label: "Avcı", value: "Dinamik Kovalama" }
      ]
    },
    {
      id: "chiptune",
      title: "8-Bit Chiptune Adım Tracker",
      subtitle: "WebAudio Polifonik Ritim & QWERTY Piyano",
      description: "16 adımlı çok kanallı polifonik WebAudio ritim sekanslayıcı; pulse/saw/triangle/noise dalga formları, canlı QWERTY klavye ve cyberpunk presetleri.",
      category: "sandbox",
      status: "live",
      tags: ["WebAudio", "Chiptune", "DSP", "Synth"],
      href: "/sandboxes/chiptune",
      isExternal: false,
      badge: "SES OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Kanallar", value: "4 Ses Kanalı" },
        { label: "Adımlar", value: "16 Adım Polifoni" },
        { label: "Ses Motoru", value: "Saf WebAudio DSP" }
      ]
    },
    {
      id: "bytebeat",
      title: "Bytebeat Kod Sentezleyici",
      subtitle: "Tek Satır Matematik Formülü ile 8-Bit Müzik",
      description: "Tek satırlık C ve JavaScript bitwise aritmetik formüllerini gerçek zamanlı ses sinyaline dönüştüren, interaktif osiloskop ve spektrum analizörü içeren bytebeat motoru.",
      category: "sandbox",
      status: "live",
      tags: ["Bytebeat", "WebAudio", "Demoscene", "Matematik"],
      href: "/sandboxes/bytebeat",
      isExternal: false,
      badge: "BYTEBEAT OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Örnekleme", value: "8kHz — 44.1kHz" },
        { label: "Görsel", value: "Canlı Osiloskop" },
        { label: "Derleme", value: "İstemci İçi JIT" }
      ]
    },
    {
      id: "double-pendulum",
      title: "Lagrange Çift Sarkaç",
      subtitle: "Kaos Teorisi & 4. Derece Runge-Kutta",
      description: "Nonlinear diferansiyel hareket denklemlerini RK4 sayısal entegrasyonuyla çözen, 20 sarkaçlık divergent başlangıç farkı görselleştirmesi ve fosforlu ışık izleri sunan kaos simülasyonu.",
      category: "sandbox",
      status: "live",
      tags: ["Kaos", "Fizik", "RK4", "Lagrange"],
      href: "/sandboxes/double-pendulum",
      isExternal: false,
      badge: "KAOS OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Entegratör", value: "4. Derece Runge-Kutta" },
        { label: "Alt Adım", value: "8 Adım / Kare" },
        { label: "Sürü Modu", value: "20 Farklı Yörünge" }
      ]
    },
    {
      id: "euclidean-rhythms",
      title: "Öklid Poliritim Çarkı",
      subtitle: "Bjorklund Dağılım Algoritması ile Dünya Ritimleri",
      description: "Nükleer fizik zamanlama algoritmasını geleneksel dünya müzik ritimlerine dönüştüren, 4 eşmerkezli poliritmik halka sekanslayıcısı ve WebAudio perküsyon sentezi.",
      category: "sandbox",
      status: "live",
      tags: ["Ritim", "Öklid", "WebAudio", "Poliritim"],
      href: "/sandboxes/euclidean-rhythms",
      isExternal: false,
      badge: "RİTİM OYUNCAĞI",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Halkalar", value: "4 Eşmerkezli Kanal" },
        { label: "Algoritma", value: "Bjorklund E(k,n)" },
        { label: "Sentez", value: "Analog Perküsyon" }
      ]
    },
    {
      id: "ascii-cam",
      title: "ASCII Kamera & Video Raycaster",
      subtitle: "60 FPS Monospace & Braille Karakter Dönüştürücü",
      description: "Webcam görüntüsünü ve video sinyalini gerçek zamanlı BT.601 algısal parlaklık filtreleriyle monospace ASCII ve Braille karakter dizilerine dönüştüren video dönüştürücü.",
      category: "sandbox",
      status: "live",
      tags: ["ASCII", "WebRTC", "Kamera", "Retro"],
      href: "/sandboxes/ascii-cam",
      isExternal: false,
      badge: "ASCII OYUNCAĞI",
      accentColor: "#10b981",
      featured: true,
      year: "2026",
      stats: [
        { label: "Kare Hızı", value: "60 FPS İstemci İçi" },
        { label: "Palet", value: "Standart / Braille / Matrix" },
        { label: "Dışa Aktar", value: "Metin Panosuna Kopyala" }
      ]
    },
    {
      id: "fluid-dynamics",
      title: "Euler Akışkanlar Dinamiği",
      subtitle: "Jos Stam Navier-Stokes Hız & Boya Simülasyonu",
      description: "Jos Stam'ın kararlı akışkanlar algoritması ile gerçek zamanlı 2D sıkıştırılamaz Navier-Stokes momentum denklemlerini çözen neon boya girdap mikseri.",
      category: "sandbox",
      status: "live",
      tags: ["Akışkanlar", "NavierStokes", "Fizik", "JosStam"],
      href: "/sandboxes/fluid-dynamics",
      isExternal: false,
      badge: "AKIŞKAN OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Izgara", value: "72x72 Euler" },
        { label: "Çözücü", value: "Yarı-Lagrangian Adveksiyon" },
        { label: "Hafıza", value: "Contiguous Float32Array" }
      ]
    },
    {
      id: "physarum",
      title: "Physarum Cıvık Mantar Kolonisi",
      subtitle: "Biyolojik Taşıma Ağı & Kemotaksi Simülasyonu",
      description: "Tokyo tren ağını optimize eden tek hücreli Physarum polycephalum organizmasından esinlenen, 30.000 sensörlü ajanın besin arayışını modelleyen biyolojik simülasyon.",
      category: "sandbox",
      status: "live",
      tags: ["Biyoloji", "Physarum", "Sürü", "YapayYaşam"],
      href: "/sandboxes/physarum",
      isExternal: false,
      badge: "BİYOLOJİ OYUNCAĞI",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Koloni", value: "30.000 Ajan" },
        { label: "Harita", value: "Kimyasal İzi Difüzyonu" },
        { label: "Optimizasyon", value: "Steiner Ağ Modeli" }
      ]
    },
    {
      id: "sandpile",
      title: "Abelian Kum Yığını Çığı",
      subtitle: "Öz-Örgütlü Kritiklik & Fraktal Çemberler",
      description: "Bak-Tang-Wiesenfeld Abelian kum yığını modelini simüle eden, 1/f güç yasası çığ dağılımları ve kendiliğinden oluşan Apollonian fraktal çemberleri üreten fizik labı.",
      category: "sandbox",
      status: "live",
      tags: ["KumYığını", "Fraktal", "Kritiklik", "Matematik"],
      href: "/sandboxes/sandpile",
      isExternal: false,
      badge: "FRAKTAL OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Lattice", value: "140x140 Izgara" },
        { label: "Çığ Kapasitesi", value: "100.000+ Tane" },
        { label: "Model", value: "Bak-Tang-Wiesenfeld (SOC)" }
      ]
    },
    {
      id: "langtons-ant",
      title: "Langton Karıncası Çoklu Evreni",
      subtitle: "2D Evrensel Turing Makinesi & Özel Kural Derleyicisi",
      description: "Keyfi kural dizilerini (RL, LLRR, LRRRRRLLR) destekleyen, 10.000 adım kaos ardından kendiliğinden otoyol inşa eden 2D evrensel Turing otomatı.",
      category: "sandbox",
      status: "live",
      tags: ["Turing", "Otomat", "Langton", "Matematik"],
      href: "/sandboxes/langtons-ant",
      isExternal: false,
      badge: "TURİNG OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Hesaplama", value: "Turing Bütünlüğü" },
        { label: "Kurallar", value: "Özel Kural Derleyici" },
        { label: "Hız", value: "500 Adım / Kare" }
      ]
    },
    {
      id: "smoothlife",
      title: "SmoothLife Sürekli Otomat",
      subtitle: "Stephan Rafler Sürekli Uzay & Zaman Amip Simülasyonu",
      description: "Conway's Life'ı sürekli uzay ve zamana taşıyan, eşmerkezli dairesel integrallerle canlı amip zarlarını ve kendi kendini onaran yüzücüleri simüle eden hücresel otomat.",
      category: "sandbox",
      status: "live",
      tags: ["SmoothLife", "Amip", "SürekliOtomat", "Matematik"],
      href: "/sandboxes/smoothlife",
      isExternal: false,
      badge: "AMİP OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Uzay", value: "Sürekli 2D Alan" },
        { label: "İntegral", value: "Eşmerkezli Halkalar" },
        { label: "Dinamik", value: "Kendi Kendini Onaran" }
      ]
    },
    {
      id: "softbody-jelly",
      title: "Esnek Jöle & Yay Fiziği",
      subtitle: "Verlet Entegrasyonu & Hooke Elastik Ağı",
      description: "Parçacık yay ağları ve sınır çarpışmaları içeren, fare ile tutulup fırlatılabilen FUSUY harfleri ve geometrik jöle kütleleri sunan 2D elastik fizik motoru.",
      category: "sandbox",
      status: "live",
      tags: ["Verlet", "ElastikFizik", "Jöle", "Yaylar"],
      href: "/sandboxes/softbody-jelly",
      isExternal: false,
      badge: "JÖLE OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Entegratör", value: "Pozisyon Tabanlı Verlet" },
        { label: "Kısıtlar", value: "Hooke Yay Ağı" },
        { label: "Etkileşim", value: "Sürükle & Fırlat" }
      ]
    },
    {
      id: "theremin",
      title: "Optik Delay Teremin",
      subtitle: "Sürekli Mikrotonal Frekans & Bant Yankısı",
      description: "İmleç hareketlerini üstel frekanslara ve rezonans filtrelerine eşleyen, teyp yankı döngüsü ve neon dalga halkaları sunan gestural elektronik enstrüman.",
      category: "sandbox",
      status: "live",
      tags: ["Teremin", "WebAudio", "Mikrotonal", "Delay"],
      href: "/sandboxes/theremin",
      isExternal: false,
      badge: "TEREMİN OYUNCAĞI",
      accentColor: "#a855f7",
      featured: true,
      year: "2026",
      stats: [
        { label: "Ölçekler", value: "Kromatik / Hirajoshi / Pentatonik" },
        { label: "Filtre", value: "Rezonant Alçak Geçiren" },
        { label: "Gecikme", value: "Geri Beslemeli Bant Yankısı" }
      ]
    },
    {
      id: "granular-shredder",
      title: "Granüler Örnek Parçalayıcı",
      subtitle: "Mikro Ses Bulutları & Zaman Genişletme",
      description: "Ses dalgalarını 15ms-250ms mikro taneciklere ayıran, Hanning pencereli zarflar ve stereo yayılma ile eterik ortam bulutları üreten granüler sentezleyici.",
      category: "sandbox",
      status: "live",
      tags: ["Granüler", "WebAudio", "DSP", "Sentezleyici"],
      href: "/sandboxes/granular-shredder",
      isExternal: false,
      badge: "GRANÜLER OYUNCAK",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Tanecik Yoğunluğu", value: "80 Tanecik / Saniye" },
        { label: "Zarf", value: "Hanning Raised-Cosine" },
        { label: "Modülasyon", value: "Stokastik Pitch / Pan" }
      ]
    },
    {
      id: "sdf-raymarcher",
      title: "3D SDF Shader Raymarcher",
      subtitle: "İşaretsel Mesafe Fonksiyonları & WebGL Işın Yürütme",
      description: "Sıfır 3D model ve poligon ile çalışan; tamamen matematiksel mesafe fonksiyonları (SDF) üzerinden küre yürütme ile hesaplanan 3D prosedürel WebGL shader labı.",
      category: "sandbox",
      status: "live",
      tags: ["Raymarching", "SDF", "WebGL", "GLSL", "3D"],
      href: "/sandboxes/sdf-raymarcher",
      isExternal: false,
      badge: "3D-SDF OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Render", value: "Prosedürel WebGL GLSL" },
        { label: "Primitifler", value: "Torus Düğümü / Mandlebulb" },
        { label: "Aydınlatma", value: "Fonksiyon Gradyan Normalleri" }
      ]
    },
    {
      id: "gravity-nbody",
      title: "Relativistik N-Cisim Yerçekimi",
      subtitle: "Yörünge Mekaniği & 3-Cisim Koreografisi",
      description: "Çiftler arası yerçekimi vektörlerini ve Plummer yumuşatmasını hesaplayan, kararlı sekiz şekli 3-cisim koreografisi ve kara delik yığılması sunan orbital simülatör.",
      category: "sandbox",
      status: "live",
      tags: ["Yerçekimi", "Orbital", "NBody", "KaraDelik"],
      href: "/sandboxes/gravity-nbody",
      isExternal: false,
      badge: "YERÇEKİMİ OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Etkileşim", value: "İkili N(N-1)/2 Vektörleri" },
        { label: "Koreografi", value: "Kararlı 3-Cisim Sekiz Şekli" },
        { label: "Tekillik", value: "Kara Delik Yutumu" }
      ]
    },
    {
      id: "modem-telecom",
      title: "V.90 56k Modem & QAM",
      subtitle: "Akustik El Sıkışma & Takımyıldızı",
      description: "Tarihi ITU-T V.90 56k çevirmeli ağ sesli el sıkışma sentezleyicisi, Bell 202 FSK taşıyıcı metin iletimi ve QAM faz dağılım görselleştiricisi.",
      category: "sandbox",
      status: "live",
      tags: ["Telekom", "FSK", "QAM", "WebAudio"],
      href: "/sandboxes/modem-telecom",
      isExternal: false,
      badge: "MODEM OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "El Sıkışma", value: "V.8 / V.34 DSP Sentezi" },
        { label: "Modülasyon", value: "16/64-QAM Takımyıldızı" },
        { label: "Taşıyıcı", value: "Bell 202 FSK (1200/2200Hz)" }
      ]
    },
    {
      id: "barnsley-fern",
      title: "Barnsley Eğrelti Otu & IFS Fraktalları",
      subtitle: "Kaos Oyunu & Afin Dönüşüm Matrisleri",
      description: "Michael Barnsley'in 4 matrisli İterasyonlu Fonksiyon Sistemi (IFS) kaos oyunu simülatörü; saniyede 300.000 nokta ile biyolojik fraktal bitki geometrisi üretir.",
      category: "sandbox",
      status: "live",
      tags: ["Fraktal", "Kaos", "Matematik", "Canvas2D"],
      href: "/sandboxes/barnsley-fern",
      isExternal: false,
      badge: "FRAKTAL OYUNCAĞI",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Verim", value: "300k Nokta / Saniye" },
        { label: "Türler", value: "4 Fraktal Tür" },
        { label: "Model", value: "Afin IFS Olasılıkları" }
      ]
    },
    {
      id: "chladni-plates",
      title: "Akustik Chladni Plakaları",
      subtitle: "2D Harmonik Durgun Dalga Düğüm Çizgileri",
      description: "Ernst Chladni'nin 1787 tarihli titreşen metal levhalar üzerindeki akustik rezonans dalga simülasyonu ve senkronize WebAudio osilatör tonları.",
      category: "sandbox",
      status: "live",
      tags: ["Akustik", "Simatik", "Fizik", "WebAudio"],
      href: "/sandboxes/chladni-plates",
      isExternal: false,
      badge: "SİMATİK OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Kum Taneleri", value: "10.000 Birim" },
        { label: "Harmonikler", value: "N/M Özmodları" },
        { label: "Ses", value: "Senkronize Sinüs" }
      ]
    },
    {
      id: "reaction-diffusion",
      title: "Reaksiyon-Difüzyon Turing Desenleri",
      subtitle: "Gray-Scott Kimyasal Morfogenez",
      description: "Alan Turing'in 1952 kimyasal morfogenez formülü üzerinden hayvan postlarındaki leopar benekleri, zebra çizgileri ve hücre bölünmesini simüle eden kimya labı.",
      category: "sandbox",
      status: "live",
      tags: ["Turing", "Morfogenez", "Biyoloji", "Canvas2D"],
      href: "/sandboxes/reaction-diffusion",
      isExternal: false,
      badge: "TURİNG OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Izgara", value: "160x120" },
        { label: "Kinetik", value: "Nonlinear u·v² Reaksiyon" },
        { label: "Desenler", value: "Benek / Çizgi / Mitoz" }
      ]
    },
    {
      id: "delaunay-voronoi",
      title: "Delaunay & Voronoi Mozaikleme",
      subtitle: "İnteraktif İkili Geometrik Ağ",
      description: "Boş çevreleyen çember kriterini kullanan Bowyer-Watson Delaunay üçgenlemesi ve ikili Dirichlet Voronoi hücre bölünmelerini 60 FPS'te hesaplayan geometri labı.",
      category: "sandbox",
      status: "live",
      tags: ["Geometri", "Voronoi", "Delaunay", "Canvas2D"],
      href: "/sandboxes/delaunay-voronoi",
      isExternal: false,
      badge: "GEOMETRİ OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Algoritma", value: "Bowyer-Watson" },
        { label: "İkili Katman", value: "Delaunay & Voronoi" },
        { label: "Düzeltme", value: "Lloyd Merkezleme" }
      ]
    },
    {
      id: "audio-visualizer-3d",
      title: "3D Ses Şelalesi & Lissajous Skopu",
      subtitle: "3D FFT Spektrum Arazisi & Faz Analizörü",
      description: "Hızlı Fourier Dönüşümü (FFT) ile ses sinyalini frekans spektrumuna ayıran, 3D perspektifte akan şelale arazisi ve stereo Lissajous faz skopu.",
      category: "sandbox",
      status: "live",
      tags: ["Ses3D", "FFT", "Lissajous", "DSP"],
      href: "/sandboxes/audio-visualizer-3d",
      isExternal: false,
      badge: "3D-SES OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "FFT Çözünürlüğü", value: "128 Bant" },
        { label: "Arazi", value: "3D Akan Şelale" },
        { label: "Skop", value: "Lissajous X/Y Fazı" }
      ]
    },
    {
      id: "strange-attractors-3d",
      title: "Garip Çekiciler 3D Faz Manifoldları",
      subtitle: "Kaotik Diferansiyel Faz Uzayları",
      description: "Aizawa, Lorenz, Thomas ve Rössler manifoldları içeren, parçacık hızlarını WebAudio frekanslarına eşleyen 3D kaotik faz uzayı görselleştiricisi.",
      category: "sandbox",
      status: "live",
      tags: ["Kaos", "Çekiciler", "3D", "WebAudio", "Matematik"],
      href: "/sandboxes/strange-attractors-3d",
      isExternal: false,
      badge: "KAOS OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Manifoldlar", value: "Aizawa / Lorenz / Thomas" },
        { label: "Entegratör", value: "2. Derece Runge-Kutta" },
        { label: "Ses", value: "Faz Hızı Sentezi" }
      ]
    },
    {
      id: "befunge-vm",
      title: "Befunge-93 2D Mekânsal VM",
      subtitle: "Kendi Kodunu Değiştiren Izgara Bilgisayar",
      description: "80x25 toroidal ızgara üzerinde 4 yöne hareket eden komut imleci, yığıt metrikleri ve çalışma anında kendi kodunu değiştiren 'p'/'g' bellekli ezoterik sanal makine.",
      category: "sandbox",
      status: "live",
      tags: ["Ezoterik", "SanalMakine", "Befunge", "Hesaplama"],
      href: "/sandboxes/befunge-vm",
      isExternal: false,
      badge: "EZOTERİK OYUNCAK",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Izgara Boyutu", value: "80x25 Torus" },
        { label: "Komut Seti", value: "Befunge-93" },
        { label: "Bellek", value: "Kendi Kodunu Değiştiren" }
      ]
    },
    {
      id: "poincare-hyperbolic",
      title: "Poincaré Hiperbolik Disk",
      subtitle: "Öklid-Dışı Poincaré Mozaikleri",
      description: "Gerçek zamanlı Möbius dönüşümleri ve düzenli {p, q} Schläfli mozaikleri sunan Poincaré konformal disk modeli hiperbolik geometri laboratuvarı.",
      category: "sandbox",
      status: "live",
      tags: ["ÖklidDışı", "Hiperbolik", "Geometri", "Poincare"],
      href: "/sandboxes/poincare-hyperbolic",
      isExternal: false,
      badge: "GEOMETRİ OYUNCAĞI",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Geometri", value: "Hiperbolik H²" },
        { label: "Dönüşüm", value: "Möbius Bükümü" },
        { label: "Mozaikler", value: "{p, q} Schläfli" }
      ]
    },
    {
      id: "quantum-walk",
      title: "Kuantum Yürüyüş & Süperpozisyon",
      subtitle: "Dalga Fonksiyonu Girişimi & Çökmesi",
      description: "Hadamard kuantum para operatörü, O(t) balistik yayılma hızı ve tıklamayla tek bir özdeğere çöken dalga fonksiyonu simülatörü.",
      category: "sandbox",
      status: "live",
      tags: ["Kuantum", "Süperpozisyon", "Girişim", "Fizik"],
      href: "/sandboxes/quantum-walk",
      isExternal: false,
      badge: "KUANTUM OYUNCAĞI",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Izgara", value: "201 Hücre" },
        { label: "Operatör", value: "Hadamard Para" },
        { label: "Gözlem", value: "Dalga Çökmesi" }
      ]
    },
    {
      id: "lsystem-flora",
      title: "L-Sistem Üretken Botaniği",
      subtitle: "Lindenmayer Fraktal Bitki & Rüzgâr",
      description: "Aksiyom yeniden yazım kurallarıyla fraktal bitkiler ve eğriler yetiştiren, rüzgâr fiziği ve harmonik Fibonacci çan sesleri içeren biyolojik gramer labı.",
      category: "sandbox",
      status: "live",
      tags: ["LSistem", "Üretken", "Fraktal", "Botanik", "Gramer"],
      href: "/sandboxes/lsystem-flora",
      isExternal: false,
      badge: "BOTANİK OYUNCAK",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Gramer", value: "Biçimsel Yeniden Yazım" },
        { label: "Fizik", value: "Dinamik Rüzgâr" },
        { label: "Ses", value: "Fibonacci Çanları" }
      ]
    },
    {
      id: "rule110-automata",
      title: "Rule 110 Turing Çarpıştırıcı",
      subtitle: "Wolfram 1D Evrensel Otomata",
      description: "Stephen Wolfram'ın 256 temel kuralı, Rule 110 evrensel Turing hesaplaması, planör çarpışmaları ve eter arka plan filtresi.",
      category: "sandbox",
      status: "live",
      tags: ["HücreselOtomata", "Wolfram", "TuringTam", "Rule110"],
      href: "/sandboxes/rule110-automata",
      isExternal: false,
      badge: "TURING OYUNCAĞI",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Kural Aralığı", value: "0 - 255" },
        { label: "Evrensellik", value: "Rule 110 Turing" },
        { label: "Görseller", value: "Eter Filtresi" }
      ]
    },
    {
      id: "bifurcation-chaos",
      title: "Feigenbaum Çatallanma Ağacı",
      subtitle: "Evrensel Kaos & Sonsuz Yakınlaştırma",
      description: "Lojistik haritanın periyot ikiye katlanma şelalesi, sonsuz derinlikte fraktal zoom, Lyapunov katsayısı ve akor sonifikasyonu.",
      category: "sandbox",
      status: "live",
      tags: ["Kaos", "Çatallanma", "Feigenbaum", "Fraktal"],
      href: "/sandboxes/bifurcation-chaos",
      isExternal: false,
      badge: "KAOS OYUNCAĞI",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Denklem", value: "x = r·x·(1-x)" },
        { label: "Sabit", value: "δ ≈ 4.6692" },
        { label: "Zoom", value: "10¹⁴x Derinlik" }
      ]
    },
    {
      id: "victory-proofer",
      title: "Victory Proofer",
      subtitle: "Kriptografik Zafer Kanıtı Doğrulayıcı",
      description: "Subterranean Easter Egg çözücülerinin HMAC-SHA256 zafer kanıtı jetonlarını matematiksel olarak doğrulayan, resmi zafer sertifikası üreten kriptografik kasa.",
      category: "sandbox",
      status: "live",
      tags: ["HMAC", "SHA256", "Kriptografi", "EasterEgg", "SıfırJank"],
      href: "/sandboxes/victory-proofer",
      isExternal: false,
      badge: "KRİPTO KASA",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Algoritma", value: "HMAC-SHA256" },
        { label: "Entropi", value: "32-bit Nonce" },
        { label: "Hedef", value: "Rabbithole 2" }
      ]
    }
  ],

  en: [
    // 1. Daginikmasa.com Blog
    {
      id: "daginikmasa",
      title: "daginikmasa.com",
      subtitle: "No-Slop Handcrafted Longform Blog",
      description: "An intentional, no-slop digital garden and publishing space dedicated to handcrafted longform essays, systems thinking, and technical reflections.",
      category: "deployed",
      status: "live",
      tags: ["Writing", "Longform", "NoSlop", "Blog", "DigitalGarden"],
      href: "https://daginikmasa.com",
      isExternal: true,
      badge: "PERSONAL BLOG",
      accentColor: "#9d4edd",
      featured: true,
      year: "2026",
      stats: [
        { label: "Format", value: "Longform Posts" },
        { label: "Philosophy", value: "No-Slop Handcrafted" },
        { label: "Focus", value: "Essays & Tech" }
      ]
    },
    // 2. Hepyeni.net
    {
      id: "hepyeni",
      title: "hepyeni.net",
      subtitle: "Collaborative Media Recommendation & Circle Voting Engine",
      description: "Collaborative media recommendation, voting, and consumption tracker for groups (books, movies, music, podcasts) built with Next.js 16 App Router on Bun, React 19, and PocketBase (SQLite/WAL).",
      category: "deployed",
      status: "live",
      tags: ["Next.js", "Bun", "PocketBase", "SQLite", "MediaTracker", "React19"],
      href: "https://hepyeni.net",
      repoUrl: "https://github.com/fusuycorp/hepyeni",
      isExternal: true,
      badge: "SOCIAL PLATFORM",
      accentColor: "#ff2a85",
      featured: true,
      year: "2025",
      stats: [
        { label: "Runtime", value: "Bun 1.3" },
        { label: "Database", value: "PocketBase/WAL" },
        { label: "Providers", value: "TMDB/Spotify/Books" }
      ]
    },
    // 3. Bountools
    {
      id: "bountools",
      title: "bountools.com & boun.cr",
      subtitle: "University Course Search, Archive & Scheduler",
      description: "Academic platform for Boğaziçi University students featuring full-text document archiving across 100k+ materials via Meilisearch and an automated schedule planner.",
      category: "deployed",
      status: "live",
      tags: ["FastAPI", "Python", "Meilisearch", "Redis", "PostgreSQL", "Docker"],
      href: "https://bountools.com",
      repoUrl: "https://github.com/fusuycorp/boun-archive",
      isExternal: true,
      badge: "LIVE PRODUCT",
      accentColor: "#00f0ff",
      featured: true,
      year: "2024",
      stats: [
        { label: "Catalog", value: "100k+ Materials" },
        { label: "Latency", value: "<10ms P99" },
        { label: "Backend", value: "FastAPI + Meilisearch" }
      ]
    },
    // 4. 3D Filament Finder
    {
      id: "filament-finder",
      title: "filament.bogazici.app",
      subtitle: "Real-Time 3D Filament Price & Density Tracker",
      description: "Price tracking, weight density indexer, and cost-per-gram calculator for 300+ 3D printing filament brands with automated scraping pipelines.",
      category: "deployed",
      status: "live",
      tags: ["Astro", "FastAPI", "Meilisearch", "Python", "WebScraping"],
      href: "https://filament.bogazici.app",
      repoUrl: "https://github.com/fusuycorp/3d-filament-finder",
      isExternal: true,
      badge: "DATA INDEXER",
      accentColor: "#ffe600",
      featured: true,
      year: "2025",
      stats: [
        { label: "Coverage", value: "300+ SKUs" },
        { label: "Scraper", value: "Automated Pipeline" },
        { label: "Frontend", value: "Astro SSR" }
      ]
    },
    // 5. Geriden.com
    {
      id: "geriden",
      title: "geriden.com",
      subtitle: "Recent History Context & 'Out of the Loop' Knowledge Base",
      description: "A contextual knowledge engine helping you catch up on missed or forgotten events, cultural shifts, and major developments from the past 5, 10, and 20 years.",
      category: "deployed",
      status: "live",
      tags: ["Retrospective", "History", "OutOfTheLoop", "KnowledgeBase", "CulturalMemory"],
      href: "https://geriden.com",
      isExternal: true,
      badge: "KNOWLEDGE ENGINE",
      accentColor: "#10b981",
      featured: true,
      year: "2026",
      stats: [
        { label: "Timeframe", value: "Past 5-10-20 Years" },
        { label: "Concept", value: "Out of the Loop" },
        { label: "Focus", value: "Contextual Recaps" }
      ]
    },
    // 6. Atlas Bountools
    {
      id: "atlas-bountools",
      title: "atlas.bountools.com",
      subtitle: "YÖK Atlas Academic Admissions Intelligence",
      description: "Interactive analytics suite parsing Turkish higher education admission percentiles, quotas, and historical enrollment trends.",
      category: "deployed",
      status: "live",
      tags: ["React", "FastAPI", "DataViz", "Chart.js", "Python"],
      href: "https://atlas.bountools.com",
      isExternal: true,
      badge: "DATA ATLAS",
      accentColor: "#a855f7",
      featured: true,
      year: "2024",
      stats: [
        { label: "Universities", value: "All Turkish Higher Ed" },
        { label: "Data Source", value: "YÖK Atlas Records" },
        { label: "Client", value: "React SPA" }
      ]
    },
    // 7. fusuyfusuy/dot-agents
    {
      id: "dot-agents",
      title: "fusuyfusuy/dot-agents",
      subtitle: "Public-Ready Tooling & Protocol Suite for Agentic Development",
      description: "Open-source tooling suite, rule engine, and protocol framework standardizing deterministic, high-velocity agentic pair-programming workflows.",
      category: "deployed",
      status: "live",
      tags: ["AI-Agents", "OpenSource", "Tooling", "Workflow", "CLI", "Automation"],
      href: "https://github.com/fusuyfusuy/dot-agents",
      repoUrl: "https://github.com/fusuyfusuy/dot-agents",
      isExternal: true,
      badge: "AGENT TOOLING",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Type", value: "Agent Tooling" },
        { label: "Access", value: "Open Source" },
        { label: "Focus", value: "Deterministic Workflows" }
      ]
    },

    // --- ALL 20 SANDBOXES (ENGLISH) ---
    {
      id: "particle-physics",
      title: "Particle Physics Lab",
      subtitle: "Gravity Wells & Vortex Forces",
      description: "2D Canvas vector kinetic playground with 3,000 particles, Newton-Euler integration, gravity wells, repulsors, and drag friction.",
      category: "sandbox",
      status: "live",
      tags: ["Canvas2D", "Physics", "Math", "Euler"],
      href: "/en/sandboxes/particle-physics",
      isExternal: false,
      badge: "PHYSICS TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Particles", value: "3,000 Units" },
        { label: "Frame Rate", value: "60 FPS Raw Canvas" },
        { label: "Integration", value: "Newton-Euler" }
      ]
    },
    {
      id: "cellular-automata",
      title: "Cellular Automata & Generative Art",
      subtitle: "Conway's Life & Multi-Rule Emergence",
      description: "Toroidal 2D grid cellular automata supporting Conway's Game of Life, HighLife, and Seeds with pattern library and color aging.",
      category: "sandbox",
      status: "live",
      tags: ["Automata", "Conway", "GenerativeArt", "Canvas2D"],
      href: "/en/sandboxes/cellular-automata",
      isExternal: false,
      badge: "AUTOMATA TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grid Size", value: "120x80 Toroidal" },
        { label: "Rulesets", value: "Life / HighLife / Seeds" },
        { label: "Buffering", value: "Double Uint8Array" }
      ]
    },
    {
      id: "boids",
      title: "Boids Swarm Intelligence",
      subtitle: "Craig Reynolds Artificial Life Flocking",
      description: "Autonomous agent simulation demonstrating Separation, Alignment, and Cohesion steering behaviors with dynamic predator avoidance.",
      category: "sandbox",
      status: "live",
      tags: ["ArtificialLife", "Boids", "Flocking", "Canvas2D"],
      href: "/en/sandboxes/boids",
      isExternal: false,
      badge: "SWARM TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Agents", value: "250 Boids" },
        { label: "Behaviors", value: "Sep / Align / Coh" },
        { label: "Predator", value: "Dynamic Chase" }
      ]
    },
    {
      id: "chiptune",
      title: "8-Bit Chiptune Step Tracker",
      subtitle: "WebAudio Polyphonic Sequencer & Piano",
      description: "In-browser 16-step polyphonic WebAudio rhythm sequencer with pulse/saw waveforms, live QWERTY keyboard, and cyberpunk presets.",
      category: "sandbox",
      status: "live",
      tags: ["WebAudio", "Chiptune", "DSP", "Synth"],
      href: "/en/sandboxes/chiptune",
      isExternal: false,
      badge: "AUDIO TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Voices", value: "4 Sound Channels" },
        { label: "Sequence", value: "16-Step Polyphony" },
        { label: "Engine", value: "Native WebAudio DSP" }
      ]
    },
    {
      id: "bytebeat",
      title: "Bytebeat Code Synthesizer",
      subtitle: "One-Line Formula Algorithmic Music",
      description: "One-line C/JS bitwise formula music generator compiling mathematical byte streams into real-time audio with live oscilloscope.",
      category: "sandbox",
      status: "live",
      tags: ["Bytebeat", "WebAudio", "Demoscene", "Math"],
      href: "/en/sandboxes/bytebeat",
      isExternal: false,
      badge: "BYTEBEAT TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Sample Rate", value: "8kHz — 44.1kHz" },
        { label: "Visualizer", value: "Live Oscilloscope" },
        { label: "Compiler", value: "Client-side JIT" }
      ]
    },
    {
      id: "double-pendulum",
      title: "Lagrangian Double Pendulum",
      subtitle: "Chaos Theory & 4th-Order Runge-Kutta",
      description: "Nonlinear coupled motion simulation solved via RK4 sub-stepping with 20-pendulum divergence visualization and phosphorescent trails.",
      category: "sandbox",
      status: "live",
      tags: ["Chaos", "Physics", "RK4", "Lagrange"],
      href: "/en/sandboxes/double-pendulum",
      isExternal: false,
      badge: "CHAOS TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Integrator", value: "4th-Order Runge-Kutta" },
        { label: "Sub-Steps", value: "8 Sub-Steps / Frame" },
        { label: "Swarm", value: "20 Divergent Orbits" }
      ]
    },
    {
      id: "euclidean-rhythms",
      title: "Euclidean Polyrhythm Wheel",
      subtitle: "Bjorklund Distribution of World Rhythms",
      description: "Nuclear physics timing algorithm generating traditional world musical polyrhythms across 4 concentric tracks with WebAudio percussion.",
      category: "sandbox",
      status: "live",
      tags: ["Polyrhythm", "Euclidean", "WebAudio", "MusicTheory"],
      href: "/en/sandboxes/euclidean-rhythms",
      isExternal: false,
      badge: "RHYTHM TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Tracks", value: "4 Concentric Rings" },
        { label: "Algorithm", value: "Bjorklund E(k,n)" },
        { label: "Synthesis", value: "Analog Drum Voices" }
      ]
    },
    {
      id: "ascii-cam",
      title: "ASCII Webcam Raycaster",
      subtitle: "60 FPS Monospace & Braille Rasterizer",
      description: "Real-time webcam and video stream converter mapping BT.601 perceptual luminance to monospace ASCII and Braille glyph arrays.",
      category: "sandbox",
      status: "live",
      tags: ["ASCII", "WebRTC", "Webcam", "Retro"],
      href: "/en/sandboxes/ascii-cam",
      isExternal: false,
      badge: "ASCII TOY",
      accentColor: "#10b981",
      featured: true,
      year: "2026",
      stats: [
        { label: "Framerate", value: "60 FPS In-Browser" },
        { label: "Palettes", value: "Standard / Braille / Matrix" },
        { label: "Export", value: "Copy Text to Clipboard" }
      ]
    },
    {
      id: "fluid-dynamics",
      title: "Eulerian Fluid Dynamics",
      subtitle: "Jos Stam Navier-Stokes Velocity & Dye Solver",
      description: "Real-time 2D incompressible Navier-Stokes fluid velocity grid simulation with semi-Lagrangian advection and neon dye mixing.",
      category: "sandbox",
      status: "live",
      tags: ["Fluids", "NavierStokes", "Physics", "JosStam"],
      href: "/en/sandboxes/fluid-dynamics",
      isExternal: false,
      badge: "FLUID TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grid", value: "72x72 Eulerian" },
        { label: "Solver", value: "Semi-Lagrangian Advection" },
        { label: "Memory", value: "Contiguous Float32Array" }
      ]
    },
    {
      id: "physarum",
      title: "Physarum Slime Mold Colony",
      subtitle: "Chemotaxis & Transport Network Emergence",
      description: "Biological transport network emergence simulation modeling 30,000 chemo-attractant foraging agents inspired by Physarum polycephalum.",
      category: "sandbox",
      status: "live",
      tags: ["Physarum", "SlimeMold", "Swarm", "Emergence"],
      href: "/en/sandboxes/physarum",
      isExternal: false,
      badge: "BIO TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Colony", value: "30,000 Agents" },
        { label: "Trail Map", value: "Chemo Diffuse / Decay" },
        { label: "Optimization", value: "Steiner Tree Routing" }
      ]
    },
    {
      id: "sandpile",
      title: "Abelian Sandpile Avalanche",
      subtitle: "Self-Organized Criticality & Fractal Gaskets",
      description: "Bak-Tang-Wiesenfeld Abelian sandpile model showing self-organized criticality (SOC) and spontaneous Apollonian fractal formation.",
      category: "sandbox",
      status: "live",
      tags: ["Sandpile", "Fractal", "Criticality", "Math"],
      href: "/en/sandboxes/sandpile",
      isExternal: false,
      badge: "FRACTAL TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Lattice", value: "140x140 Grid" },
        { label: "Avalanche Cap", value: "100k+ Grains" },
        { label: "Model", value: "Bak-Tang-Wiesenfeld (SOC)" }
      ]
    },
    {
      id: "langtons-ant",
      title: "Langton's Ant Multiverse",
      subtitle: "2D Universal Turing Machine & Rule Compiler",
      description: "2D universal Turing machine automaton simulation supporting generalized multi-state rule strings (RL, LLRR, LRRRRRLLR) and highway builders.",
      category: "sandbox",
      status: "live",
      tags: ["Turing", "Automata", "Langton", "Math"],
      href: "/en/sandboxes/langtons-ant",
      isExternal: false,
      badge: "TURING TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Computation", value: "Turing Complete" },
        { label: "Rules", value: "Custom String Parser" },
        { label: "Speed", value: "500 Steps / Frame" }
      ]
    },
    {
      id: "smoothlife",
      title: "SmoothLife Continuous Automata",
      subtitle: "Stephan Rafler Continuous Space & Time Amoeba",
      description: "Stephan Rafler's continuous 2D cellular automata modeling organic amoeba-like membranes and self-organizing gliders via concentric integrals.",
      category: "sandbox",
      status: "live",
      tags: ["SmoothLife", "Amoeba", "Continuous", "Math"],
      href: "/en/sandboxes/smoothlife",
      isExternal: false,
      badge: "AMOEBA TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Domain", value: "Continuous 2D Field" },
        { label: "Integrals", value: "Concentric Rings" },
        { label: "Dynamics", value: "Self-Healing Membranes" }
      ]
    },
    {
      id: "softbody-jelly",
      title: "Soft-Body Jelly Mesh Physics",
      subtitle: "Verlet Integration & Hooke's Elastic Lattice",
      description: "Interactive 2D deformable soft-body elastic mesh physics simulation with Verlet numerical integration and grabbable flingable FUSUY letters.",
      category: "sandbox",
      status: "live",
      tags: ["Verlet", "Softbody", "Jelly", "Springs"],
      href: "/en/sandboxes/softbody-jelly",
      isExternal: false,
      badge: "JELLY TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Integrator", value: "Position-Based Verlet" },
        { label: "Constraints", value: "Hooke's Spring Lattice" },
        { label: "Interaction", value: "Grab & Fling Mesh" }
      ]
    },
    {
      id: "theremin",
      title: "Optical Delay Theremin",
      subtitle: "Continuous Microtonal Pitch & Tape Echo",
      description: "Continuous pitch and filter frequency synthesizer with pointer velocity feedback delay and haunting microtonal scales.",
      category: "sandbox",
      status: "live",
      tags: ["Theremin", "WebAudio", "Microtonal", "Delay"],
      href: "/en/sandboxes/theremin",
      isExternal: false,
      badge: "THEREMIN TOY",
      accentColor: "#a855f7",
      featured: true,
      year: "2026",
      stats: [
        { label: "Scales", value: "Chromatic / Hirajoshi / Pentatonic" },
        { label: "Filter", value: "Resonant Low-Pass" },
        { label: "Echo", value: "Feedback Tape Delay" }
      ]
    },
    {
      id: "granular-shredder",
      title: "Granular Audio Sample Shredder",
      subtitle: "Micro-Grain Clouds & Time Stretching",
      description: "Granular sound synthesis sandbox slicing audio buffers into 15ms-250ms micro-grains with Hanning window envelopes and pitch spray.",
      category: "sandbox",
      status: "live",
      tags: ["Granular", "WebAudio", "DSP", "Synthesizer"],
      href: "/en/sandboxes/granular-shredder",
      isExternal: false,
      badge: "GRANULAR TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grain Density", value: "80 Grains / Sec" },
        { label: "Window", value: "Hanning Raised-Cosine" },
        { label: "Modulation", value: "Stochastic Pitch/Pan" }
      ]
    },
    {
      id: "sdf-raymarcher",
      title: "3D SDF Shader Raymarcher",
      subtitle: "Signed Distance Functions & Sphere Tracing in WebGL",
      description: "Mathematical 3D procedural shader playground evaluating Signed Distance Functions (SDF) in WebGL with zero 3D models or polygons.",
      category: "sandbox",
      status: "live",
      tags: ["Raymarching", "SDF", "WebGL", "GLSL", "3D"],
      href: "/en/sandboxes/sdf-raymarcher",
      isExternal: false,
      badge: "3D-SDF TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Rendering", value: "Procedural WebGL GLSL" },
        { label: "Primitives", value: "Torus Knot / Mandelbulb" },
        { label: "Lighting", value: "Gradient Surface Normals" }
      ]
    },
    {
      id: "gravity-nbody",
      title: "Relativistic N-Body Gravity",
      subtitle: "Orbital Mechanics & Figure-8 Choreography",
      description: "Gravitational orbital mechanics and chaotic N-body simulation featuring black hole accretion and stable 3-body choreography.",
      category: "sandbox",
      status: "live",
      tags: ["Gravity", "Orbital", "NBody", "BlackHole"],
      href: "/en/sandboxes/gravity-nbody",
      isExternal: false,
      badge: "GRAVITY TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Forces", value: "Pairwise N(N-1)/2 Vectors" },
        { label: "Choreography", value: "Figure-8 Stable Orbit" },
        { label: "Singularity", value: "Black Hole Ingestion" }
      ]
    },
    {
      id: "modem-telecom",
      title: "V.90 56k Modem & QAM",
      subtitle: "Acoustic Handshake & Constellation",
      description: "Historical ITU-T V.90 56k dial-up audio handshake synthesizer, Bell 202 FSK carrier text transmitter, and QAM phase scatter visualizer.",
      category: "sandbox",
      status: "live",
      tags: ["Telecom", "FSK", "QAM", "WebAudio"],
      href: "/en/sandboxes/modem-telecom",
      isExternal: false,
      badge: "MODEM TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Handshake", value: "V.8 / V.34 DSP SFS" },
        { label: "Constellation", value: "16/64-QAM Phase Scope" },
        { label: "Carrier", value: "Bell 202 FSK (1200/2200Hz)" }
      ]
    },
    {
      id: "barnsley-fern",
      title: "Barnsley Fern & IFS Fractals",
      subtitle: "Chaos Game & Affine Transformations",
      description: "Michael Barnsley's 4-matrix Iterated Function System chaos game simulator rendering biological self-similar fractal flora in real-time.",
      category: "sandbox",
      status: "live",
      tags: ["Fractals", "Chaos", "Math", "Canvas2D"],
      href: "/en/sandboxes/barnsley-fern",
      isExternal: false,
      badge: "FRACTAL TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Throughput", value: "300k pts/sec" },
        { label: "Flora", value: "4 Species" },
        { label: "Model", value: "Affine IFS" }
      ]
    },
    {
      id: "chladni-plates",
      title: "Acoustic Chladni Plates",
      subtitle: "2D Harmonic Nodal Line Cymatics",
      description: "Ernst Chladni's 1787 acoustic standing wave resonance simulation on vibrating metal plates with synchronized WebAudio oscillator tones.",
      category: "sandbox",
      status: "live",
      tags: ["Acoustics", "Cymatics", "Physics", "WebAudio"],
      href: "/en/sandboxes/chladni-plates",
      isExternal: false,
      badge: "CYMATIC TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Sand Grains", value: "10,000 Units" },
        { label: "Harmonics", value: "N/M Eigenmodes" },
        { label: "Audio", value: "Sine Sync" }
      ]
    },
    {
      id: "reaction-diffusion",
      title: "Reaction-Diffusion Turing Patterns",
      subtitle: "Gray-Scott Chemical Morphogenesis",
      description: "Alan Turing's 1952 mathematical formulation for biological pattern formation simulating animal coat spots, zebra stripes, and mitosis.",
      category: "sandbox",
      status: "live",
      tags: ["Turing", "Morphogenesis", "Biology", "Canvas2D"],
      href: "/en/sandboxes/reaction-diffusion",
      isExternal: false,
      badge: "TURING TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grid Size", value: "160x120" },
        { label: "Kinetics", value: "Nonlinear u·v²" },
        { label: "Patterns", value: "Spots/Stripes/Mitosis" }
      ]
    },
    {
      id: "delaunay-voronoi",
      title: "Delaunay & Voronoi Tessellation",
      subtitle: "Interactive Dual Geometric Mesh",
      description: "Computational geometry sandbox computing Bowyer-Watson Delaunay triangulations and dual Dirichlet Voronoi cell partitions at 60 FPS.",
      category: "sandbox",
      status: "live",
      tags: ["Geometry", "Voronoi", "Delaunay", "Canvas2D"],
      href: "/en/sandboxes/delaunay-voronoi",
      isExternal: false,
      badge: "GEOMETRY TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Algorithm", value: "Bowyer-Watson" },
        { label: "Dual Layer", value: "Delaunay/Voronoi" },
        { label: "Relaxation", value: "Lloyd Centroids" }
      ]
    },
    {
      id: "audio-visualizer-3d",
      title: "3D Audio Waterfall & Lissajous Scope",
      subtitle: "3D FFT Spectrum Terrain & Phase",
      description: "Real-time 3D Fast Fourier Transform (FFT) waterfall spectrum terrain visualizer and stereo Lissajous phase oscilloscope with synth generators.",
      category: "sandbox",
      status: "live",
      tags: ["Audio3D", "FFT", "Lissajous", "DSP"],
      href: "/en/sandboxes/audio-visualizer-3d",
      isExternal: false,
      badge: "3D-AUDIO TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "FFT Resolution", value: "128 Bins" },
        { label: "Terrain", value: "3D Waterfall" },
        { label: "Scope", value: "Lissajous X/Y" }
      ]
    },
    {
      id: "strange-attractors-3d",
      title: "Strange Attractors 3D Manifolds",
      subtitle: "Chaotic Differential Phase Spaces",
      description: "Interactive continuous non-linear differential flow visualizer with Aizawa, Lorenz, Thomas, and Rössler manifolds and Lyapunov audio sonification.",
      category: "sandbox",
      status: "live",
      tags: ["Chaos", "Attractors", "3D", "WebAudio", "Math"],
      href: "/en/sandboxes/strange-attractors-3d",
      isExternal: false,
      badge: "CHAOS TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Manifolds", value: "Aizawa/Lorenz/Thomas" },
        { label: "Integration", value: "Runge-Kutta 2" },
        { label: "Audio", value: "Velocity Synth" }
      ]
    },
    {
      id: "befunge-vm",
      title: "Befunge-93 2D Spatial VM",
      subtitle: "Self-Modifying Grid Computer",
      description: "A 2D esoteric programming virtual machine on an 80x25 toroidal grid with instruction pointer routing, stack metrics, and live self-modification.",
      category: "sandbox",
      status: "live",
      tags: ["Esolang", "VirtualMachine", "Befunge", "Computing"],
      href: "/en/sandboxes/befunge-vm",
      isExternal: false,
      badge: "ESOLANG TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grid Size", value: "80x25 Torus" },
        { label: "Instruction Set", value: "Befunge-93" },
        { label: "Memory", value: "Self-Modifying" }
      ]
    },
    {
      id: "poincare-hyperbolic",
      title: "Poincaré Hyperbolic Disk",
      subtitle: "Non-Euclidean Poincaré Tesselations",
      description: "Interactive hyperbolic geometry in the Poincaré conformal disk model with real-time Möbius transformations and regular {p, q} Schläfli tilings.",
      category: "sandbox",
      status: "live",
      tags: ["NonEuclidean", "Hyperbolic", "Geometry", "Poincare"],
      href: "/en/sandboxes/poincare-hyperbolic",
      isExternal: false,
      badge: "GEOMETRY TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Geometry", value: "Hyperbolic H²" },
        { label: "Transform", value: "Möbius Warp" },
        { label: "Tilings", value: "{p, q} Schläfli" }
      ]
    },
    {
      id: "quantum-walk",
      title: "Quantum Walk & Superposition",
      subtitle: "Wavefunction Interference & Collapse",
      description: "Discrete-time quantum random walk with Hadamard coin operator, ballistic O(t) speedup, and click-to-measure wavefunction collapse.",
      category: "sandbox",
      status: "live",
      tags: ["Quantum", "Superposition", "Interference", "Physics"],
      href: "/en/sandboxes/quantum-walk",
      isExternal: false,
      badge: "QUANTUM TOY",
      accentColor: "#00f0ff",
      featured: true,
      year: "2026",
      stats: [
        { label: "Lattice Size", value: "201 Sites" },
        { label: "Operator", value: "Hadamard Coin" },
        { label: "Observation", value: "Wave Collapse" }
      ]
    },
    {
      id: "lsystem-flora",
      title: "L-System Generative Flora",
      subtitle: "Lindenmayer Botany & Grammar",
      description: "Formal rewriting string grammars simulating fractal plants, dragon curves, and botanical growth with wind dynamics and harmonic Fibonacci chimes.",
      category: "sandbox",
      status: "live",
      tags: ["LSystem", "Generative", "Fractals", "Botany", "Grammar"],
      href: "/en/sandboxes/lsystem-flora",
      isExternal: false,
      badge: "BOTANY TOY",
      accentColor: "#a3e635",
      featured: true,
      year: "2026",
      stats: [
        { label: "Grammar", value: "Formal Rewrite" },
        { label: "Physics", value: "Dynamic Wind" },
        { label: "Audio", value: "Fibonacci Chimes" }
      ]
    },
    {
      id: "rule110-automata",
      title: "Rule 110 Turing Collider",
      subtitle: "Wolfram 1D Elementary Automata",
      description: "Stephen Wolfram's 256 elementary cellular automata with Rule 110 universal Turing computation, glider collisions, and background ether filtering.",
      category: "sandbox",
      status: "live",
      tags: ["CellularAutomata", "Wolfram", "TuringComplete", "Rule110"],
      href: "/en/sandboxes/rule110-automata",
      isExternal: false,
      badge: "TURING TOY",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Rule Range", value: "0 - 255" },
        { label: "Universality", value: "Rule 110 Turing" },
        { label: "Visuals", value: "Ether Filter" }
      ]
    },
    {
      id: "bifurcation-chaos",
      title: "Feigenbaum Bifurcation Tree",
      subtitle: "Universal Chaos & Infinite Zoom",
      description: "The Logistic map period-doubling bifurcation cascade to deterministic chaos with infinite zoom, Lyapunov exponent overlay, and chord sonification.",
      category: "sandbox",
      status: "live",
      tags: ["Chaos", "Bifurcation", "Feigenbaum", "Fractals"],
      href: "/en/sandboxes/bifurcation-chaos",
      isExternal: false,
      badge: "CHAOS TOY",
      accentColor: "#ff2a85",
      featured: true,
      year: "2026",
      stats: [
        { label: "Equation", value: "x = r·x·(1-x)" },
        { label: "Constant", value: "δ ≈ 4.6692" },
        { label: "Zoom", value: "10¹⁴x Deep" }
      ]
    },
    {
      id: "victory-proofer",
      title: "Victory Proofer",
      subtitle: "Cryptographic Proof-of-Victory Verifier",
      description: "HMAC-SHA256 mathematical proof verifier for subterranean Easter Egg solvers, unlocking certified victory certificates and quantum matrix streamers.",
      category: "sandbox",
      status: "live",
      tags: ["HMAC", "SHA256", "Cryptography", "EasterEgg", "ZeroJank"],
      href: "/en/sandboxes/victory-proofer",
      isExternal: false,
      badge: "CRYPTO VAULT",
      accentColor: "#ffe600",
      featured: true,
      year: "2026",
      stats: [
        { label: "Algorithm", value: "HMAC-SHA256" },
        { label: "Entropy", value: "32-bit Nonce" },
        { label: "Target", value: "Rabbithole 2" }
      ]
    }
  ]
};
