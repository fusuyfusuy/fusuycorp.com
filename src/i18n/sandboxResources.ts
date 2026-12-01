import type { SandboxLearningData } from "../data/sandboxResources.ts";
import { sandboxResources as enResources } from "../data/sandboxResources.ts";
import { TURING_LEARNING_TR } from "../sandboxes/labs/turing-tape-vm/meta.ts";
import type { Locale } from "./ui.ts";

export const trSandboxResources: Record<string, SandboxLearningData> = {
  "particle-physics": {
    id: "particle-physics",
    title: "Parçacık Fiziği & Vektör Kinetiği",
    tagline:
      "Newton kinetiği, Euler entegrasyonu ve radyal ters kare yerçekimi kuyuları.",
    historicalContext:
      "Isaac Newton'un 1687 tarihli 'Philosophiae Naturalis Principia Mathematica' eserinde formüle edilen klasik parçacık mekaniği, net dış kuvvet vektörlerine maruz kalan ayrık kütle noktalarını modeller.",
    mathFormula: "F = m · a = G · (m₁ · m₂) / r² - γ · v",
    algorithmSummary:
      "Açık Euler sayısal entegrasyonuyla 10.000'e kadar ayrık kütle noktasını simüle eder. Kuvvetler arasında ters kare kütleçekim kuyuları, dikey dönel girdap vektörleri, doğrusal sürtünme sönümlemesi (γ, F = m·a = G·m₁·m₂/r² − γ·v formülündeki kare başına sönümleme katsayısıdır) ve 5 ayrı rölativistik/kuantum/plazma rejimi yer alır.",
    experiments: [
      {
        label: "Girdap Yörünge Dengesi",
        instruction:
          "'🌀 GİRDAP' modunu seçin, 'KOZMOS' presetine basın ve tuval merkezinde fareyi basılı tutun.",
        expectedResult:
          "Parçacıklar açısal momentum kazanarak galaktik bir yığılma sarmalına kilitlenir.",
      },
      {
        label: "Kinetik Süpernova Dağılımı",
        instruction:
          "'💥 İTİCİ' modunu seçin, yerçekimi kuvvetini 3.5x yapın ve 'SÜPERNOVA' presetine tıklayın.",
        expectedResult:
          "Yüksek hızlı kinetik şok dalgalarının tuval sınırlarından yansıyarak sönümlenmesini izleyin.",
      },
      {
        label: "Relativistik Kerr Kutup Jetleri",
        instruction:
          "'⚡ PLUS' modunda '🌌 KERR JETLERİ'ni seçin ve '⚡ PULSAR' presetine tıklayın.",
        expectedResult:
          "Ergosfere giren parçacıkların çerçeve sürüklenmesine uğrayıp dik kutup eksenlerinden 0.99c hızında fışkıran plazma jetlerine dönüştüğünü gözlemleyin.",
        isPlus: true,
      },
      {
        label: "Kuantum Koral Özvektörleri",
        instruction:
          "'⚡ PLUS' modunda '🌊 PİLOT DALGA' rejimine geçin ve '⭕ KORAL' presetine tıklayın.",
        expectedResult:
          "2D hiperbolik dalga alanı üzerinde sörf yapan damlacıkların dairesel sınırda kuantize Bessel halkalarına kendiliğinden dizilişini izleyin.",
        isPlus: true,
      },
      {
        label: "Tokamak Manyetik Kıskacı & Füzyon",
        instruction:
          "'⚡ PLUS' modunda '⚡ TOKAMAK' rejimine geçin ve '💥 FÜZYON' presetine tıklayın.",
        expectedResult:
          "Zıt yüklü iyon ve elektronların Lorentz sarmal yörüngelerinde dönerek çarpışmalarda mikro-füzyon ışınım parlamaları saçtığını gözlemleyin.",
        isPlus: true,
      },
      {
        label: "3 Cisimli Galaksi Çarpışması & Gelgit Kuyrukları",
        instruction:
          "'⚡ PLUS' modunda '🌀 MERGER' rejimine geçin ve '🌌 ANTENNAE' veya '🎯 ÇARKIFELEK' presetini seçin.",
        expectedResult:
          "Üç süper kütleli galaktik çekirdeğin karşılıklı yerçekimsel sapan etkisiyle 10.000 yıldız parçacığını devasa gelgit köprülerine savuruşunu izleyin.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Nature of Code: Parçacık Sistemleri",
        type: "book",
        authorOrSource: "Daniel Shiffman",
        url: "https://natureofcode.com/particles/",
        description:
          "Kuvvet güdümlü parçacık sistemleri ve kinetik davranışları programlama rehberi.",
      },
      {
        title: "Sayısal Entegrasyon Temelleri (Verlet vs Euler)",
        type: "article",
        authorOrSource: "Glenn Fiedler (Gaffer on Games)",
        url: "https://gafferongames.com/post/integration_basics/",
        description:
          "Oyun fiziğinde sayısal kararlılık ve simplektik zaman entegrasyonu incelemesi.",
      },
    ],
  },
  "cellular-automata": {
    id: "cellular-automata",
    title: "Hücresel Otomat & Üretken Beliriş",
    tagline:
      "Conway'in Hayat Oyunu, HighLife, Seeds ve 2D toroidal ızgara durum geçişleri.",
    historicalContext:
      "1970 yılında İngiliz matematikçi John Horton Conway tarafından geliştirilen ve Martin Gardner tarafından Scientific American'da popülerleştirilen model, evrensel hesaplamanın (Turing tamlığı) sadece 4 yerel kuraldan doğabileceğini kanıtlamıştır.",
    mathFormula:
      "S_{t+1}(x, y) = f\\left(\\sum_{i,j \\in \\text{Moore}} S_t(x+i, y+j)\\right)",
    algorithmSummary:
      "Çift tamponlu Uint8Array bellek yapıları üzerinde toroidal 2D ızgaradaki 8 komşulu Moore komşuluğunu hesaplar; 5 egzotik morfolojik ve sürekli rejime genişler.",
    experiments: [
      {
        label: "Gosper Planör Tabancası",
        instruction:
          "Desen kütüphanesinden '🚀 GOSPER GUN'ı seçin ve Oynat'a basın.",
        expectedResult:
          "Toroidal tuval boyunca sonsuz bir şekilde ilerleyen planör akışını izleyin.",
      },
      {
        label: "HighLife Kendini Kopyalayan Kural",
        instruction:
          "Algoritma kuralını 'HighLife (B36/S23)' yapın, '🧬 REPLICATOR (HIGHLIFE)' butonuna tıklayın ve Oynat'a basın.",
        expectedResult:
          "12 hücreli elmas kopyalayıcının 12. nesilde 2 özdeş kopyaya, 24. nesilde ise 4 kopyaya bölündüğünü gözlemleyin.",
      },
      {
        label: "Lenia Sürekli Orbium Solitonu",
        instruction:
          "'⚡ PLUS' modunda '🌌 LENIA' rejimini seçin ve '🪐 ORBIUM' presetine tıklayın.",
        expectedResult:
          "Eşmerkezli Gauss çekirdek büyüme alanlarıyla tuvalde pürüzsüzce sürünen, kendi kendini organize eden sürekli bir amip yaşam formunu izleyin.",
        isPlus: true,
      },
      {
        label: "Brian's Brain Nöral Spiral Girdabı",
        instruction:
          "'⚡ PLUS' modunda '🧠 BRIAN'S BRAIN' rejimine geçin ve '🌀 SPİRAL GİRDAP' presetini seçin.",
        expectedResult:
          "3 durumlu ateşleme/refrakter dalgalarının kalp aritmilerini andıran Belousov-Zhabotinsky spiral çekirdeklerine kilitlenişini gözlemleyin.",
        isPlus: true,
      },
      {
        label: "Wireworld Dijital Saat & Mantık Kapıları",
        instruction:
          "'⚡ PLUS' modunda '⚡ WIREWORLD' rejimini seçin ve '⏱ SAAT & KAPILAR' presetine tıklayın.",
        expectedResult:
          "Elektron baş ve kuyruklarının bakır iletken hatlarda akarak saf donanım mantığı ve saat osilasyonu ürettiğini gözlemleyin.",
        isPlus: true,
      },
      {
        label: "5-Türlü Döngüsel Ekolojik Türbülans",
        instruction:
          "'⚡ PLUS' modunda '🌀 DÖNGÜSEL' rejimine geçin ve '🌋 İBLİS TOHUMLARI' presetini seçin.",
        expectedResult:
          "5 rakip türün döngüsel av-avcı hakimiyet dalgalarına girerek dönen kristal girdaplar ve akışkan sınır desenleri ördüğünü izleyin.",
        isPlus: true,
      },
      {
        label: "Langton Turmite 4-Ajanlı Otoyol İnşası",
        instruction:
          "'⚡ PLUS' modunda '🐜 TURMITE' rejimini seçin ve '🛣 4-AJAN OTOYOL' presetine tıklayın.",
        expectedResult:
          "Kendi iç durumlarına sahip 4 bağımsız Turing ajanının 2D ızgarada senkronize spiral otoyollar ve kendi kendini inşa eden desen duvarları ördüğünü gözlemleyin.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Conway's Game of Life (makale)",
        type: "article",
        authorOrSource:
          "Vikipedi yazarları (Martin Gardner, Scientific American, 1970 esas alınarak)",
        url: "https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life",
        description:
          "Gardner'ın 1970'te dünyaya tanıttığı kuralların, desenlerin ve tarihin ansiklopedik anlatımı.",
      },
      {
        title: "Lenia: Biology of Artificial Life to Artificial Chemistry",
        type: "paper",
        authorOrSource: "Bert Wang-Chak Chan (Complex Systems, 2019)",
        url: "https://arxiv.org/abs/1812.05433",
        description:
          "Sürekli hücresel otomatları, pürüzsüz büyüme fonksiyonlarını ve soliton yapay yaşam formlarını kuran temel makale.",
      },
      {
        title: "LifeWiki: Kapsamlı Desen ve Kural Ansiklopedisi",
        type: "tool",
        authorOrSource: "ConwayLife Topluluğu",
        url: "https://conwaylife.com/wiki/",
        description:
          "Conway Hayat Oyunu'ndaki osilatörler, uzay gemileri, tabancalar ve Turing makinelerinin devasa arşivi.",
      },
    ],
  },
  boids: {
    id: "boids",
    title: "Craig Reynolds Boids Sürü Zekâsı & Topolojik Ekoloji",
    tagline:
      "Otonom yönlendirme davranışları, topolojik sığırcık burguları, 3-türlü av-avcı dinamikleri ve atmosferik termal akımlar.",
    historicalContext:
      "Bilgisayar grafiği öncüsü Craig Reynolds tarafından 1987 yılında ACM SIGGRAPH'ta sunulan 'Flocks, Herds, and Schools: A Distributed Behavioral Model' makalesiyle ortaya atılmıştır. Daha sonra Andrea Cavagna'nın STARFLAG projesi (PNAS 2010) ile sığırcıkların metrik bir yarıçap yerine topolojik olarak en yakın 7 komşuyla etkileşime girdiği kanıtlanmıştır.",
    mathFormula:
      "\\vec{F}_{net} = w_s \\vec{F}_{sep} + w_a \\vec{F}_{ali} + w_c \\vec{F}_{coh} + w_w \\vec{F}_{wind} + \\vec{F}_{target}",
    algorithmSummary:
      "Her otonom boid ayrılma (yakın komşulardan kaçınma), yönelme (ortalama rotaya hizalanma) ve bütünleşme (kütle merkezine yönelme) vektörlerini hesaplar. Uzamsal ızgara hızlandırması ve 5 egzotik ekolojik/aerodinamik rejim içerir.",
    experiments: [
      {
        label: "Avcı Şahin Panik Dağılımı",
        instruction:
          "İmleç Modunu '🦅 AVCI ŞAHİN' olarak ayarlayın ve fareyi yoğun sürünün merkezine doğru hareket ettirin.",
        expectedResult:
          "Sürünün avcının ölüm yarıçapından kaçmak için ani kaçış patlaması (flash expansion) yaparak mikro panik kümelerine ayrıldığını gözlemleyin.",
      },
      {
        label: "Sürü Akışkan Şerit Dinamiği",
        instruction:
          "'🕊 SIĞIRCIK SÜRÜSÜ' ön ayarını seçin ve otonom akışkan şerit kıvrımlarını izleyin.",
        expectedResult:
          "Kuşların yüksek uzamsal uyumla (coherence) bir balık sürüsü veya gökyüzü bulutu gibi senkronize döndüğünü görün.",
      },
      {
        label: "Topolojik Sığırcık Girdabı (k=7 Komşu)",
        instruction:
          "'⚡ PLUS' modunda '🕊️ SIĞIRCIKLAR' seçin ve '🌪️ SIĞIRCIK GİRDABI' butonuna tıklayın.",
        expectedResult:
          "600+ sığırcığın tam olarak en yakın 7 komşuyla topolojik olarak etkileşime girip 3D pseudo-derinlikli büyüleyici burgular oluşturduğunu izleyin.",
        isPlus: true,
      },
      {
        label: "3-Türlü Av-Avcı Savaşı & Koruyucu Kalkan",
        instruction:
          "'⚡ PLUS' modunda '🦅 AVCI AVI' seçin ve '⚔️ 3-TÜRLÜ SAVAŞ' butonuna tıklayın.",
        expectedResult:
          "Avcı şahinlerin av kümelerine dalış yaptığını, koruyucu doğanların ise avları korumak için eskort kalkanı örüp şahinleri engellediğini izleyin.",
        isPlus: true,
      },
      {
        label: "Derin Deniz Biyolüminesans Patlaması",
        instruction:
          "'⚡ PLUS' modunda '✨ BİYOLÜMİNESANS' seçin ve '🌊 DERİN DENİZ ÇİÇEKLENMESİ' butonuna tıklayın.",
        expectedResult:
          "Akışkan sürtünmeli derin deniz canlılarının fosforlu izler bıraktığını ve ani açısal dönüşlerde parlak biyolüminesans ışık parlamaları yaydığını görün.",
        isPlus: true,
      },
      {
        label: "Termal Atmosferik Rüzgar & Süzülme",
        instruction:
          "'⚡ PLUS' modunda '🌪️ TERMAL' seçin ve '🌀 PLANÖR SPİRALİ' butonuna tıklayın.",
        expectedResult:
          "Süzülen planör kuşların sürekli Perlin rüzgar türbülansı vektör alanını kullanarak yükselen termal bacalarda kanat çırpmadan yükseldiğini izleyin.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Flocks, Herds, and Schools: A Distributed Behavioral Model",
        type: "paper",
        authorOrSource: "Craig W. Reynolds (ACM SIGGRAPH 1987)",
        url: "https://www.red3d.com/cwr/boids/",
        description: "Yapay yaşam sürü algoritmalarını kuran orijinal makale.",
      },
      {
        title: "Scale-free correlations in starling flocks",
        type: "paper",
        authorOrSource: "Andrea Cavagna ve ark. (PNAS 2010 / STARFLAG)",
        url: "https://www.pnas.org/doi/full/10.1073/pnas.1005766107",
        description:
          "Sığırcık sürülerinin k=7 komşuyla topolojik etkileşime girdiğini kanıtlayan çığır açıcı fizik çalışması.",
      },
      {
        title: "Collective Memory and Self-Organization in Large Groups",
        type: "paper",
        authorOrSource:
          "Iain D. Couzin ve ark. (Journal of Theoretical Biology 2002)",
        url: "https://doi.org/10.1006/jtbi.2002.3065",
        description:
          "Kolektif hayvan davranışları ve sürü zekâsı rejimlerinin öncü matematiksel modeli.",
      },
    ],
  },
  chiptune: {
    id: "chiptune",
    title: "WebAudio DSP, Ses Çipi Emülasyonu & 8-Bit Tracker",
    tagline:
      "Bant sınırlı osilatör sentezi, darbe genişlik modülasyonu, SID rezonanslı alçak geçiren filtre ve 2-operatörlü FM sentezi.",
    historicalContext:
      "1980'lerin ve 90'ların efsanevi donanım ses çiplerini modeller: Bob Yannes'ın MOS Technology 6581 SID çipi (Commodore 64, 1981), Ricoh 2A03 APU (Nintendo Famicom/NES, 1983), Sharp LR35902 (Game Boy DMG-01, 1989), Yamaha YM2612 OPN2 (Sega Genesis, 1988) ve Karsten Obarski'nin Commodore Amiga üzerinde geliştirdiği devrimsel 4-kanallı Ultimate Soundtracker (1987).",
    mathFormula:
      "s(t) = \\text{sign}\\big(\\sin(2\\pi f t) - (2D - 1)\\big), \\quad y_{\\text{FM}}(t) = A \\sin\\big(2\\pi f_c t + I \\sin(2\\pi f_m t)\\big), \\quad P(x) = x^{15} + x^{14} + 1",
    algorithmSummary:
      "Ayrık bant sınırlı osilatörlerle 16/32 adımlı polifonik dizgiler oluşturur. Değişken doluluk oranlı kare dalgalar ($D \\in \\{12.5\\%, 25\\%, 50\\%, 75\\%\\}$), gürültü için 15-bit Galois LFSR sözde-rastgele kaydırma yazmaçları, ayarlanabilir $Q$ değerine sahip rezonanslı alçak geçiren filtre, faz modülasyonlu 2-operatörlü FM çiftleri ve 60Hz arpejatör akor çoğullaması uygular.",
    experiments: [
      {
        label: "CYBERPUNK Arpejleri",
        instruction:
          "'CYBERPUNK' ön ayarını yükleyin, Tempoyu 140 BPM'e ayarlayın ve çalmaya basın.",
        expectedResult:
          "Sürükleyici bir bas hattı üzerinde oktav aralıklarında sıçrayan klasik hızlı kare dalga arpejlerini dinleyin.",
      },
      {
        label: "ARCADE BOSS Ritmi",
        instruction:
          "'ARCADE BOSS' ön ayarını yükleyin, Tempoyu 160 BPM yapın ve çalmaya basın.",
        expectedResult:
          "16 adımlı desen matrisinden gelen dinamik senkoplu savaş ritimlerini deneyimleyin.",
      },
      {
        label: "SID 6581 Rezonans Filtresi Süpürmesi",
        instruction:
          "C64 SID çipine geçin, 'DUNGEON' ön ayarını seçin ve Cutoff kaydırıcısını Rezonans Q=12 iken 300Hz ile 4000Hz arasında süpürün.",
        expectedResult:
          "Harmonik üst ton dizisini şekillendiren ikonik analog 12dB/oktav alçak geçiren filtre rezonans tepe noktasını gözlemleyin.",
        isPlus: true,
      },
      {
        label: "YM2612 FM Metalik Harmonikleri",
        instruction:
          "SEGA FM çipine geçin, 'SPACE FM' ön ayarını seçin ve 32 adımlı bir melodi besteleyin.",
        expectedResult:
          "Faz modülasyonlu taşıyıcı-modülatör operatörlerinin ürettiği zengin metalik çan spektrumlarını ve parlak FM harmoniklerini dinleyin.",
        isPlus: true,
      },
      {
        label: "Amiga Paula Tracker & Bitcrusher",
        instruction:
          "AMIGA çipine geçin, 'CASTLEVANIA' ön ayarını yükleyin ve Bitcrusher kaydırıcısını 4 bit seviyesine indirin.",
        expectedResult:
          "Dört kanallı tracker deseni üzerinde çıtır düşük çözünürlüklü 8-bit kuantizasyon gürültüsünü dinleyin.",
        isPlus: true,
      },
      {
        label: "Game Boy Darbe Doluluk Tınıları",
        instruction:
          "GAME BOY çipine geçin, 'MEGA MAN' ön ayarını seçin ve %12 ile %75 Duty düğmelerini deneyin.",
        expectedResult:
          "Standart kare dalgaların ötesinde değişken darbe doluluk oranı tınılarını keşfedin.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "MOS 6581 Sound Interface Device (SID) Datasheet",
        type: "paper",
        authorOrSource: "Bob Yannes (MOS Technology, 1981)",
        url: "https://archive.6502.org/datasheets/mos_6581_sid.pdf",
        description:
          "Commodore 64 analog-dijital hibrit sentezleyici çipine ait orijinal donanım şartnamesi.",
      },
      {
        title: "Nintendo NES 2A03 Audio Processing Unit Reference",
        type: "rfc",
        authorOrSource: "NESdev Topluluğu",
        url: "https://www.nesdev.org/wiki/APU",
        description:
          "Darbe zamanlayıcıları, basamaklı üçgen DAC ve LFSR gürültü üreteci hakkında detaylı teknik dokümantasyon.",
      },
      {
        title:
          "The Synthesis of Complex Audio Spectra by Means of Frequency Modulation",
        type: "paper",
        authorOrSource: "John M. Chowning (Stanford CCRMA / JAES 1973)",
        url: "https://www.aes.org/e-lib/browse.cfm?elib=1954",
        description:
          "FM dijital ses sentezini dünyaya tanıtan klasik temel makale.",
      },
      {
        title: "W3C Web Audio API Şartnamesi",
        type: "rfc",
        authorOrSource: "W3C Audio Working Group",
        url: "https://www.w3.org/TR/webaudio/",
        description:
          "Tarayıcıda donanım hızlandırmalı DSP ses işleme standartları.",
      },
    ],
  },
  bytebeat: {
    id: "bytebeat",
    title: "Algoritmik Bytebeat Sentezleyici",
    tagline:
      "C ve JavaScript ile tek satır formülle prosedürel 8-bit ses üretimi.",
    historicalContext:
      "2011 yılında Finlandiyalı demoscene korsanı Ville-Matias Heikkilä (viznut) tarafından keşfedilmiş ve tek satırlık aritmetik formüllerle karmaşık müzik parçalarının üretilebileceği kanıtlanmıştır.",
    mathFormula:
      "x(t) = ((t \\times 5 \\;\\&\\; t >> 7) \\mid (t \\times 3 \\;\\&\\; t >> 10)) \\pmod{256}",
    algorithmSummary:
      "Bir t saat değişkenini (8kHz-44.1kHz) hesaplar ve elde edilen 8-bit tam sayıyı normalize edilmiş kayan noktalı ses örneklerine dönüştürür.",
    experiments: [
      {
        label: "Viznut DNB Ritimleri",
        instruction:
          "'Viznut DNB Beat' ön ayarını seçin ve örnekleme oranını 8.000 Hz'e düşürün.",
        expectedResult:
          "Tamamen bitwise mantığından üretilen çıtır bir drum & bass breakbeat dinleyin.",
      },
    ],
    resources: [
      {
        title: "Algorithmic Symphonies From One Line of C Code",
        type: "paper",
        authorOrSource: "Ville-Matias Heikkilä (viznut, 2011)",
        url: "https://canonical.org/~kragen/bytebeat/",
        description:
          "Tüm dünyadaki bytebeat demoscene akımını başlatan orijinal makale.",
      },
    ],
  },
  "double-pendulum": {
    id: "double-pendulum",
    title: "Lagrange Çift Sarkaç & Kaos Teorisi",
    tagline:
      "Lagrange hareket denklemleri, 4. Derece Runge-Kutta alt adımları ve kelebek etkisi.",
    historicalContext:
      "Nonlinear dinamik ve deterministik kaosun temel modellerinden biri olup, başlangıç koşullarına aşırı hassas bağımlılığı (Lyapunov üssü) gösterir.",
    mathFormula:
      "\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{\\theta}_i}\\right) - \\frac{\\partial L}{\\partial \\theta_i} = 0",
    algorithmSummary:
      "Kare başına 10 alt adımlı 4. Derece Runge-Kutta (RK4) sayısal entegrasyonuyla bağlı diferansiyel denklemleri çözer.",
    experiments: [
      {
        label: "100-Sarkaçlık Lyapunov Şerit Ayrışması",
        instruction:
          "100-LYAPUNOV rejimine geçin ve parlayan fosfor şeridi izleyin.",
        expectedResult:
          "Aralarında sadece 0.00002 radyan fark olan 100 eşlenik sarkacın faz uzayında üssel olarak ayrılarak organik bir şerit oluşturduğunu görün.",
      },
      {
        label: "Canlı Faz Uzayı Poincaré Portresi",
        instruction:
          "Sağ alttaki faz tuvalinde (θ₁, ω₁) camgöbeği ve (θ₂, ω₂) pembe yörüngelerini inceleyin.",
        expectedResult:
          "Toroidal çekiciler ve stroboskopik kesitler deterministik kaosun geometrik faz yapısını açığa çıkarır.",
      },
      {
        label: "Fraktal Flip-Zamanı Havza Haritası",
        instruction:
          "FRAKTAL HAVZA rejimini açın ve 80x80 başlangıç koşulu haritasında herhangi bir noktaya tıklayın.",
        expectedResult:
          "Sarkaç seçilen faz açılarından başlayarak anında kaotik yörüngesine girer.",
      },
      {
        label: "⚡ 100-Sarkaç Lyapunov Şerit Ayrışması",
        instruction:
          "Plus Modu açın ve '⚡ PLUS KAOS REJİMİ' menüsünden '100-Sarkaç Lyapunov Şeridi' seçeneğini etkinleştirin.",
        expectedResult:
          "Aralarında yalnızca $\\Delta\\theta_0 = 2\\times 10^{-5}$ radyan fark olan 100 sarkacın kısa süre eşzamanlı salınıp ardından üssel olarak parlak bir faz şeridine ayrıştığını izleyin.",
        isPlus: true,
      },
      {
        label: "⚡ Harmonik Kaos Sonifikasyonu",
        instruction:
          "Plus Kaos Rejimini 'Harmonik Kaos Sonifikasyonu' yapın ve HUD üzerinden sesi açın.",
        expectedResult:
          "Açısal hızlar $(\\omega_1, \\omega_2)$ ve ani kol ters dönmeleri çift WebAudio osilatörünü modüle ederek deterministik kaosu canlı polifonik tınılara dönüştürür.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Klasik Mekanik: Lagrange Formülasyonu",
        type: "book",
        authorOrSource: "Herbert Goldstein",
        url: "https://en.wikipedia.org/wiki/Double_pendulum",
        description:
          "Genelleştirilmiş koordinatların ve Lagrangian kinetik/potansiyel mekaniğin standart türetimi.",
      },
    ],
  },
  "euclidean-rhythms": {
    id: "euclidean-rhythms",
    title: "Bjorklund Öklid Poliritimleri",
    tagline:
      "Geleneksel dünya müzik ritimlerini üreten nükleer fizik zamanlama algoritmaları.",
    historicalContext:
      "E. Bjorklund bu algoritmayı 2003 yılında nükleer reaktörlerdeki nötron spallasyon zamanlaması için geliştirdi. Godfried Toussaint ise 2005'te bu algoritmanın neredeyse tüm geleneksel dünya ritimlerini ürettiğini keşfetti.",
    mathFormula:
      "E(k, n) = \\text{Bjorklund}(k \\text{ vuruş}, n \\text{ adım})",
    algorithmSummary:
      "k adet vuruşu n zaman dilimine tekrarlı Öklid kalan bölme algoritmasıyla eşit olarak dağıtır.",
    experiments: [
      {
        label: "Küba Tresillo vs Bossa Nova",
        instruction:
          "KICK'i E(3, 8) (3 Vuruş / 8 Adım) ve SNARE'i E(5, 16) olarak ayarlayın.",
        expectedResult:
          "Afro-Küba ve Brezilya samba ritimlerinin poliritmik senkopunu dinleyin.",
      },
    ],
    resources: [
      {
        title: "The Euclidean Algorithm Generates Traditional Musical Rhythms",
        type: "paper",
        authorOrSource: "Godfried Toussaint (McGill University, 2005)",
        url: "https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf",
        description:
          "Öklid algoritmasını dünya müziğine bağlayan öncü etnomüzikoloji makalesi.",
      },
    ],
  },
  "ascii-cam": {
    id: "ascii-cam",
    title: "ASCII Kamera Raycaster & Glif Parlaklığı",
    tagline:
      "Algısal parlaklık ağırlıkları ve monospace Braille glif rasterizasyonu.",
    historicalContext:
      "1960'larda teletip makinelerinde ve satır yazıcılarında öncülüğü yapılan ASCII sanatı, fotometrik parlaklık değerlerini karakter tipografik yoğunluklarıyla eşler.",
    mathFormula: "Y = 0.299 R + 0.587 G + 0.114 B",
    algorithmSummary:
      "Gerçek zamanlı WebRTC kamera akışını alt-örnekler ve BT.601 algısal parlaklığı yoğunluk glif dizilerine eşler.",
    experiments: [
      {
        label: "Braille Yüksek Çözünürlük Matrisi",
        instruction:
          "Karakter paletini 'Unicode Braille' yapın ve Invert (Ters Çevir) düğmesine basın.",
        expectedResult:
          "Fosforlu kontrast ile ultra net dokunsal terminal portrelerini deneyimleyin.",
      },
    ],
    resources: [
      {
        title: "ITU-R BT.601 Studio Kodlama Parametreleri",
        type: "rfc",
        authorOrSource: "International Telecommunication Union",
        url: "https://www.itu.int/rec/R-REC-BT.601/",
        description:
          "Dijital televizyon renk parlaklık katsayıları küresel standardı.",
      },
    ],
  },
  "fluid-dynamics": {
    id: "fluid-dynamics",
    title: "Euler Akışkanlar Dinamiği & Jos Stam Çözücüsü",
    tagline:
      "Sıkıştırılamaz Navier-Stokes momentum denklemleri ve kararlı yarı-Lagrangian adveksiyon.",
    historicalContext:
      "Jos Stam tarafından ACM SIGGRAPH 1999'da yayınlanan 'Stable Fluids' makalesi, koşulsuz kararlı yarı-Lagrangian adveksiyonu tanıtarak gerçek zamanlı bilgisayar grafiklerinde devrim yarattı.",
    mathFormula:
      "\\frac{\\partial \\mathbf{u}}{\\partial t} = -(\\mathbf{u} \\cdot \\nabla)\\mathbf{u} + \\nu \\nabla^2 \\mathbf{u} - \\frac{1}{\\rho}\\nabla p + \\mathbf{f}, \\quad \\nabla \\cdot \\mathbf{u} = 0",
    algorithmSummary:
      "72x72 Euler ızgarasında hız difüzyonunu, yarı-Lagrangian geriye izleme adveksiyonunu ve Gauss-Seidel basınç Poisson izdüşümünü çözer.",
    experiments: [
      {
        label: "Karman Girdap Sokağı",
        instruction:
          "Viskoziteyi düşürün ve merkezde hızlı dairesel fırça darbeleri çekin.",
        expectedResult:
          "Zıt yönlü girdapların dönüp renkli boya dumanlarını karıştırdığını izleyin.",
      },
      {
        label: "Plus-Modu Boya Fıskiye Fırtınası",
        instruction:
          "'⚡ PLUS' modunda 4 köşedeki döner boya fıskiyelerini çalıştırın ve merkezden yavaş spiraller çizin.",
        expectedResult:
          "Dört otonom pigment nozülü tanka boya basarken sizin darbeleriniz uzun ömürlü girdap lifleri oluşturur.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Stable Fluids",
        type: "paper",
        authorOrSource: "Jos Stam (ACM SIGGRAPH 1999)",
        url: "https://www.dgp.toronto.edu/public_user/stam/reality/Research/pdf/ns.pdf",
        description:
          "Gerçek zamanlı akışkan simülasyonunu her zaman adımında kararlı kılan dönüm noktası makale.",
      },
      {
        title:
          "Real-Time Fluid Dynamics for Games (Oyunlar İçin Gerçek Zamanlı Akışkanlar)",
        type: "article",
        authorOrSource: "Jos Stam (GDC 2003)",
        url: "https://www.dgp.toronto.edu/public_user/stam/reality/Research/pdf/GDC03.pdf",
        description:
          "Izgara tabanlı akışkan çözücüler için C kaynak kodu içeren pratik uygulama rehberi.",
      },
    ],
  },
  physarum: {
    id: "physarum",
    title: "Physarum Polycephalum Cıvık Mantar Kolonisi",
    tagline:
      "Ajan tabanlı biyolojik taşıma ağı belirişi ve kemotaksi hesaplaması.",
    historicalContext:
      "2010 tarihli Science makalesinde Tokyo demiryolu ağını başarıyla kopyalayan tek hücreli Physarum polycephalum amip organizması modellenmiştir.",
    mathFormula:
      "\\text{Steer}(\\theta) = \\arg\\max_{\\phi \\in \\{-\\alpha, 0, \\alpha\\}} \\left( T(\\vec{x} + d \\cdot \\hat{u}_{\\theta + \\phi}) \\right)",
    algorithmSummary:
      "30.000 duyusal ajan, kimyasal iz haritasında 3 ileri sensörü örnekler, çekici maddeler bırakır ve izleri 3x3 konvolüsyonla yayar.",
    experiments: [
      {
        label: "Steiner Raylı Ağ Modeli",
        instruction: "Koloninin etrafına kare şeklinde 4 besin peleti bırakın.",
        expectedResult:
          "Ajanların kaotik izleri silip 4 besin kaynağı arasında en kısa Steiner otoyol ağını kurduğunu görün.",
      },
    ],
    resources: [
      {
        title: "Rules for Biologically Inspired Adaptive Network Design",
        type: "paper",
        authorOrSource: "Atsushi Tero et al. (Science, 2010)",
        url: "https://www.science.org/doi/10.1126/science.1177894",
        description:
          "Cıvık mantarın insan mühendislerle aynı verimlilikte taşıma ağı tasarlaması üzerine araştırma.",
      },
      {
        title:
          "Characteristics of Pattern Formation in Physarum Model (Physarum Modelinde Desen Oluşumu)",
        type: "paper",
        authorOrSource: "Jeff Jones (Artificial Life, 2010)",
        url: "https://uwe-repository.worktribe.com/output/980579",
        description:
          "Cıvık mantar belirişini modelleyen temel çoklu-ajan simülasyon algoritması.",
      },
    ],
  },
  sandpile: {
    id: "sandpile",
    title: "Bak-Tang-Wiesenfeld Abelian Kum Yığını",
    tagline:
      "Öz-örgütlü kritiklik, 1/f güç yasası çığları ve Apollonian fraktal desenleri.",
    historicalContext:
      "Fizikçiler Per Bak, Chao Tang ve Kurt Wiesenfeld tarafından 1987'de Öz-Örgütlü Kritikliğin (SOC) temel modeli olarak ortaya atılmıştır.",
    mathFormula:
      "z(x, y) \\ge 4 \\implies z(x,y) \\leftarrow z(x,y) - 4, \\quad z(\\text{neighbors}) \\leftarrow z(\\text{neighbors}) + 1",
    algorithmSummary:
      "4 veya daha fazla kum tanesi olan hücreleri, ızgara alt kritik dengeye ulaşana kadar 4 dik komşuya dağıtarak rahatlatır.",
    experiments: [
      {
        label: "Apollonian Çember Belirişi",
        instruction:
          "'⏳ MERKEZE DÖK' modunu seçin ve '💥 +10K GRAINS' düğmesine tıklayarak çığ dinamiklerini gözlemleyin.",
        expectedResult:
          "Kendiliğinden oluşan fraktal çembersel desenleri ve Sierpinski üçgenlerini izleyin.",
      },
    ],
    resources: [
      {
        title: "Self-Organized Criticality: An Explanation of 1/f Noise",
        type: "paper",
        authorOrSource:
          "Per Bak, Chao Tang, Kurt Wiesenfeld (Physical Review Letters, 1987)",
        url: "https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.59.381",
        description:
          "İstatistiksel fizikte öz-örgütlü kritikliği tanıtan çığır açıcı makale.",
      },
    ],
  },
  "langtons-ant": {
    id: "langtons-ant",
    title: "Langton Karıncası & Genelleştirilmiş 2D Turing Makineleri",
    tagline:
      "Deterministik hücresel otomat, 10.000 adım otoyol geçişi ve Turing evrenselliği.",
    historicalContext:
      "1986 yılında yapay yaşam öncüsü Chris Langton tarafından icat edildi. 2000 yılında Gajardo ve ekibi Langton Karıncası'nın Turing tam olduğunu kanıtladı.",
    mathFormula:
      "\\text{State}_{t+1} = (\\text{State}_t + 1) \\bmod N, \\quad \\theta_{t+1} = \\theta_t \\pm 90^\\circ",
    algorithmSummary:
      "Kullanıcı tarafından sağlanan kural dizilerine (örn: RL, LLRR) göre durum geçişlerini yürütür, yönü döndürür ve hücre durumlarını ilerletir.",
    experiments: [
      {
        label: "10k Adım Otoyol Geçişi",
        instruction:
          "Kuralı 'RL', hızı 250x yapın ve adım sayacının 10.000'e ulaşmasını bekleyin.",
        expectedResult:
          "10.000 adımlık saf kaosun ardından karıncanın aniden 104 adımlı sonsuz bir köşegen otoyol inşa ettiğini görün.",
      },
    ],
    resources: [
      {
        title: "Studying Artificial Life with Cellular Automata",
        type: "paper",
        authorOrSource: "Chris G. Langton (Physica D, 1986)",
        url: "https://www.sciencedirect.com/science/article/pii/016727898690237X",
        description: "Langton Karıncası'nı tanıtan orijinal makale.",
      },
    ],
  },
  smoothlife: {
    id: "smoothlife",
    title: "Stephan Rafler'ın SmoothLife Otomatı",
    tagline:
      "Conway'in Hayat Oyunu'nun sürekli uzay, sürekli zaman ve sürekli durum genellemesi.",
    historicalContext:
      "2011 yılında Alman fizikçi Stephan Rafler tarafından formüle edilmiş; ayrık ızgaralar yerine sürekli dairesel integraller ve sigmoid geçiş fonksiyonları kullanılmıştır.",
    mathFormula:
      "S(n, m) = \\sigma_2(n, \\sigma_1(m, 0.5, \\alpha_m)(b_1 - d_1) + d_1, \\dots, \\alpha_n)",
    algorithmSummary:
      "Her pikselde iç ve dış eşmerkezli halka integrallerini hesaplar ve diferansiyel durum türevlerini lojistik fonksiyonlarla bulur.",
    experiments: [
      {
        label: "Kendi Kendini Onaran Amip",
        instruction:
          "'Smooth Glider'ı seçin ve merkezine sağ tıklayarak (veya Alt+sürükleme ile) küçük bir delik açın.",
        expectedResult:
          "Elastik dış zarın kendini dinamik olarak onarıp yüzmeye devam ettiğini görün.",
      },
    ],
    resources: [
      {
        title: "SmoothLife: A Continuous Cellular Automaton",
        type: "paper",
        authorOrSource: "Stephan Rafler (ArXiv, 2011)",
        url: "https://arxiv.org/abs/1111.1567",
        description:
          "Sürekli hücresel otomatları formüle eden orijinal matematiksel makale.",
      },
    ],
  },
  "softbody-jelly": {
    id: "softbody-jelly",
    title: "Verlet Entegrasyonu & Hooke Elastik Ağı",
    tagline:
      "Deforme olabilen elastik jöle fiziği, yay ağları ve sınır çarpışmaları.",
    historicalContext:
      "Loup Verlet 1967'de moleküler dinamik için Verlet entegrasyonunu geliştirdi. Thomas Jakobsen 2001'de bunu video oyunları ve ragdoll fiziği için popülerleştirdi.",
    mathFormula:
      "\\vec{x}_{t+\\Delta t} = 2\\vec{x}_t - \\vec{x}_{t-\\Delta t} + \\vec{a}\\Delta t^2, \\quad \\vec{F} = -k (\\|\\vec{x}_1 - \\vec{x}_2\\| - L_0) \\hat{u}",
    algorithmSummary:
      "Hızları açıkça saklamadan parçacık konumlarını günceller ve yay mesafesi kısıtlarını çoklu gevşeme iterasyonlarıyla çözer.",
    experiments: [
      {
        label: "FUSUY Jöle Trambolini",
        instruction:
          "'FUSUY Letters'ı yükleyin, 'U' harfinin üstünden tutup yukarı çekip bırakın.",
        expectedResult:
          "Yay ağından geçen elastik titreşimleri ve zeminden yansımaları izleyin.",
      },
      {
        label: "Sertlik ve Sönümleme Düellosu",
        instruction:
          "'Soft Wheel' yükleyin, sertliği FIRM ve sönümlemeyi 0.999 yapıp FLING BURST'a basın. Ardından SOFT sertlik ve 0.950 sönümleme ile tekrarlayın.",
        expectedResult:
          "Sert tekerlek uzun salınım kuyruklarıyla çan gibi titrerken yumuşak olan çöküp hemen durulur.",
      },
    ],
    resources: [
      {
        title: "Advanced Character Physics (Verlet Ragdolls)",
        type: "paper",
        authorOrSource: "Thomas Jakobsen (GDC 2001)",
        url: "https://web.archive.org/web/20070106173003/http://www.teknikus.dk/tj/gdc2001.htm",
        description:
          "Pozisyon tabanlı Verlet fiziği üzerine temel oyun geliştirici makalesi.",
      },
    ],
  },
  theremin: {
    id: "theremin",
    title: "Optik Delay Teremin & Mikrotonal Sentez",
    tagline:
      "Sürekli frekans heterodinasyonu, alçak geçiren filtre rezonansı ve teyp yankısı.",
    historicalContext:
      "Leon Theremin 1920 yılında fiziksel temas olmadan çalınan dünyanın ilk jestsel elektronik müzik aleti olan teremini icat etti.",
    mathFormula:
      "f(x) = f_{min} \\cdot \\left(\\frac{f_{max}}{f_{min}}\\right)^x, \\quad y(t) = x(t) + g \\cdot y(t - \\tau)",
    algorithmSummary:
      "İmleç koordinatlarını üstel frekanslara ve WebAudio geri beslemeli gecikme hatlarına bağlar.",
    experiments: [
      {
        label: "Hirajoshi Bant Yankısı",
        instruction:
          "'Hirajoshi (Japan)' ölçeğini seçin, Delay'i %75 yapın ve imleci hızlı dairesel hareket ettirin.",
        expectedResult:
          "Analog tarzı gecikme kuyruklarıyla büyüleyici bir ambient ses manzarası üretin.",
      },
      {
        label: "⚡ Koro Ünlü Formantı Taraması",
        instruction:
          "Plus Modu etkinleştirip '⚡ PLUS DSP REJİMİ' içinden 'Koro Ünlü Formantı' seçin ve perdeyi sabit tutarken dikey eksende gezinin.",
        expectedResult:
          "Çift rezonanslı bant geçiren filtreler Y ekseni boyunca A-E-I-O-U vokal formantları arasında akıcı biçimde geçiş yapar.",
        isPlus: true,
      },
      {
        label: "⚡ Siber FM Kurşun & Hızlı Vibrato",
        instruction:
          "Plus DSP Rejiminde 'Siber FM Kurşun' seçip Plus Vibrato hızını 12 Hz üzerine çıkarın.",
        expectedResult:
          "Taşıyıcı-modülatör faz modülasyonu yüksek hızlı LFO vibrato ile birleşerek metalik bilim-kurgu tonları ve yan bant harmonikleri üretir.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Design of the Theremin",
        type: "article",
        authorOrSource: "Robert Moog (Keyboard Magazine)",
        url: "https://en.wikipedia.org/wiki/Theremin",
        description: "Tarihsel LC osilatör heterodinasyon mühendislik analizi.",
      },
    ],
  },
  "granular-shredder": {
    id: "granular-shredder",
    title: "Granüler Sentez & Mikro-Akustik",
    tagline:
      "Hanning pencere zarfları, stokastik perde yayılımı ve zaman genişletme.",
    historicalContext:
      "Akustik müzikte besteci Iannis Xenakis (1971) ve bilgisayarlı müzikte Curtis Roads (1978) tarafından öncülüğü yapılmıştır.",
    mathFormula:
      "w(t) = \\frac{1}{2} \\left(1 - \\cos\\left(\\frac{2\\pi t}{D}\\right)\\right)",
    algorithmSummary:
      "Kısa PCM ses taneciklerini (15ms-250ms) çıkarır, kosinüs pencereleri uygular ve rastgele stereo pan ile çalar.",
    experiments: [
      {
        label: "Eterik Işıltı Bulutu",
        instruction:
          "'Crystal Bells'i yükleyin, Tanecik Süresini 180ms, Yoğunluğu 60/sn ve Perde Yayılımını 0.8 yapın.",
        expectedResult:
          "Net çan seslerini eterik, parıldayan bir ses bulutuna dönüştürün.",
      },
    ],
    resources: [
      {
        title: "Microsound",
        type: "book",
        authorOrSource: "Curtis Roads (MIT Press, 2001)",
        url: "https://mitpress.mit.edu/9780262681544/microsound/",
        description:
          "Granüler sentez ve mikro-akustik üzerine temel ders kitabı.",
      },
    ],
  },
  "sdf-raymarcher": {
    id: "sdf-raymarcher",
    title: "3D İşaretsel Mesafe Fonksiyonları & Küre Yürütme",
    tagline:
      "Hacimsel raymarching, prosedürel CSG boolean işlemleri ve GPU piksel gölgelendiricileri.",
    historicalContext:
      "John C. Hart 1989'da Sphere Tracing'i tanıttı. Inigo Quilez ise SDF'leri demoscene ve Shadertoy için popülerleştirdi.",
    mathFormula:
      "t_{k+1} = t_k + d(\\vec{p}_0 + t_k \\vec{d}), \\quad \\vec{n} = \\text{normalize}(\\nabla d(\\vec{p}))",
    algorithmSummary:
      "WebGL'de tek bir tam ekran fragment shader çalıştırarak yüzey mesafesi < 0.001 olana kadar ışın yürütür.",
    experiments: [
      {
        label: "Sonsuz Brutalist Sütunlar",
        instruction:
          "'Infinite Pillars'ı seçin ve kamerayı koridorda aşağı doğru eğmek için fareyi sürükleyin.",
        expectedResult:
          "Uzamsal alan tekrarıyla üretilen sonsuz bir prosedürel koridorda uçun.",
      },
    ],
    resources: [
      {
        title: "Sphere Tracing: A Geometric Method for Implicit Surfaces",
        type: "paper",
        authorOrSource: "John C. Hart (IEEE Visualization 1989)",
        url: "https://grail.cs.washington.edu/projects/implicit-surfaces/hart.pdf",
        description:
          "İşaretsel mesafe küreleriyle ışın yürütmeyi kuran makale.",
      },
      {
        title:
          "Distance Functions & 3D Modeling (Mesafe Fonksiyonları ve 3D Modelleme)",
        type: "article",
        authorOrSource: "Inigo Quilez (Shadertoy Yaratıcısı)",
        url: "https://iquilezles.org/articles/distfunctions/",
        description:
          "Temel geometriler, CSG boolean işlemleri ve aydınlatma tekniklerinin matematiksel kütüphanesi.",
      },
    ],
  },
  "gravity-nbody": {
    id: "gravity-nbody",
    title: "Relativistik N-Cisim Kütleçekimi & Yörüngeler",
    tagline:
      "Çiftler arası yerçekimi toplamı, kararlı sekiz şekli koreografisi ve kara delik yığılması.",
    historicalContext:
      "Poincaré 1887'de genel 3-cisim probleminin analitik kapalı form çözümü olmadığını kanıtlayarak modern kaosu kurdu. 2000'de Chenciner & Montgomery kararlı Sekiz Şekli yörüngesini keşfetti.",
    mathFormula:
      "\\vec{a}_i = \\sum_{j \\ne i} \\frac{G m_j (\\vec{r}_j - \\vec{r}_i)}{(\\|\\vec{r}_j - \\vec{r}_i\\|^2 + \\epsilon^2)^{3/2}}",
    algorithmSummary:
      "Plummer yumuşatmasıyla ikili kütleçekim kuvvetlerini hesaplar ve sıçramalı Euler adımlarıyla hız vektörlerini izler.",
    experiments: [
      {
        label: "Sekiz Şekli Kaos Pertürbasyonu",
        instruction:
          "'Figure-8 3-Body' ön ayarını yükleyin ve küçük bir 4. asteroid eklemek için tıklayın.",
        expectedResult:
          "Hassas dengeli 3 cismin aniden kaotik rezonansa girip derin uzaya fırladığını görün.",
      },
      {
        label: "Kara Delik Sapan Mankası",
        instruction:
          "Kara delik ön ayarını yükleyin, uzaktan olay ufkunu sıyıracak bir sapan vektörü çizip bırakın.",
        expectedResult:
          "Sonda kara deliğin çevresinde hiperbolik bir bükülmeyle savrulup kütleçekim sapanıyla enerji kazanır.",
      },
    ],
    resources: [
      {
        title: "A Remarkable Periodic Solution of the Three-Body Problem",
        type: "paper",
        authorOrSource: "Alain Chenciner & Richard Montgomery (2000)",
        url: "https://arxiv.org/abs/math/0011268",
        description:
          "Sıfır açısal momentumlu sekiz şekli koreografisinin matematiksel kanıtı.",
      },
    ],
  },
  "modem-telecom": {
    id: "modem-telecom",
    title: "V.90 56k Modem DSP & QAM Takımyıldızları",
    tagline:
      "Karesel Genlik Modülasyonu, Bell 202 Frekans Kaydırmalı Anahtarlama ve ITU-T el sıkışmaları.",
    historicalContext:
      "ITU-T V.90 tavsiyesi (1998), analog bakır telefon hatları üzerinden 56 kbps dijital veri iletimini sağladı.",
    mathFormula: "s(t) = I(t) \\cos(2\\pi f_c t) - Q(t) \\sin(2\\pi f_c t)",
    algorithmSummary:
      "Çift tonlu DTMF, 2100Hz V.8 yanıt tonu, V.32bis faz tersinmeleri ve ekolayzır gürültüsünü WebAudio ile sentezler.",
    experiments: [
      {
        label: "Bell 202 Metin İletimi (yavaşlatılmış demo)",
        instruction:
          "FSK kutusuna 'MERHABA DUNYA' yazın ve '📡 VERİYİ İLET (MODÜLE ET)' düğmesine basın.",
        expectedResult:
          "Her 8-bitlik ASCII karakteri gerçek zamanlı modüle edilirken çıkan yüksek frekanslı cıvıltı tonlarını (1200Hz/2200Hz) yavaşlatılmış demo hızında dinleyin.",
      },
    ],
    resources: [
      {
        title: "ITU-T Recommendation V.90: 56,000 bit/s modems",
        type: "rfc",
        authorOrSource: "International Telecommunication Union (1998)",
        url: "https://www.itu.int/rec/T-REC-V.90/",
        description:
          "PCM ve analog melez modemler için resmi telekom standardı.",
      },
    ],
  },
  "barnsley-fern": {
    id: "barnsley-fern",
    title: "Barnsley Eğrelti Otu & Kaos Oyunu Fraktalları",
    tagline:
      "İterasyonlu Fonksiyon Sistemleri (IFS), afin matrisler ve biyolojik kendine benzerlik.",
    historicalContext:
      "Michael Barnsley 1988 tarihli 'Fractals Everywhere' kitabında karmaşık biyolojik bitkilerin sadece 4 afin olasılık matrisiyle kodlanabileceğini gösterdi.",
    mathFormula:
      "f_i(x, y) = \\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} \\begin{bmatrix} x \\\\ y \\end{bmatrix} + \\begin{bmatrix} e \\\\ f \\end{bmatrix}",
    algorithmSummary:
      "Saniyede 300.000 noktada olasılık dağılım ağırlıklarına göre seçilen 4 afin 2D dönüşüm matrisinden birini uygular.",
    experiments: [
      {
        label: "Cyclosorus Mutasyonu",
        instruction:
          "'Cyclosorus' ön ayarını seçin, 'Stem Mutation Bend' sürgüsünü 0.15 ve 'Points/Frame' değerini 15.000 yapın.",
        expectedResult:
          "Eğrelti otu yapraklarının rüzgârda eğrilmiş gerçekçi bir botanik kıvrıma bürünmesini izleyin.",
      },
    ],
    resources: [
      {
        title: "Fractals Everywhere",
        type: "book",
        authorOrSource: "Michael Barnsley (Academic Press, 1988)",
        url: "https://en.wikipedia.org/wiki/Barnsley_fern",
        description:
          "İterasyonlu Fonksiyon Sistemleri ve fraktal sıkıştırma üzerine temel ders kitabı.",
      },
    ],
  },
  "chladni-plates": {
    id: "chladni-plates",
    title: "Akustik Chladni Plakaları Durgun Dalgaları",
    tagline:
      "Rezonant 2D titreşim özmodları, akustik düğüm çizgileri ve kum göçü.",
    historicalContext:
      "Alman fizikçi Ernst Chladni 1787'de kum dökülmüş metal levhalara keman yayı sürterek modern akustik bilimini kurdu.",
    mathFormula:
      "w(x, y) = a \\sin\\left(\\frac{n \\pi x}{L}\\right) \\sin\\left(\\frac{m \\pi y}{L}\\right) + b \\sin\\left(\\frac{m \\pi x}{L}\\right) \\sin\\left(\\frac{n \\pi y}{L}\\right)",
    algorithmSummary:
      "2D akustik durgun dalga düğüm yer değiştirme alanlarını hesaplayarak 10.000 kum tanesini titreşimsiz sıfır genlikli düğüm çizgilerine doğru yönlendirir.",
    experiments: [
      {
        label: "Harmonik Gül N=3, M=5",
        instruction:
          "'N=3, M=5' ön ayarını yükleyin, Sesi açın ve 'Scatter Sand'e basın.",
        expectedResult:
          "Kaotik tanelerin sentetik ses tonuyla eşleşirken 4 yapraklı simetrik çiçek düğüm halkalarına göç ettiğini izleyin.",
      },
    ],
    resources: [
      {
        title: "Discoveries in the Theory of Sound",
        type: "book",
        authorOrSource: "Ernst Chladni (1787)",
        url: "https://en.wikipedia.org/wiki/Ernst_Chladni",
        description:
          "Simatik ve akustik dalga düğüm çizgilerini kuran tarihsel risale.",
      },
    ],
  },
  "reaction-diffusion": {
    id: "reaction-diffusion",
    title: "Gray-Scott Kimyasal Morfogenez",
    tagline:
      "Turing desen oluşumu, otokataliz ve biyolojik benek/çizgi belirişi.",
    historicalContext:
      "Alan Turing 1952'de iki kimyasal morfojenin reaksiyon ve difüzyonunun hayvan desenlerini ve organizma gelişimini açıkladığını öne sürmüştür.",
    mathFormula:
      "\\frac{\\partial u}{\\partial t} = D_u \\nabla^2 u - u v^2 + F(1 - u), \\quad \\frac{\\partial v}{\\partial t} = D_v \\nabla^2 v + u v^2 - (F + k) v",
    algorithmSummary:
      "Bitişik diziler üzerinde ayrık 2D 5-noktalı Laplace konvolüsyonlarını ve doğrusal olmayan kübik reaksiyon kinetiğini (u·v²) çözer.",
    experiments: [
      {
        label: "Mitoz Hücre Bölünmesi",
        instruction:
          "'Mitosis Division' ön ayarını seçin ve tuval üzerinde fırça çekin.",
        expectedResult:
          "Tekil kimyasal beneklerin uzayıp ortadan boğumlanarak yavru hücrelere bölündüğünü görün.",
      },
      {
        label: "⚡ 3D Sobel Kabartmalı Spiral Dalgalar",
        instruction:
          "Plus Modu açın, '⚡ SPİRAL DALGA' ön ayarını ve '⚡ Canlı Prizma Spektrumu' paletini seçip '⚡ 3D YÜZEY KABARTMASI'nı açık tutun.",
        expectedResult:
          "Dönen kimyasal spiral dalgalar gerçek zamanlı normal haritalı yüzey kabartması ve kayan prizma renk bantlarıyla canlanır.",
        isPlus: true,
      },
      {
        label: "⚡ Oto-Kimyasal Morfogenez Sürüklenmesi",
        instruction:
          "'⚡ OTO-KİMYASAL MUTASYON'u açın, Mutasyon Hızını 1.2 civarına ayarlayın ve '⚡ KRİSTAL AĞ' kültürleri ekin.",
        expectedResult:
          "Gray-Scott $(F, k)$ faz diyagramı boyunca sürekli gezinme; labirentleri kendiliğinden bölünen beneklere, solitonlara ve kristal ağlara dönüştürür.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Chemical Basis of Morphogenesis",
        type: "paper",
        authorOrSource: "Alan M. Turing (1952)",
        url: "https://royalsocietypublishing.org/doi/10.1098/rstb.1952.0012",
        description:
          "Alan Turing'in biyolojide reaksiyon-difüzyon sistemlerini kuran dönüm noktası makalesi.",
      },
      {
        title:
          "Complex Patterns in a Simple System (Basit Bir Sistemde Karmaşık Desenler)",
        type: "paper",
        authorOrSource: "John E. Pearson (Science, 1993)",
        url: "https://www.science.org/doi/10.1126/science.261.5118.189",
        description:
          "Gray-Scott modelinde benek, çizgi ve spiral kaos faz uzaylarının sınıflandırılması.",
      },
    ],
  },
  "delaunay-voronoi": {
    id: "delaunay-voronoi",
    title: "Delaunay Üçgenlemesi & Voronoi İkilleri",
    tagline:
      "Hesaplamalı geometri, Bowyer-Watson boş çevreleyen çemberler ve Dirichlet bölüntüleri.",
    historicalContext:
      "Boris Delaunay 1934'te üçgenlemeyi tanımlarken, Georgy Voronoy 1908'de en yakın komşu uzamsal mozaiklemesini formüle etmiştir.",
    mathFormula:
      "(x - x_c)^2 + (y - y_c)^2 < R^2 \\implies \\text{Çember İçinde}",
    algorithmSummary:
      "Bowyer-Watson artımlı ekleme algoritmasını çember testleriyle uygular ve üçgen merkezlerini birleştirerek Voronoi kenarlarını çizer.",
    experiments: [
      {
        label: "Lloyd Merkez Düzeltmesi",
        instruction: "20 yeni nokta ekleyin ve art arda 'Lloyd Step'e basın.",
        expectedResult:
          "Düzensiz poligonların pürüzsüzleşip optimal bir altıgen bal peteği ağına dönüştüğünü görün.",
      },
    ],
    resources: [
      {
        title: "Sur la sphère vide (Boş Küre Üzerine)",
        type: "paper",
        authorOrSource: "Boris Delaunay (1934)",
        url: "https://en.wikipedia.org/wiki/Delaunay_triangulation",
        description:
          "Boş çevreleyen çember özelliğini tanımlayan orijinal matematik makalesi.",
      },
    ],
  },
  "audio-visualizer-3d": {
    id: "audio-visualizer-3d",
    title: "3D WebAudio Şelale & Lissajous Skopu",
    tagline:
      "Hızlı Fourier Dönüşümü (FFT) şelale spektrum arazisi ve X/Y faz korelasyonu.",
    historicalContext:
      "FFT 1965'te Cooley ve Tukey tarafından popülerleştirildi. Jules Antoine Lissajous 1857'de aynalar kullanarak harmonik eğri kesişimlerini gösterdi.",
    mathFormula:
      "X_k = \\sum_{n=0}^{N-1} x_n \\cdot e^{-i 2\\pi k n / N}, \\quad x(t) = A \\sin(a t + \\delta), \\; y(t) = B \\sin(b t)",
    algorithmSummary:
      "Gerçek zamanlı 128-bant FFT frekans spektrumu dilimlerini çıkararak 3D izometrik kayan araziye yansıtır.",
    experiments: [
      {
        label: "Lissajous Faz Halkası",
        instruction: "Modu 'Lissajous' yapın ve 'Synthwave Arp'ı seçin.",
        expectedResult:
          "Sentezleyicinin stereo ayrımıyla nefes alan geometrik Lissajous faz halkalarını gözlemleyin.",
      },
    ],
    resources: [
      {
        title:
          "An Algorithm for the Machine Calculation of Complex Fourier Series",
        type: "paper",
        authorOrSource: "James W. Cooley & John W. Tukey (1965)",
        url: "https://www.ams.org/journals/mcom/1965-19-090/S0025-5718-1965-0178586-1/",
        description:
          "Hızlı Fourier Dönüşümü (FFT) algoritmasını kuran çığır açıcı makale.",
      },
    ],
  },
  "strange-attractors-3d": {
    id: "strange-attractors-3d",
    title: "Garip Çekiciler & Kaotik Faz Manifoldları",
    tagline:
      "3D faz uzayında deterministik kaos, sürekli diferansiyel akış ve Lyapunov sonifikasyonu.",
    historicalContext:
      "Edward Lorenz, atmosferik konveksiyonu modellerken 1963'te kelebek çekicisini keşfetti. Masaya Aizawa, René Thomas ve Otto Rössler sınırlı kaotik topolojik manifoldlar kataloğunu genişletti.",
    mathFormula:
      "\\dot{x} = (z-b)x - dy, \\quad \\dot{y} = dx + (z-b)y, \\quad \\dot{z} = c + az - \\frac{z^3}{3} - (x^2+y^2)(1+ez) + fz x^3",
    algorithmSummary:
      "Sürekli non-lineer diferansiyel denklemleri 2. derece Runge-Kutta (Midpoint) yöntemiyle çözer. Yörüngeyi 3D uzayda döndürür ve parçacık hızlarını WebAudio frekans modülasyonuna bağlar.",
    experiments: [
      {
        label: "Aizawa Torusu Çökmesi",
        instruction:
          "Aizawa Torusu'nu seçin, Hızı 2.0x yapın ve kamerayı doğrudan Z-eksenine çevirin.",
        expectedResult:
          "Parçacıkların merkezi tekillikten geçerek dış toroid kabuğa fışkırdığı kaotik akışı gözlemleyin.",
      },
    ],
    resources: [
      {
        title: "Deterministic Nonperiodic Flow",
        type: "paper",
        authorOrSource: "Edward N. Lorenz (1963)",
        url: "https://journals.ametsoc.org/view/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml",
        description:
          "Kelebek çekicisi ve başlangıç koşullarına hassas bağımlılık üzerine temel makale.",
      },
    ],
  },
  "befunge-vm": {
    id: "befunge-vm",
    title: "Befunge-93 2D Kendi Kodunu Değiştiren Sanal Makine",
    tagline:
      "Toroidal 2D komut matrisi, self-modifying 'p'/'g' bellek modeli ve ezoterik hesaplama.",
    historicalContext:
      "1993 yılında Chris Pressey tarafından, 2 boyutlu bir komut imleci ve kendi kendini değiştiren kod mekanikleriyle derlenmesi en zor dili tasarlamak amacıyla icat edildi.",
    mathFormula:
      "\\text{IP}_{t+1} = (\\text{IP}_t + \\vec{v}) \\bmod (80, 25), \\quad \\text{Bellek}(y, x) \\leftarrow v \\; \\text{('p' komutu ile)}",
    algorithmSummary:
      "Komut imlecinin 4 yönde gezindiği, yığıt (stack) üzerinde işlemler yaptığı ve 'g' (oku) ile 'p' (yaz) komutlarıyla çalışma anında kendi kaynak kodunu değiştirdiği 80x25 toroidal sanal makine.",
    experiments: [
      {
        label: "Kendi Kodunu Basan Quine",
        instruction:
          "'02. Quine' seçin ve 300 Hz hızda '▶ RUN' butonuna basın.",
        expectedResult:
          "Komut imlecinin 'g' ile kendi ızgara koordinatlarını okuyup kaynak kodunu eksiksiz STDOUT çıkışına bastığını görün.",
      },
    ],
    resources: [
      {
        title: "Befunge-93 Dil Spesifikasyonu",
        type: "paper",
        authorOrSource: "Chris Pressey (Cat's Eye Technologies, 1993)",
        url: "https://catseye.tc/view/befunge-93/doc/Befunge-93.markdown",
        description:
          "Befunge sanal makinesinin orijinal mimari spesifikasyonu ve komut seti.",
      },
    ],
  },
  "poincare-hyperbolic": {
    id: "poincare-hyperbolic",
    title: "Poincaré Hiperbolik Disk & Öklid-Dışı Mozaikler",
    tagline:
      "Sonsuz hiperbolik geometri H², Möbius dönüşümleri ve düzenli {p, q} Schläfli mozaikleri.",
    historicalContext:
      "Henri Poincaré konformal disk modelini 1882'de tanıttı. M.C. Escher (Circle Limit I–IV) gibi sanatçılar sonsuzluğu sonlu bir daire içinde görselleştirmek için hiperbolik geometriyi kullandı.",
    mathFormula:
      "d(z_1, z_2) = 2 \\operatorname{artanh} \\left| \\frac{z_1 - z_2}{1 - z_1 \\bar{z}_2} \\right|, \\quad z \\mapsto \\frac{z - w}{1 - \\bar{w} z}, \\quad \\frac{1}{p} + \\frac{1}{q} < \\frac{1}{2}",
    algorithmSummary:
      "Ortogonal dairesel yaylar (geodezikler) çizerek düzenli hiperbolik çokgenler üretir ve karmaşık Möbius dönüşümleriyle tüm sonsuz düzlemi gerçek zamanlı olarak öteler.",
    experiments: [
      {
        label: "Möbius Bükümü & Merkezleme",
        instruction:
          "Diskin kenarına yakın bir noktaya tıklayıp sürükleyerek sonsuz küçük çokgenleri merkeze çekin.",
        expectedResult:
          "Şekillerin merkezde açı bozulması olmadan (konformal özellik) doğal Öklid oranlarına genişlediğini görün.",
      },
    ],
    resources: [
      {
        title: "Fuchsian Grupları Teorisi",
        type: "paper",
        authorOrSource: "Henri Poincaré (1882)",
        url: "https://mathshistory.st-andrews.ac.uk/Biographies/Poincare/",
        description:
          "Hiperbolik uzayın konformal temsillerini kuran Poincaré makalesi.",
      },
    ],
  },
  "quantum-walk": {
    id: "quantum-walk",
    title: "Kuantum Rastgele Yürüyüş & Dalga Çökmesi",
    tagline:
      "Hadamard kuantum para atışı, girişim tepeleri ve tıkla-ölç dalga fonksiyonu çökmesi.",
    historicalContext:
      "1993'te Aharonov, Davidovich ve Zagury tarafından ortaya atılan kuantum yürüyüşler, klasik yürüyüşlere göre kuadratik hızlanma sağlayarak kuantum arama algoritmalarının temelini oluşturur.",
    mathFormula:
      "\\hat{H} = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1 & 1 \\\\ 1 & -1\\end{pmatrix}, \\quad \\psi(x, t) = \\begin{pmatrix}\\alpha_x \\\\ \\beta_x\\end{pmatrix}, \\quad P(x) = |\\alpha_x|^2 + |\\beta_x|^2, \\quad \\sigma \\sim O(t)",
    algorithmSummary:
      "201 hücreli ızgara üzerinde Sol ve Sağ spin genliklerini korur. Üniter para ve öteleme operatörlerini uygulayarak yapıcı girişim dalga cepheleri oluşturur.",
    experiments: [
      {
        label: "Kuantum Dalga Cephesi Gözlemi",
        instruction:
          "Kuantum yürüyüşü t=40 adımına kadar çalıştırın, ardından tuvale tıklayın.",
        expectedResult:
          "Çok tepeli girişim dalgası, Geiger sayacı sesi eşliğinde anında tek bir klasik parçacık konumuna çöker.",
      },
    ],
    resources: [
      {
        title: "Quantum Random Walks",
        type: "paper",
        authorOrSource:
          "Y. Aharonov, L. Davidovich, & N. Zagury (Phys. Rev. A, 1993)",
        url: "https://journals.aps.org/pra/abstract/10.1103/PhysRevA.48.1687",
        description:
          "Ayrık-zamanlı kuantum rastgele yürüyüşleri tanımlayan öncü makale.",
      },
    ],
  },
  "lsystem-flora": {
    id: "lsystem-flora",
    title: "Lindenmayer Botaniği & Biçimsel Gramer",
    tagline:
      "Biçimsel yeniden yazım kuralları, özyinelemeli fraktal bitkiler ve harmonik Fibonacci rüzgâr çanları.",
    historicalContext:
      "1968'de Macar biyolog Aristid Lindenmayer tarafından bitki hücrelerinin, alglerin ve dallanma modellerinin büyümesini simüle etmek için geliştirildi.",
    mathFormula:
      "G = (V, \\Sigma, \\omega, P), \\quad \\omega = X, \\quad P = \\{ X \\to F+[[X]-X]-F[-FX]+X, \\; F \\to FF \\}",
    algorithmSummary:
      "Aksiyom dizgesi üzerinde paralel yeniden yazım kurallarını çalıştırır. Çıktı dizgesini Kaplumbağa grafikleri ve dal yığınları ile işler; rüzgâr salınımları ve pentatonik çan sesleriyle birleştirir.",
    experiments: [
      {
        label: "Rüzgâr Rezonans Patlaması",
        instruction:
          "'01. Organik Bitki'yi seçin, Rüzgâr Şiddetini 3.5 yapın ve İterasyonu 6'ya çıkarın.",
        expectedResult:
          "Bitki dallarının kaotik harmonik salınımlarla büküldüğünü ve rüzgâr tepe noktalarında pentatonik çan sesleri çaldığını gözlemleyin.",
      },
    ],
    resources: [
      {
        title: "Bitkilerin Algoritmik Güzelliği",
        type: "book",
        authorOrSource: "Przemyslaw Prusinkiewicz & Aristid Lindenmayer (1990)",
        url: "https://algorithmicbotany.org/papers/abop/abop.pdf",
        description:
          "Hesaplamalı botanik ve üretken L-sistemleri üzerine açık erişimli başyapıt.",
      },
    ],
  },
  "rule110-automata": {
    id: "rule110-automata",
    title: "Rule 110 Turing Çarpıştırıcı & 1D Otomata",
    tagline:
      "Wolfram 1D evrensel hesaplama, planör (glider) çarpışmaları ve eter filtresi.",
    historicalContext:
      "2004 yılında Matthew Cook, Stephen Wolfram'ın 1985 yılındaki hipotezini kanıtlayarak Rule 110'un planör parçacık etkileşimleriyle Turing-tam (evrensel) olduğunu ispatladı.",
    mathFormula:
      "x_i^{t+1} = f(x_{i-1}^t, x_i^t, x_{i+1}^t) = (\\text{Rule} \\gg (4 x_{i-1} + 2 x_i + x_{i+1})) \\land 1",
    algorithmSummary:
      "8-bitlik kural maskesini 3'lü komşuluklar üzerinde kaydırarak 1D hücresel otomatayı simüle eder. Geçmiş şelalesi akışı çizer ve periyodik arka planı filtreleyip planörleri aydınlatır.",
    experiments: [
      {
        label: "Eter Filtresiyle Planör İzolasyonu",
        instruction:
          "'01. Rule 110' seçin, '✨ ETHER FILTER: ON' yapın ve planör çarpışmalarını izleyin.",
        expectedResult:
          "14 hücrelik periyodik arka plan dokusu görsel olarak sıfırlanır, sadece hareket eden planörler ve mantıksal çarpışmalar aydınlanır.",
      },
    ],
    resources: [
      {
        title: "Universality in Elementary Cellular Automata",
        type: "paper",
        authorOrSource: "Matthew Cook (Complex Systems, 2004)",
        url: "https://www.complex-systems.com/abstracts/v15_i01_a01/",
        description:
          "1D Rule 110'un Turing tamlığını gösteren matematiksel ispat.",
      },
    ],
  },
  "bifurcation-chaos": {
    id: "bifurcation-chaos",
    title: "Feigenbaum Çatallanma Ağacı & Lojistik Kaos",
    tagline:
      "Periyot ikiye katlanma şelalesi, evrensel sabit δ ≈ 4.6692 ve Lyapunov sonifikasyonu.",
    historicalContext:
      "Mitchell Feigenbaum 1975'te tüm non-lineer sistemlerde periyot ikiye katlanma çatallanma oranlarının evrensel bir matematiksel sabite (δ ≈ 4.6692016) yaklaştığını keşfetti.",
    mathFormula:
      "x_{n+1} = r x_n (1 - x_n), \\quad \\delta = \\lim_{n\\to\\infty} \\frac{r_n - r_{n-1}}{r_{n+1} - r_n} \\approx 4.6692016, \\quad \\lambda = \\lim_{n\\to\\infty} \\frac{1}{n} \\sum_{i=0}^{n-1} \\ln |r(1 - 2x_i)|",
    algorithmSummary:
      "Lojistik haritayı r in [2.8, 4.0] aralığında iterasyona tabi tutar, geçiş durumlarını atlayarak çekici yörüngelerini ve Lyapunov üssünü görselleştirip akorlara dönüştürür.",
    experiments: [
      {
        label: "Periyot-3 Kararlılık Adası",
        instruction:
          "'03. Period-3 Island' (r ≈ 3.8284) seçin ve 3 belirgin beyaz dalın üzerine yakınlaştırma kutusu çizin.",
        expectedResult:
          "Kaotik denizin ortasında tüm çatallanma ağacının minyatür bir kopyasını gözlemleyin ('Üçlü periyot kaosu ima eder').",
      },
    ],
    resources: [
      {
        title: "Nonlinear Dönüşümler Sınıfı için Nicel Evrensellik",
        type: "paper",
        authorOrSource: "Mitchell J. Feigenbaum (J. Stat. Phys, 1978)",
        url: "https://link.springer.com/article/10.1007/BF01020332",
        description:
          "Düzenden kaosa geçişi yöneten evrensel ölçekleme sabitlerinin keşfi.",
      },
    ],
  },
  "victory-proofer": {
    id: "victory-proofer",
    title: "HMAC Jeton Denetleyici (Öz-Beyan)",
    tagline:
      "Anahtarlı Özet İleti Kimlik Doğrulama Kodu (HMAC), nonce ve yerel özet doğrulaması.",
    historicalContext:
      "1996 yılında Bellare, Canetti ve Krawczyk tarafından tanıtılan HMAC (RFC 2104), bir iletinin paylaşılan gizli anahtara sahip biri tarafından doğrulandığını kanıtlar. Bu garanti yalnızca anahtar gizli kaldığı sürece geçerlidir — burada anahtar istemci paketinin içinde gönderilir, dolayısıyla bu kurulum kimseyi doğrulayamaz ve jeton öz-beyana dayalı bir hatıradır.",
    mathFormula:
      "\\text{HMAC}(K, m) = H((K' \\oplus opad) \\mathbin{\\Vert} H((K' \\oplus ipad) \\mathbin{\\Vert} m))",
    algorithmSummary:
      "Yapılandırılmış zafer jetonlarını (RABBITHOLE-<TS_HEX>-<NONCE_HEX>-<SIG_HEX>) ayrıştırır, 32-bit zaman damgasını hesaplar ve HMAC-SHA256 özetini sunucuya ihtiyaç duymadan yerel olarak yeniden üretir. Yapıyı ve bit kaymasına karşı bütünlüğü doğrular — yazarlığı değil.",
    experiments: [
      {
        label: "Jeton Biçimi + Özet Denetimi",
        instruction:
          "Terminaldeki easter egg'den basılan jetonu yapıştırın — ya da kendiniz üretin; imzalama anahtarı sayfa paketinin içinde geliyor.",
        expectedResult:
          "Beyan edilen zaman damgası, UTC saati, entropi nonce değeri ve parçacık kutlaması anında dökülür. Bu öz-beyana dayalı bir hatıradır, yazarlık kanıtı değildir.",
      },
      {
        label: "Bit Kayması Tespiti",
        instruction:
          "Bir jetonun tek bir karakterini değiştirip Doğrula düğmesine tıklayın.",
        expectedResult:
          "Özet fonksiyonlarının çığ etkisi (avalanche effect) sayesinde özetin anında reddedildiğini görün. Bu, kazara bozulmayı yakalar — kasıtlı sahteciliği değil; sızan anahtar onu önemsiz kılar.",
      },
    ],
    resources: [
      {
        title:
          "RFC 2104: HMAC - İleti Kimlik Doğrulaması için Anahtarlı Özetleme",
        type: "rfc",
        authorOrSource: "H. Krawczyk, M. Bellare, R. Canetti (IETF, 1997)",
        url: "https://datatracker.ietf.org/doc/html/rfc2104",
        description:
          "HMAC'in tasarımını ve güvenlik kanıtlarını belirleyen resmi İnternet standardı.",
      },
      {
        title: "Bir Cypherpunk Manifestosu",
        type: "article",
        authorOrSource: "Eric Hughes (1993)",
        url: "https://www.activism.net/cypherpunk/manifesto.html",
        description:
          "Kriptografi, açık yazılım ve matematiksel mahremiyet üzerine kurucu manifesto.",
      },
    ],
  },
  "turing-tape-vm": TURING_LEARNING_TR,
};

export const localizedSandboxResources: Record<
  Locale,
  Record<string, SandboxLearningData>
> = {
  tr: trSandboxResources,
  en: enResources,
};
