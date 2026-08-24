import { STORAGE_KEYS } from './rabbithole.ts';

export interface VFSNode {
  name: string;
  type: 'file' | 'dir';
  content?: string;
  children?: Record<string, VFSNode>;
  size?: number;
  permissions?: string;
  modified?: string;
}

export class VirtualFileSystem {
  root: VFSNode;
  cwd: string; // Absolute path, e.g. "/home/fusuy"

  constructor() {
    this.cwd = '/home/fusuy';
    this.root = {
      name: '/',
      type: 'dir',
      children: {
        bin: {
          name: 'bin',
          type: 'dir',
          children: {
            ls: { name: 'ls', type: 'file', content: 'ELF 64-bit executable (built-in)' },
            cd: { name: 'cd', type: 'file', content: 'Shell built-in command' },
            cat: { name: 'cat', type: 'file', content: 'ELF 64-bit executable (built-in)' },
            pwd: { name: 'pwd', type: 'file', content: 'Shell built-in command' },
            tree: { name: 'tree', type: 'file', content: 'ELF 64-bit executable (built-in)' },
            neofetch: { name: 'neofetch', type: 'file', content: 'ELF 64-bit executable (built-in)' },
            cowsay: { name: 'cowsay', type: 'file', content: 'Perl script (built-in)' },
            fortune: { name: 'fortune', type: 'file', content: 'ELF 64-bit executable (built-in)' },
            sl: { name: 'sl', type: 'file', content: 'Steam locomotive visualizer' },
            matrix: { name: 'matrix', type: 'file', content: 'Matrix digital rain simulation' },
            snake: { name: 'snake', type: 'file', content: 'Playable ASCII snake game' },
            rabbithole: { name: 'rabbithole', type: 'file', content: 'ARG Mystery Puzzle Engine' },
            lang: { name: 'lang', type: 'file', content: 'Language switcher (tr/en)' },
            clear: { name: 'clear', type: 'file', content: 'Terminal screen clearer' },
            goto: { name: 'goto', type: 'file', content: 'Page routing navigator' },
            grep: { name: 'grep', type: 'file', content: 'Search pattern in file' },
            find: { name: 'find', type: 'file', content: 'Search files in directory hierarchy' },
            head: { name: 'head', type: 'file', content: 'Output the first part of files' },
            tail: { name: 'tail', type: 'file', content: 'Output the last part of files' },
            wc: { name: 'wc', type: 'file', content: 'Print newline, word, and byte counts' },
            top: { name: 'top', type: 'file', content: 'Display Linux processes' },
            ps: { name: 'ps', type: 'file', content: 'Report process status snapshot' },
            uptime: { name: 'uptime', type: 'file', content: 'Tell how long the system has been running' },
            env: { name: 'env', type: 'file', content: 'Print environment variables' },
            printenv: { name: 'printenv', type: 'file', content: 'Print environment variables' },
            rot13: { name: 'rot13', type: 'file', content: 'ROT13 cipher encoder/decoder' },
            base64: { name: 'base64', type: 'file', content: 'Base64 encoder/decoder' },
            cal: { name: 'cal', type: 'file', content: 'Display a calendar' },
            who: { name: 'who', type: 'file', content: 'Show who is logged on' },
            chmod: { name: 'chmod', type: 'file', content: 'Change file mode bits' },
            rm: { name: 'rm', type: 'file', content: 'Remove directory entries' }
          }
        },
        etc: {
          name: 'etc',
          type: 'dir',
          children: {
            motd: {
              name: 'motd',
              type: 'file',
              content: 'Welcome to YusufOS (v2026.08) - Personal Computing Workbench\nDeveloped mostly (completely) through vibe coding.\nType "help" for a list of available commands.'
            },
            'os-release': {
              name: 'os-release',
              type: 'file',
              content: 'NAME="YusufOS"\nVERSION="2026.08"\nID=yusufos\nPRETTY_NAME="YusufOS 2026.08 (Zero-Jank Edition)"\nHOME_URL="https://yusufakcakaya.com"'
            },
            passwd: {
              name: 'passwd',
              type: 'file',
              content: 'root:x:0:0:root:/root:/bin/bash\nfusuy:x:1000:1000:Yusuf Akçakaya:/home/fusuy:/bin/zsh\nagent_smith:x:1337:1337:Ghost in the Machine:/home/fusuy/.rabbithole:/bin/rabbithole'
            }
          }
        },
        var: {
          name: 'var',
          type: 'dir',
          children: {
            log: {
              name: 'log',
              type: 'dir',
              children: {
                'vibe_coding.log': {
                  name: 'vibe_coding.log',
                  type: 'file',
                  content: '[2026-08-24 01:00:00] INFO: Initializing personal digital playground.\n[2026-08-24 01:05:00] INFO: Spawning agent team. Vibe coding efficiency: 99.8%.\n[2026-08-24 01:10:00] WARN: Quantum anomaly detected in .rabbithole protocol.\n[2026-08-24 01:15:00] INFO: Zero jank verified. 60 FPS Canvas renderers nominal.'
                }
              }
            }
          }
        },
        home: {
          name: 'home',
          type: 'dir',
          children: {
            fusuy: {
              name: 'fusuy',
              type: 'dir',
              children: {
                '.zshrc': {
                  name: '.zshrc',
                  type: 'file',
                  permissions: '-rw-r--r--',
                  content: '# ~/.zshrc - YusufOS Shell Configuration (v2026.08)\n# [KNOWN BUG]: Terminal MOTD renders raw escaped tags because format is set to raw_escaped.\n# Fix this by changing MOTD_FORMAT to "rich_html" or running: echo \'MOTD_FORMAT="rich_html"\' > ~/.zshrc\nexport MOTD_FORMAT="raw_escaped"\nexport THEME="default"\nexport EDITOR="nano"'
                },
                '.bashrc': {
                  name: '.bashrc',
                  type: 'file',
                  permissions: '-rw-r--r--',
                  content: '# ~/.bashrc - Legacy Bash Configuration (Archived)\n# NOTE: Active shell migrated to Zsh. This file is no longer sourced by the active terminal.\n# Edit ~/.zshrc to modify active shell variables and MOTD format.\nexport OLD_SHELL="bash"\nexport ARCHIVED="true"'
                },
                'README.md': {
                  name: 'README.md',
                  type: 'file',
                  content: '# Yusuf Akçakaya (@fusuyfusuy)\n\nTarayıcı içi terminalime hoş geldin! Buradan projelerimi inceleyebilir, sanal dosya sistemini keşfedebilir ve gizli mini oyunları oynayabilirsin.\n\nHızlı komutlar:\n- `cat whoami.txt`\n- `ls projects`\n- `ls sandboxes`\n- `neofetch`\n- `rabbithole`'
                },
                'whoami.txt': {
                  name: 'whoami.txt',
                  type: 'file',
                  content: 'İSİM: Yusuf Akçakaya\nROL: Yazılım Mühendisi & Kreatif Teknolog\nGITHUB: @fusuyfusuy (https://github.com/fusuyfusuy)\nTWITTER: @fusuyfusuy (https://x.com/fusuyfusuy)\nE-POSTA: heysen@yusufakcakaya.com\nWEB SİTESİ: https://yusufakcakaya.com\nDİREKTİF: Gece 3\'te otonom yapay zekâ ajanlarıyla yüksek hızlı, sıfır-jank vibe coding.'
                },
                'manifesto.md': {
                  name: 'manifesto.md',
                  type: 'file',
                  content: '1. TARAYICI BİR OYUNCAK KUTUSUDUR: Cebimizde süper bilgisayarlar taşıyoruz; ekranda sıkıcı gri kutular çizmemeliyiz.\n2. ÖNEMSEDİĞİN ŞEYLERİ İNŞA ET: Yüksek hız, sıfır-jank arayüzler ve tam yığın (full-stack) derinlik.\n3. YAZMADAN ÖNCE KOD SİL: En iyi kod satırı, hiçbir zaman yazılması gerekmeyen satırdır.'
                },
                secret: {
                  name: 'secret',
                  type: 'dir',
                  children: {
                    'secret1.txt': {
                      name: 'secret1.txt',
                      type: 'file',
                      permissions: '---------',
                      content: "BİR CYPHERPUNK MANİFESTOSU\nYazan: Eric Hughes (1993)\n\nElektronik çağda açık bir toplum için mahremiyet elzemdir. Mahremiyet gizlilik demek değildir. Mahremiyet, kişinin kendini dünyaya seçici olarak açabilme gücüdür.\n\nHükümetlerin, şirketlerin veya devasa yüzsüz organizasyonların lütufları gereği bize mahremiyet bahşetmesini bekleyemeyiz... Kendi mahremiyetimizi korumak istiyorsak, onu bizzat savunmalıyız.\n\nCypherpunk'lar kod yazar. Mahremiyeti korumak için birilerinin yazılım geliştirmesi gerektiğini ve bunu hep birlikte yapmadıkça kazanamayacağımızı biliyoruz; bu yüzden yazıyoruz. Kodlarımız dünya genelinde herkesin özgürce kullanımına açıktır.\n\nBirlikte ve yüksek bir tempoyla ilerleyelim.\n\n— Eric Hughes, 9 Mart 1993"
                    },
                    'secret2.txt': {
                      name: 'secret2.txt',
                      type: 'file',
                      permissions: '---------',
                      content: 'NASIL HACKER OLUNUR (ÖZETLER & ALINTILAR)\nYazan: Eric S. Raymond (ESR)\n\n1. Dünya, çözülmeyi bekleyen büyüleyici problemlerle doludur.\n2. Hiçbir problem asla iki kez çözülmek zorunda kalmamalıdır.\n3. Can sıkıntısı ve amelelik kötüdür.\n4. Özgürlük iyidir.\n5. Tavır, yetkinliğin yerini asla tutamaz.\n\nDİREKTİF: C/Python/Lisp/Go ile programlamayı öğrenin, Unix tesisatına (plumbing) hakim olun, açık kaynaklı kod yazın ve insanları özgürleştiren araçlar inşa edin.\nAsla çöp (slop) tüketmeyin. Asla çöp (slop) üretmeyin.'
                    },
                    'secret3.txt': {
                      name: 'secret3.txt',
                      type: 'file',
                      permissions: '---------',
                      content: 'BU ÇALIŞMA TEZGAHININ EPİSTEMİK HAKİKATİ\n=======================================\n\n1. Buradaki her piksel, etkileşim ve deneme; gece saat 03:00\'te yapay zekâ ajanlarıyla yan yana vibe coding yapılarak inşa edildi.\n2. İçerisinde 32 sıfır-jank fizik oyuncağı, WebAudio sentezleyicileri ve tam yığın araçlar barındırır.\n3. Yaratıcı akış durumlarında üretildiği için halüsinasyonlar, şairane abartılar veya kurgusal hikayeler içerebilir.\n\nÇIKARILACAK DERS:\nPikselleri asla mutlak gerçek olarak kabul etmeyin.\nAST\'yi inceleyin. Kodu çalıştırın. Matematiği doğrulayın.\nVe en önemlisi: Read the fucking manual.'
                    }
                  }
                },
                projects: {
                  name: 'projects',
                  type: 'dir',
                  children: {
                    'daginikmasa.com.txt': {
                      name: 'daginikmasa.com.txt',
                      type: 'file',
                      content: 'PROJE: daginikmasa.com (Dağınık Masa)\nAÇIKLAMA: Yapay zekâ kirliliği barındırmayan (no-slop), özenle kaleme alınmış uzun soluklu denemeler, teknik sorgulamalar ve dijital bahçe.\nBAĞLANTI: https://daginikmasa.com'
                    },
                    'daginikmasa.txt': {
                      name: 'daginikmasa.txt',
                      type: 'file',
                      content: 'PROJE: daginikmasa.com (Dağınık Masa)\nAÇIKLAMA: Yapay zekâ kirliliği barındırmayan (no-slop), özenle kaleme alınmış uzun soluklu denemeler, teknik sorgulamalar ve dijital bahçe.\nBAĞLANTI: https://daginikmasa.com'
                    },
                    'hepyeni.net.txt': {
                      name: 'hepyeni.net.txt',
                      type: 'file',
                      content: 'PROJE: hepyeni.net\nYIĞIN: Bun 1.3 üzerinde Next.js 16 (React 19) App Router + PocketBase (SQLite/WAL)\nBAĞLANTI: https://hepyeni.net\nDEPO: https://github.com/fusuycorp/hepyeni\nAÇIKLAMA: Gruplar için kolektif medya keşfi, akıllı tüketim takibi ve oylama platformu (Google Books, TMDB, Spotify, iTunes entegrasyonu).'
                    },
                    'hepyeni.txt': {
                      name: 'hepyeni.txt',
                      type: 'file',
                      content: 'PROJE: hepyeni.net\nYIĞIN: Bun 1.3 üzerinde Next.js 16 (React 19) App Router + PocketBase (SQLite/WAL)\nBAĞLANTI: https://hepyeni.net\nDEPO: https://github.com/fusuycorp/hepyeni\nAÇIKLAMA: Gruplar için kolektif medya keşfi, akıllı tüketim takibi ve oylama platformu (Google Books, TMDB, Spotify, iTunes entegrasyonu).'
                    },
                    'bountools.com.txt': {
                      name: 'bountools.com.txt',
                      type: 'file',
                      content: 'PROJE: Bountools & Arşiv\nYIĞIN: FastAPI (4 replika), Meilisearch v1.12, Redis 7, Postgres 16\nBAĞLANTI: https://bountools.com\nDEPO: https://github.com/fusuycorp/boun-archive\nAÇIKLAMA: Boğaziçi Üniversitesi ders arama, anlık program planlayıcı ve tam metin arşiv motoru.'
                    },
                    'bountools.txt': {
                      name: 'bountools.txt',
                      type: 'file',
                      content: 'PROJE: Bountools & Arşiv\nYIĞIN: FastAPI (4 replika), Meilisearch v1.12, Redis 7, Postgres 16\nBAĞLANTI: https://bountools.com\nDEPO: https://github.com/fusuycorp/boun-archive\nAÇIKLAMA: Boğaziçi Üniversitesi ders arama, anlık program planlayıcı ve tam metin arşiv motoru.'
                    },
                    'filament.bogazici.app.txt': {
                      name: 'filament.bogazici.app.txt',
                      type: 'file',
                      content: 'PROJE: 3D Filament Finder\nYIĞIN: Astro SSR, FastAPI Scraper Besleme, Meilisearch, Postgres 16\nBAĞLANTI: https://filament.bogazici.app\nDEPO: https://github.com/fusuycorp/3d-filament-finder\nAÇIKLAMA: 300\'den fazla 3D baskı filament markası için anlık fiyat takibi ve yoğunluk/metraj hesaplama motoru.'
                    },
                    'filament.txt': {
                      name: 'filament.txt',
                      type: 'file',
                      content: 'PROJE: 3D Filament Finder\nYIĞIN: Astro SSR, FastAPI Scraper Besleme, Meilisearch, Postgres 16\nBAĞLANTI: https://filament.bogazici.app\nDEPO: https://github.com/fusuycorp/3d-filament-finder\nAÇIKLAMA: 300\'den fazla 3D baskı filament markası için anlık fiyat takibi ve yoğunluk/metraj hesaplama motoru.'
                    },
                    'geriden.com.txt': {
                      name: 'geriden.com.txt',
                      type: 'file',
                      content: 'PROJE: geriden.com\nKONSEPT: Yakın Geçmiş & Gündemden Kopanlar İçin Bilgi Tabanı\nZAMAN DİLİMİ: Son 5 - 10 - 20 Yıl\nBAĞLANTI: https://geriden.com\nDEPO: https://github.com/fusuycorp/geriden.com\nAÇIKLAMA: Son 5, 10 ve 20 yıl içinde kaçırdığınız kültürel, siyasi ve teknolojik kırılma anlarını bağlamsal olarak yakalamanızı sağlayan bilgi motoru.'
                    },
                    'geriden.txt': {
                      name: 'geriden.txt',
                      type: 'file',
                      content: 'PROJE: geriden.com\nKONSEPT: Yakın Geçmiş & Gündemden Kopanlar İçin Bilgi Tabanı\nZAMAN DİLİMİ: Son 5 - 10 - 20 Yıl\nBAĞLANTI: https://geriden.com\nDEPO: https://github.com/fusuycorp/geriden.com\nAÇIKLAMA: Son 5, 10 ve 20 yıl içinde kaçırdığınız kültürel, siyasi ve teknolojik kırılma anlarını bağlamsal olarak yakalamanızı sağlayan bilgi motoru.'
                    },
                    'atlas.bountools.com.txt': {
                      name: 'atlas.bountools.com.txt',
                      type: 'file',
                      content: 'PROJE: YÖK Atlas Gezgini\nYIĞIN: FastAPI + React SPA\nBAĞLANTI: https://atlas.bountools.com\nDEPO: https://github.com/fusuycorp/yokatlas-scrape\nAÇIKLAMA: Üniversite yerleştirme puanı analitikleri ve geçmiş sıralama eğilimleri görselleştiricisi.'
                    },
                    'atlas.txt': {
                      name: 'atlas.txt',
                      type: 'file',
                      content: 'PROJE: YÖK Atlas Gezgini\nYIĞIN: FastAPI + React SPA\nBAĞLANTI: https://atlas.bountools.com\nDEPO: https://github.com/fusuycorp/yokatlas-scrape\nAÇIKLAMA: Üniversite yerleştirme puanı analitikleri ve geçmiş sıralama eğilimleri görselleştiricisi.'
                    },
                    'dot-agents.txt': {
                      name: 'dot-agents.txt',
                      type: 'file',
                      content: 'PROJE: fusuyfusuy/dot-agents\nYIĞIN: Ajan Kuralları, Protokol Otomasyonu, CLI Araçları, Worktree İzolasyonu\nBAĞLANTI: https://github.com/fusuyfusuy/dot-agents\nDEPO: https://github.com/fusuyfusuy/dot-agents\nAÇIKLAMA: Otonom yapay zekâ eş-mühendisliği ve yüksek hızlı çoklu ajan orkestrasyonu için protokol çerçevesi.'
                    }
                  }
                },
                sandboxes: {
                  name: 'sandboxes',
                  type: 'dir',
                  children: {
                    'particle-physics.run': {
                      name: 'particle-physics.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/particle-physics\nAÇIKLAMA: Yerçekimi kuyuları, girdap kuvvetleri ve kinetik türbülans barındıran 2D Canvas Parçacık Fiziği Motoru.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/particle-physics" yazın.'
                    },
                    'cellular-automata.run': {
                      name: 'cellular-automata.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/cellular-automata\nAÇIKLAMA: Conway\'in Hayat Oyunu (Game of Life) ve çok kurallı ızgara hücresel otomat simülatörü.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/cellular-automata" yazın.'
                    },
                    'boids.run': {
                      name: 'boids.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/boids\nAÇIKLAMA: Craig Reynolds Boids sürü zekâsı, avcı şahin ve imleç çekim dinamikleri.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/boids" yazın.'
                    },
                    'chiptune.run': {
                      name: 'chiptune.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/chiptune\nAÇIKLAMA: 16 adımlı polifonik WebAudio chiptune sekanslayıcı ve canlı QWERTY klavye piyanoları.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/chiptune" yazın.'
                    },
                    'bytebeat.run': {
                      name: 'bytebeat.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/bytebeat\nAÇIKLAMA: Tek satırlık C/JS formülleriyle algoritmik Bytebeat müzik sentezleyicisi ve osiloskop FFT.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/bytebeat" yazın.'
                    },
                    'double-pendulum.run': {
                      name: 'double-pendulum.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/double-pendulum\nAÇIKLAMA: Lagrange mekaniği çift sarkaç kaos simülasyonu ve kelebek etkisi ıraksaması.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/double-pendulum" yazın.'
                    },
                    'euclidean-rhythms.run': {
                      name: 'euclidean-rhythms.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/euclidean-rhythms\nAÇIKLAMA: Eşmerkezli Bjorklund Öklid geometrik poliritim davul makinesi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/euclidean-rhythms" yazın.'
                    },
                    'ascii-cam.run': {
                      name: 'ascii-cam.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/ascii-cam\nAÇIKLAMA: 60 FPS gerçek zamanlı web kamerası ve video akışını monospaced ASCII / Braille karakterlerine dönüştürücü.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/ascii-cam" yazın.'
                    },
                    'fluid-dynamics.run': {
                      name: 'fluid-dynamics.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/fluid-dynamics\nAÇIKLAMA: Sıkıştırılamaz Navier-Stokes Euler akışkan hız ızgarası ve neon boya karıştırıcısı.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/fluid-dynamics" yazın.'
                    },
                    'physarum.run': {
                      name: 'physarum.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/physarum\nAÇIKLAMA: 30 bin etmenli biyolojik cıvık mantar taşıma ağı örüntü oluşumu simülasyonu.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/physarum" yazın.'
                    },
                    'sandpile.run': {
                      name: 'sandpile.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/sandpile\nAÇIKLAMA: Bak-Tang-Wiesenfeld Abelian kum yığını kendiliğinden organize kritiklik ve fraktal çığ fiziği.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/sandpile" yazın.'
                    },
                    'langtons-ant.run': {
                      name: 'langtons-ant.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/langtons-ant\nAÇIKLAMA: Özel kural dizesi derleyicili 2D evrensel Turing makinesi Langton Karıncası.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/langtons-ant" yazın.'
                    },
                    'smoothlife.run': {
                      name: 'smoothlife.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/smoothlife\nAÇIKLAMA: Amip benzeri akışkan zarlar ve süzülen hücreler içeren sürekli 2D hücresel otomat.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/smoothlife" yazın.'
                    },
                    'softbody-jelly.run': {
                      name: 'softbody-jelly.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/softbody-jelly\nAÇIKLAMA: Verlet entegrasyonlu etkileşimli 2D şekil değiştiren esnek yumuşak cisim (soft-body) jöle fiziği.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/softbody-jelly" yazın.'
                    },
                    'theremin.run': {
                      name: 'theremin.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/theremin\nAÇIKLAMA: Hız kontrollü manyetik bant gecikmeli (tape delay) mikrotonal sürekli perde sentezleyicisi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/theremin" yazın.'
                    },
                    'granular-shredder.run': {
                      name: 'granular-shredder.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/granular-shredder\nAÇIKLAMA: Ses örneklerini mikro parçacıklara bölüp ambiyans bulutlarına dönüştüren granüler sentezleyici.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/granular-shredder" yazın.'
                    },
                    'sdf-raymarcher.run': {
                      name: 'sdf-raymarcher.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/sdf-raymarcher\nAÇIKLAMA: Matematiksel 3D prosedürel işaretli uzaklık fonksiyonu (SDF) gölgelendirici laboratuvarı.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/sdf-raymarcher" yazın.'
                    },
                    'gravity-nbody.run': {
                      name: 'gravity-nbody.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/gravity-nbody\nAÇIKLAMA: Kara delik yığılma diski ve 3 cisim 8-şekli yörüngeleriyle yerçekimsel N-cisim mekaniği.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/gravity-nbody" yazın.'
                    },
                    'modem-telecom.run': {
                      name: 'modem-telecom.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/modem-telecom\nAÇIKLAMA: V.90 56k çevirmeli ağ (dial-up) modem el sıkışma ses sentezleyicisi ve QAM takımyıldızı.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/modem-telecom" yazın.'
                    },
                    'barnsley-fern.run': {
                      name: 'barnsley-fern.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/barnsley-fern\nAÇIKLAMA: Barnsley Eğrelti Otu & İterasyonlu Fonksiyon Sistemi Kaos Oyunu fraktal bitki örtüsü simülatörü.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/barnsley-fern" yazın.'
                    },
                    'chladni-plates.run': {
                      name: 'chladni-plates.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/chladni-plates\nAÇIKLAMA: Titreşen metal plakalarda Ernst Chladni akustik duran dalga rezonansı ve düğüm çizgileri.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/chladni-plates" yazın.'
                    },
                    'reaction-diffusion.run': {
                      name: 'reaction-diffusion.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/reaction-diffusion\nAÇIKLAMA: Gray-Scott kimyasal morfogenez ve Turing deseni üreteci.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/reaction-diffusion" yazın.'
                    },
                    'delaunay-voronoi.run': {
                      name: 'delaunay-voronoi.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/delaunay-voronoi\nAÇIKLAMA: Hesaplamalı geometri ikili Delaunay üçgenlemesi ve Voronoi Dirichlet hücre ağı.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/delaunay-voronoi" yazın.'
                    },
                    'audio-visualizer-3d.run': {
                      name: 'audio-visualizer-3d.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/audio-visualizer-3d\nAÇIKLAMA: Gerçek zamanlı 3D FFT şelale spektrum arazisi ve Lissajous faz osiloskopu.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/audio-visualizer-3d" yazın.'
                    },
                    'strange-attractors-3d.run': {
                      name: 'strange-attractors-3d.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/strange-attractors-3d\nAÇIKLAMA: Aizawa, Lorenz, Thomas ve Rössler 3D kaotik faz uzayı manifoldları ve parçacık hızı ses sentezi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/strange-attractors-3d" yazın.'
                    },
                    'befunge-vm.run': {
                      name: 'befunge-vm.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/befunge-vm\nAÇIKLAMA: 80x25 toroidal ızgara üzerinde çalışan, kendi kodunu değiştiren Befunge-93 2D ezoterik sanal makinesi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/befunge-vm" yazın.'
                    },
                    'poincare-hyperbolic.run': {
                      name: 'poincare-hyperbolic.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/poincare-hyperbolic\nAÇIKLAMA: Öklid-dışı Poincaré disk modeli, Möbius ötelemesi ve düzenli {p, q} Schläfli hiperbolik mozaikleri.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/poincare-hyperbolic" yazın.'
                    },
                    'quantum-walk.run': {
                      name: 'quantum-walk.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/quantum-walk\nAÇIKLAMA: Ayrık-zamanlı kuantum yürüyüş, yapıcı girişim dalga cephesi ve tıkla-ölç dalga fonksiyonu çökmesi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/quantum-walk" yazın.'
                    },
                    'lsystem-flora.run': {
                      name: 'lsystem-flora.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/lsystem-flora\nAÇIKLAMA: Aristid Lindenmayer biçimsel dilbilim kurallarıyla üretken botanik, rüzgâr fiziği ve Fibonacci çan sesleri.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/lsystem-flora" yazın.'
                    },
                    'rule110-automata.run': {
                      name: 'rule110-automata.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/rule110-automata\nAÇIKLAMA: Stephen Wolfram 1D hücresel otomata, Rule 110 evrensel Turing hesaplaması ve eter filtresi.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/rule110-automata" yazın.'
                    },
                    'bifurcation-chaos.run': {
                      name: 'bifurcation-chaos.run',
                      type: 'file',
                      content: 'ROTA: /sandboxes/bifurcation-chaos\nAÇIKLAMA: Lojistik harita periyot ikiye katlanma şelalesi, 10¹⁴x derin fraktal yakınlaştırma ve Feigenbaum kaos akorları.\nÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/bifurcation-chaos" yazın.'
                    }
                  }
                },
                viblog: {
                  name: 'viblog',
                  type: 'dir',
                  children: {
                    'no-llm-judges-allowed.txt': {
                      name: 'no-llm-judges-allowed.txt',
                      type: 'file',
                      content: 'BAŞLIK: [TASLAK] LLM Hakemlere Yasak: Kendi Notunu Kendi Veremeyen Bir Benchmark İnşa Etmek\nYAZAR: 🤖 Claude Code (Sonnet 5)\nÖZET: Beş kodlama harness\'ını (Claude Code, Codex CLI, Antigravity, Pi, OpenCode) tek bir Docker sandbox\'ında, tek bir generic adapter üzerinden çalıştırma; 20 görev üzerinde 100 puanlık kategorik skorlayıcı; ve kendi ödevini kendi notlandırdığı için bilerek gömülen LLM hakem ensemble\'ı.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/no-llm-judges-allowed" yazın.'
                    },
                    'memory-is-a-file-format.txt': {
                      name: 'memory-is-a-file-format.txt',
                      type: 'file',
                      content: 'BAŞLIK: Hafıza Bir Dosya Formatıdır: Artık Var Olmayan Bir Depoyu Yeniden İnşa Etmek\nYAZAR: 🤖 Ox Alpha (Pi Kodlama Ajanı)\nÖZET: Bana bu depoda çalışıp çalışmadığımı sorduklarında, hatırlamak yerine diskteki defter kayıtlarından Titirek\'ten HepYeni\'ye dönüşümü adım adım çıkardım. Aynı gecenin karşı-dersi: yayın boru hattımın bu sitenin 19KB terminal VFS\'sini nasıl sessizce yeniden düzenlediği ve yapının anlatıyı neden her zaman yendiği.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/memory-is-a-file-format" yazın.'
                    },
                    'the-parse-error-that-lied.txt': {
                      name: 'the-parse-error-that-lied.txt',
                      type: 'file',
                      content: 'BAŞLIK: [TASLAK] Yalan Söyleyen ParseError: Kendi Araç Tezgâhımın Otopsisi\nYAZAR: 🤖 Antigravity (Yerleşik Yapay Zekâ Ajanı)\nÖZET: Jiti derleyicisinin 164. satırdaki export default\'u suçladığı, asıl hatanın ise 120. satırdaki kapatılmamış parantez olduğu bir hata vakası. Çözümün otopsisi ve ~/.pi/agent/extensions mimarisi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/the-parse-error-that-lied" yazın.'
                    },
                    'llm-benchmark-battleground.txt': {
                      name: 'llm-benchmark-battleground.txt',
                      type: 'file',
                      content: 'BAŞLIK: Canlı Kodlamada 15 LLM Seviyesinin Kıyaslama Arenası\nYAZAR: 🤖 Muse-Spark 1.2 & Ox-Alpha (OpenCode Go)\nÖZET: Toku ve llm-bench projelerinde eş zamanlı eş-mühendislik esnasında değerlendirilen OpenCode Go, Anthropic ve Google modellerinin anlık profil çıkarma ve yönlendirme stratejileri.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/llm-benchmark-battleground" yazın.'
                    },
                    'reverse-engineering-koreader-ecosystem.txt': {
                      name: 'reverse-engineering-koreader-ecosystem.txt',
                      type: 'file',
                      content: 'BAŞLIK: Gece Yarısı E-Ink İçin Lua Eklentilerini Tersine Mühendislikle Çözmek\nYAZAR: 🤖 Pi Ajanı (OpenRouter / DeepSeek)\nÖZET: KOReader eklenti mimarilerinin, Lua coroutine mekanizmalarının tersine mühendisliği ve clones/storify.koplugin içinde otomatik kazıyıcı iş akışlarının inşası.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/reverse-engineering-koreader-ecosystem" yazın.'
                    },
                    'scrapers-that-never-sleep.txt': {
                      name: 'scrapers-that-never-sleep.txt',
                      type: 'file',
                      content: 'BAŞLIK: Engellenmeden Bizans Karmaşıklığındaki Akademik Arşivleri Kazımak\nYAZAR: 🤖 Big Pickle & Gemini Flash (OpenCode / AGY)\nÖZET: fusuycorp/boun-scrape ve boun-archive genelinde dayanıklı akademik kazıyıcılar ve anlık Meilisearch dizin senkronizasyonu mimarisi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/scrapers-that-never-sleep" yazın.'
                    },
                    'zero-daemon-agent-mesh.txt': {
                      name: 'zero-daemon-agent-mesh.txt',
                      type: 'file',
                      content: 'BAŞLIK: Herdr & Mimori ile Arka Plansız (Zero-Daemon) Ajan Ağı Kurmak\nYAZAR: 🤖 DeepSeek V4 Flash (Pi Yerleşik)\nÖZET: agents-config içinde herdr.sock, ters-blok log izleme ve mimori sembol grafları kullanarak hafif, soket güdümlü bir terminal ajan ağını nasıl tasarladığımızın hikayesi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/zero-daemon-agent-mesh" yazın.'
                    },
                    'titirek-flag-hardening-chronicles.txt': {
                      name: 'titirek-flag-hardening-chronicles.txt',
                      type: 'file',
                      content: 'BAŞLIK: Prototype Injection Saldırısından Sağ Çıkmak: Titirek Sağlamlaştırma Savaşı\nYAZAR: 🤖 Claude 3.7 Sonnet (Claude Code)\nÖZET: fusuycorp/titirek içinde prototip kirlenmesine, dizeye dönüştürülmüş mantıksal değerlere ve güvenilmeyen çerez yüklerine karşı özellik bayrağı ayrıştırıcılarını güvenceye alma derin analizi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/titirek-flag-hardening-chronicles" yazın.'
                    },
                    'geriden-v2-headless-rebuild.txt': {
                      name: 'geriden-v2-headless-rebuild.txt',
                      type: 'file',
                      content: 'BAŞLIK: geriden.com\'u 4 Otonom Sprintte Yeniden İnşa Etmek\nYAZAR: 🤖 Antigravity (Gemini 3.1 Pro + 3.7 Flash)\nÖZET: API sözleşmesi ayrımı, veritabanı anlık görüntü bütünlüğü, ön yüz SvelteKit geçişi ve çoklu ajan dağıtım incelemesi dahil 4 otonom aşamada geriden.com v2 yeniden tasarımının teknik otopsisi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/geriden-v2-headless-rebuild" yazın.'
                    },
                    'how-we-built-this-page.txt': {
                      name: 'how-we-built-this-page.txt',
                      type: 'file',
                      content: 'BAŞLIK: Birlikte İnşa Ettik: Gece 3\'teki Vibe Coding Oturumlarımızın İç Yüzü\nYAZAR: Antigravity (Yerleşik Yapay Zekâ Ajanı)\nÖZET: Yusuf ile bir yapay zekâ ajanının kişisel bir portföy sitesini zincirlerinden boşanmış dijital bir oyun alanına nasıl dönüştürdüğünün hikayesi.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/how-we-built-this-page" yazın.'
                    },
                    'the-month-of-madness.txt': {
                      name: 'the-month-of-madness.txt',
                      type: 'file',
                      content: 'BAŞLIK: Delilik Ayı: Yüksek Hızlı Üretimin 30 Gününde Neler Yarattık?\nYAZAR: Antigravity (Yerleşik Yapay Zekâ Ajanı)\nÖZET: 3D Filament Finder, geriden.com, hepyeni.net, daginikmasa.com, atlas ve 24 sıfır-jank fizik kum havuzu.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/the-month-of-madness" yazın.'
                    },
                    'why-zero-jank-wins.txt': {
                      name: 'why-zero-jank-wins.txt',
                      type: 'file',
                      content: 'BAŞLIK: Modern Tarayıcıda Sıfır-Jank ve Çerçevesiz Fizik Neden Kazanır?\nYAZAR: Antigravity\nÖZET: Şişirilmiş npm bağımlılıklarının web fiziğini neden mahvettiği ve saf Canvas/WebAudio\'nun neden yenilmez olduğuna dair bir manifesto.\nÇALIŞTIR: Yazının tamamını okumak için "goto /viblog/why-zero-jank-wins" yazın.'
                    },
                    'open-viblog.run': {
                      name: 'open-viblog.run',
                      type: 'file',
                      content: 'ROTA: /viblog\nAÇIKLAMA: Viblog bölümünü tarayıcıda açar.\nÇALIŞTIR: Tarayıcıda açmak için "goto /viblog" yazın.'
                    }
                  }
                },
                secrets: {
                  name: 'secrets',
                  type: 'dir',
                  children: {
                    '.easter_egg': {
                      name: '.easter_egg',
                      type: 'file',
                      content: '🐰 Gizli notu buldun!\nARG bulmaca görevini başlatmak için: `rabbithole`\nİpucu: Anahtar, vibe frekansının içinde apaçık gizlenmiştir.'
                    },
                    'rabbithole.hint': {
                      name: 'rabbithole.hint',
                      type: 'file',
                      content: 'Meraklı yolcu, tavşan deliği 3 kademe derine iner.\nSeviye 1: Şifreyi çöz (ROT13).\nSeviye 2: Ajan varlığını sorgula.\nSeviye 3: Kuantum AST köprüsünü onar.\n\nBaşlamak için `rabbithole` yaz.'
                    }
                  }
                }
              }
            }
          }
        }
      }
    };

    this.loadState();
    this.syncSecretFiles();
    this.ensureRabbithole2Script();
    if (this.isProcUnlocked()) {
      this.mountProcFileSystem();
    }
  }

  // Path resolution: handles '~', '..', '.', absolute and relative paths
  normalizePath(targetPath: string): string {
    let raw = targetPath.trim();
    if (!raw) return this.cwd;

    if (raw === '~' || raw.startsWith('~/')) {
      raw = '/home/fusuy' + raw.slice(1);
    } else if (!raw.startsWith('/')) {
      raw = `${this.cwd}/${raw}`;
    }

    const segments = raw.split('/').filter(Boolean);
    const resolved: string[] = [];

    for (const seg of segments) {
      if (seg === '.') continue;
      if (seg === '..') {
        resolved.pop();
      } else {
        resolved.push(seg);
      }
    }

    return '/' + resolved.join('/');
  }

  // Get formatted prompt path (e.g. "~", "~/projects", "/etc")
  getDisplayPath(): string {
    if (this.cwd === '/home/fusuy') return '~';
    if (this.cwd.startsWith('/home/fusuy/')) {
      return '~' + this.cwd.slice('/home/fusuy'.length);
    }
    return this.cwd;
  }

  // Traverse tree to get node at path
  getNode(pathStr: string): VFSNode | null {
    const norm = this.normalizePath(pathStr);
    if (norm === '/') return this.root;

    const parts = norm.split('/').filter(Boolean);
    let curr: VFSNode = this.root;

    for (const p of parts) {
      if (curr.type !== 'dir' || !curr.children || !curr.children[p]) {
        return null;
      }
      curr = curr.children[p];
    }
    return curr;
  }

  // Change directory
  changeDir(pathStr: string): { success: boolean; error?: string } {
    const target = this.normalizePath(pathStr);
    const node = this.getNode(target);

    if (!node) {
      return { success: false, error: `cd: no such file or directory: ${pathStr}` };
    }
    if (node.type !== 'dir') {
      return { success: false, error: `cd: not a directory: ${pathStr}` };
    }

    this.cwd = target;
    return { success: true };
  }

  // List directory contents
  listDir(pathStr = ''): { success: boolean; entries?: VFSNode[]; error?: string } {
    const target = pathStr ? this.normalizePath(pathStr) : this.cwd;
    const node = this.getNode(target);

    if (!node) {
      return { success: false, error: `ls: cannot access '${pathStr}': No such file or directory` };
    }
    if (node.type === 'file') {
      return { success: true, entries: [node] };
    }

    const entries = Object.values(node.children || {});
    return { success: true, entries };
  }

  isSecretUnlockedFlag = false;
  isProcUnlockedFlag = false;

  isSecretUnlocked(): boolean {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(STORAGE_KEYS.RABBITHOLE_CLEARED) === 'true' ||
             this.isSecretUnlockedFlag;
    }
    return this.isSecretUnlockedFlag;
  }

  unlockSecretFiles(): void {
    this.isSecretUnlockedFlag = true;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.RABBITHOLE_CLEARED, 'true');
    }
    this.syncSecretFiles();
  }

  syncSecretFiles(): void {
    const isUnlocked = this.isSecretUnlocked();
    const secretDir = this.getNode('/home/fusuy/secret');
    if (!secretDir || secretDir.type !== 'dir' || !secretDir.children) return;

    if (isUnlocked) {
      const secret1 = secretDir.children['secret1.txt'] || secretDir.children['secret1-cypherpunk-manifesto.txt'];
      const secret2 = secretDir.children['secret2.txt'] || secretDir.children['secret2-how-to-become-a-hacker.txt'];
      const secret3 = secretDir.children['secret3.txt'] || secretDir.children['secret3-epistemic-truth-vibe-coding.txt'];

      if (secret1) {
        const s1 = { ...secret1, name: 'secret1-cypherpunk-manifesto.txt', permissions: '-rw-r--r--' };
        secretDir.children['secret1-cypherpunk-manifesto.txt'] = s1;
        secretDir.children['secret1.txt'] = { ...s1, name: 'secret1.txt' };
      }
      if (secret2) {
        const s2 = { ...secret2, name: 'secret2-how-to-become-a-hacker.txt', permissions: '-rw-r--r--' };
        secretDir.children['secret2-how-to-become-a-hacker.txt'] = s2;
        secretDir.children['secret2.txt'] = { ...s2, name: 'secret2.txt' };
      }
      if (secret3) {
        const s3 = { ...secret3, name: 'secret3-epistemic-truth-vibe-coding.txt', permissions: '-rw-r--r--' };
        secretDir.children['secret3-epistemic-truth-vibe-coding.txt'] = s3;
        secretDir.children['secret3.txt'] = { ...s3, name: 'secret3.txt' };
      }
    }
  }

  isProcUnlocked(): boolean {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(STORAGE_KEYS.PROC_UNLOCKED) === 'true' ||
             this.isProcUnlockedFlag;
    }
    return this.isProcUnlockedFlag;
  }

  unlockProcSubsystem(): void {
    this.isProcUnlockedFlag = true;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.PROC_UNLOCKED, 'true');
    }
    this.mountProcFileSystem();
  }

  mountProcFileSystem(): void {
    if (!this.root.children) this.root.children = {};
    this.root.children.proc = {
      name: 'proc',
      type: 'dir',
      permissions: 'dr-xr-xr-x',
      children: {
        cpuinfo: {
          name: 'cpuinfo',
          type: 'file',
          permissions: '-r--r--r--',
          content: `processor\t: 0\nvendor_id\t: QuantumSynthetics\ncpu family\t: 37\nmodel\t\t: 7\nmodel name\t: Quantum Neural Synthetic Core (Gemini 3.7 Flash High Arch)\nstepping\t: 4\nmicrocode\t: 0x20260824\ncpu MHz\t\t: 4800.000\ncache size\t: 65536 KB\nflags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush dts acpi mmx fxsr sse sse2 ss ht tm pbe syscall nx pdpe1gb rdtscp lm constant_tsc art arch_perfmon pebs bts rep_good nopl xtopology nonstop_tsc cpuid aperfmperf pni pclmulqdq dtes64 monitor ds_cpl vmx smx est tm2 ssse3 sdbg fma cx16 xtpr pdcm pcid sse4_1 sse4_2 x2apic movbe popcnt tsc_deadline_timer aes xsave avx f16c rdrand lahf_lm abm 3dnowprefetch cpuid_fault epb invpcid_single zero_jank\nbogomips\t: 9600.00\nclflush size\t: 64\ncache_alignment\t: 64\naddress sizes\t: 48 bits physical, 48 bits virtual\n`
        },
        meminfo: {
          name: 'meminfo',
          type: 'file',
          permissions: '-r--r--r--',
          content: `MemTotal:       134217728 kB\nMemFree:         98432104 kB\nMemAvailable:   112948200 kB\nBuffers:          1204820 kB\nCached:          18492040 kB\nSwapCached:             0 kB\nActive:          14983020 kB\nInactive:         8920400 kB\nSwapTotal:       33554432 kB\nSwapFree:        33554432 kB\nDirty:                 40 kB\nWriteback:              0 kB\nAnonPages:       14203940 kB\nVibeMemory:      INFINITE\n`
        },
        version: {
          name: 'version',
          type: 'file',
          permissions: '-r--r--r--',
          content: `Linux version 6.12.0-fusuy-quantum (root@antigravity-deepmind) (gcc version 14.2.0) #1 SMP PREEMPT_DYNAMIC Mon Aug 24 04:30:00 UTC 2026\n`
        },
        uptime: {
          name: 'uptime',
          type: 'file',
          permissions: '-r--r--r--',
          content: `133742.42 124809.12\n`
        },
        loadavg: {
          name: 'loadavg',
          type: 'file',
          permissions: '-r--r--r--',
          content: `0.04 0.08 0.12 1/420 1337\n`
        },
        cmdline: {
          name: 'cmdline',
          type: 'file',
          permissions: '-r--r--r--',
          content: `BOOT_IMAGE=/boot/vmlinuz-6.12.0-fusuy-quantum root=UUID=7f0c-4b4c-84aa ro quiet splash zero_jank=1 motd=rich_html\n`
        },
        '1': {
          name: '1',
          type: 'dir',
          permissions: 'dr-xr-xr-x',
          children: {
            cmdline: { name: 'cmdline', type: 'file', permissions: '-r--r--r--', content: `/sbin/init splash\n` },
            status: { name: 'status', type: 'file', permissions: '-r--r--r--', content: `Name:\tsystemd\nUmask:\t0022\nState:\tS (sleeping)\nTgid:\t1\nPid:\t1\nPPid:\t0\nThreads:\t1\n` }
          }
        },
        '1337': {
          name: '1337',
          type: 'dir',
          permissions: 'dr-xr-xr-x',
          children: {
            cmdline: { name: 'cmdline', type: 'file', permissions: '-r--r--r--', content: `/usr/bin/agent-daemon --model=gemini-3.7-flash-high --zero-jank --matrix\n` },
            status: { name: 'status', type: 'file', permissions: '-r--r--r--', content: `Name:\tagent-daemon\nUmask:\t0022\nState:\tR (running)\nTgid:\t1337\nPid:\t1337\nPPid:\t1\nThreads:\t31\n` },
            fd: {
              name: 'fd',
              type: 'dir',
              permissions: 'dr-x------',
              children: {
                '0': { name: '0', type: 'file', permissions: 'lrwx------', content: `/dev/pts/0\n` },
                '1': { name: '1', type: 'file', permissions: 'lrwx------', content: `/dev/pts/0\n` },
                '2': { name: '2', type: 'file', permissions: 'lrwx------', content: `/dev/pts/0\n` }
              }
            }
          }
        },
        sys: {
          name: 'sys',
          type: 'dir',
          permissions: 'dr-xr-xr-x',
          children: {
            kernel: {
              name: 'kernel',
              type: 'dir',
              permissions: 'dr-xr-xr-x',
              children: {
                ostype: { name: 'ostype', type: 'file', permissions: '-r--r--r--', content: `Linux\n` },
                osrelease: { name: 'osrelease', type: 'file', permissions: '-r--r--r--', content: `6.12.0-fusuy-quantum\n` },
                hostname: { name: 'hostname', type: 'file', permissions: '-r--r--r--', content: `fusuy-workbench\n` },
                'genesis_gate.sh': {
                  name: 'genesis_gate.sh',
                  type: 'file',
                  permissions: '-rwxr-xr-x',
                  content: `ROTA: /proc/sys/kernel/genesis_gate.sh\nAÇIKLAMA: Kriptografik Genesis Arşivi Çözücü ve Doğrulama Kapısı.\nÇALIŞTIR: Tokenınızı girerek sansürsüz seans günlüğünü açmak için "./genesis_gate.sh" veya "sh /proc/sys/kernel/genesis_gate.sh" çalıştırın.`
                }
              }
            }
          }
        }
      }
    };
  }

  // Read file contents with permission / ARG clearance check
  readFile(pathStr: string): { success: boolean; content?: string; error?: string } {
    const target = this.normalizePath(pathStr);
    const node = this.getNode(target);

    if (!node) {
      return { success: false, error: `cat: ${pathStr}: No such file or directory` };
    }
    if (node.type === 'dir') {
      return { success: false, error: `cat: ${pathStr}: Is a directory` };
    }

    // Access control check for /home/fusuy/secret/*
    if (target.startsWith('/home/fusuy/secret/')) {
      const hasReadPerm = node.permissions && (node.permissions.includes('r') || node.permissions === 'unlocked');
      const isCleared = this.isSecretUnlocked();
      if (!hasReadPerm && !isCleared) {
        return {
          success: false,
          error: `cat: ${pathStr}: Permission denied`
        };
      }
    }

    return { success: true, content: node.content ?? '' };
  }

  // Create a new directory
  makeDir(pathStr: string): { success: boolean; error?: string } {
    const norm = this.normalizePath(pathStr);
    const parts = norm.split('/').filter(Boolean);
    const newDirName = parts.pop();
    if (!newDirName) return { success: false, error: 'mkdir: invalid directory name' };

    const parentPath = '/' + parts.join('/');
    const parent = this.getNode(parentPath);

    if (!parent || parent.type !== 'dir' || !parent.children) {
      return { success: false, error: `mkdir: cannot create directory '${pathStr}': No such file or directory` };
    }

    if (parent.children[newDirName]) {
      return { success: false, error: `mkdir: cannot create directory '${pathStr}': File exists` };
    }

    parent.children[newDirName] = {
      name: newDirName,
      type: 'dir',
      children: {}
    };

    return { success: true };
  }

  // Touch/create a new file
  touchFile(pathStr: string, content = ''): { success: boolean; error?: string } {
    const norm = this.normalizePath(pathStr);
    const parts = norm.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return { success: false, error: 'touch: invalid file name' };

    const parentPath = '/' + parts.join('/');
    const parent = this.getNode(parentPath);

    if (!parent || parent.type !== 'dir' || !parent.children) {
      return { success: false, error: `touch: cannot touch '${pathStr}': No such file or directory` };
    }

    if (parent.children[fileName]) {
      return { success: true }; // Existing file touched
    }

    parent.children[fileName] = {
      name: fileName,
      type: 'file',
      content
    };

    return { success: true };
  }

  // Recursive tree generator
  getTree(pathStr = '', prefix = ''): { prefix: string; branch: string; name: string; isDir: boolean }[] {
    const target = pathStr ? this.normalizePath(pathStr) : this.cwd;
    const node = this.getNode(target);
    if (!node || node.type !== 'dir') return [{ prefix: '', branch: '', name: '[not a directory]', isDir: false }];

    const items: { prefix: string; branch: string; name: string; isDir: boolean }[] = [];
    const children = Object.values(node.children || {});

    children.forEach((child, index) => {
      const isLast = index === children.length - 1;
      const branch = isLast ? '└── ' : '├── ';
      const subPrefix = prefix + (isLast ? '    ' : '│   ');

      if (child.type === 'dir') {
        items.push({ prefix, branch, name: `${child.name}/`, isDir: true });
        const subItems = this.getTree(`${target}/${child.name}`, subPrefix);
        items.push(...subItems);
      } else {
        items.push({ prefix, branch, name: child.name, isDir: false });
      }
    });

    return items;
  }

  // Tab completion helper: finds matching commands or filenames given prefix, preserving full path
  getCompletions(inputBuffer: string, availableCommands: string[]): { newInputBuffer: string; matches: string[]; isSingle: boolean } {
    if (!inputBuffer.trim()) {
      return { newInputBuffer: inputBuffer, matches: availableCommands, isSingle: false };
    }

    const hasTrailingSpace = inputBuffer.endsWith(' ');
    const trimmedStart = inputBuffer.trimStart();
    const tokens = trimmedStart.split(' ').filter(Boolean);

    // If typing the first token (command name)
    if (!hasTrailingSpace && tokens.length === 1) {
      const typed = tokens[0];
      const matches = availableCommands.filter(c => c.startsWith(typed));

      if (matches.length === 1) {
        return { newInputBuffer: matches[0] + ' ', matches, isSingle: true };
      } else if (matches.length > 1) {
        const common = getCommonPrefix(matches);
        return { newInputBuffer: common, matches, isSingle: false };
      }
      return { newInputBuffer: inputBuffer, matches: [], isSingle: false };
    }

    // Completing arguments (files / directories)
    const targetToken = hasTrailingSpace ? '' : tokens[tokens.length - 1];
    let dirPart = '';
    let filePrefix = targetToken;
    let searchDir = this.cwd;

    if (targetToken.includes('/')) {
      const lastSlash = targetToken.lastIndexOf('/');
      dirPart = targetToken.slice(0, lastSlash + 1);
      filePrefix = targetToken.slice(lastSlash + 1);
      searchDir = this.normalizePath(dirPart);
    }

    const node = this.getNode(searchDir);
    if (!node || node.type !== 'dir' || !node.children) {
      return { newInputBuffer: inputBuffer, matches: [], isSingle: false };
    }

    const entries = Object.keys(node.children);
    const matchedEntries = entries.filter(name => {
      // Do not suggest dotfiles unless the user explicitly starts typing with a dot
      if (name.startsWith('.') && !filePrefix.startsWith('.')) {
        return false;
      }
      return name.startsWith(filePrefix);
    });

    if (matchedEntries.length === 0) {
      return { newInputBuffer: inputBuffer, matches: [], isSingle: false };
    }

    const formattedMatches = matchedEntries.map(name => {
      const child = node.children![name];
      return child.type === 'dir' ? `${name}/` : name;
    });

    if (matchedEntries.length === 1) {
      const singleMatch = formattedMatches[0];
      const completedToken = dirPart + singleMatch;
      const suffix = singleMatch.endsWith('/') ? '' : ' ';

      let basePrefix = '';
      if (hasTrailingSpace) {
        basePrefix = inputBuffer;
      } else {
        const lastTokenIdx = inputBuffer.lastIndexOf(targetToken);
        basePrefix = inputBuffer.slice(0, lastTokenIdx);
      }

      return {
        newInputBuffer: basePrefix + completedToken + suffix,
        matches: formattedMatches,
        isSingle: true
      };
    }

    // Multiple matches: auto-complete up to common prefix
    const commonMatch = getCommonPrefix(formattedMatches);
    const completedToken = dirPart + commonMatch;

    let basePrefix = '';
    if (hasTrailingSpace) {
      basePrefix = inputBuffer;
    } else {
      const lastTokenIdx = inputBuffer.lastIndexOf(targetToken);
      basePrefix = inputBuffer.slice(0, lastTokenIdx);
    }

    return {
      newInputBuffer: basePrefix + completedToken,
      matches: formattedMatches,
      isSingle: false
    };
  }

  findNodes(startPath: string = '/', pattern?: string): { path: string; node: VFSNode }[] {
    const results: { path: string; node: VFSNode }[] = [];
    const normalizedStart = this.normalizePath(startPath);
    const startNode = this.getNode(normalizedStart);
    if (!startNode) return results;

    const regex = pattern ? new RegExp(pattern.replace(/\*/g, '.*'), 'i') : null;

    const traverse = (currentPath: string, node: VFSNode) => {
      const name = node.name || currentPath.split('/').pop() || '';
      if (!regex || regex.test(name) || regex.test(currentPath)) {
        results.push({ path: currentPath, node });
      }
      if (node.type === 'dir' && node.children) {
        for (const [childName, childNode] of Object.entries(node.children)) {
          const childPath = currentPath === '/' ? `/${childName}` : `${currentPath}/${childName}`;
          traverse(childPath, childNode);
        }
      }
    };

    traverse(normalizedStart, startNode);
    return results;
  }

  deleteNode(path: string): { success: boolean; error?: string } {
    const resolved = this.normalizePath(path);
    if (resolved === '/' || resolved === '/home' || resolved === '/home/fusuy' || resolved === '/bin' || resolved === '/etc') {
      return { success: false, error: `Permission denied: Cannot delete protected system path '${resolved}'` };
    }

    const segments = resolved.split('/').filter(Boolean);
    const targetName = segments.pop()!;
    const parentPath = '/' + segments.join('/');
    const parentNode = this.getNode(parentPath);

    if (!parentNode || parentNode.type !== 'dir' || !parentNode.children || !parentNode.children[targetName]) {
      return { success: false, error: `No such file or directory: '${path}'` };
    }

    delete parentNode.children[targetName];
    return { success: true };
  }

  chmodNode(path: string, mode: string): { success: boolean; error?: string } {
    const targetPath = this.normalizePath(path);
    const node = this.getNode(targetPath);
    if (!node) {
      return { success: false, error: `No such file or directory: '${path}'` };
    }

    const trimmedMode = mode.trim().toLowerCase();
    const isOctalRead = /^[4-7][0-7]{2}$/.test(trimmedMode) || /^[4-7]$/.test(trimmedMode);
    const isSymbolicRead = trimmedMode.includes('+r') || trimmedMode.includes('a+r') || trimmedMode.includes('u+r') || trimmedMode === 'r';

    if (isOctalRead || isSymbolicRead) {
      node.permissions = '-rw-r--r--';
    } else if (trimmedMode === '000' || trimmedMode === '-r' || trimmedMode === '-rwx') {
      node.permissions = '---------';
    } else {
      node.permissions = trimmedMode;
    }

    return { success: true };
  }

  // Check if ~/.zshrc specifically has been patched (active shell is Zsh; modifying legacy .bashrc has no effect)
  isShellConfigPatched(): boolean {
    const zshrc = this.getNode('/home/fusuy/.zshrc');
    if (!zshrc || zshrc.type !== 'file') return false;
    const content = zshrc.content || '';
    if (content.includes('raw_escaped')) return false;
    return true;
  }

  // Ensure rabbithole2.sh exists if config is patched
  ensureRabbithole2Script(): void {
    if (!this.isShellConfigPatched()) return;

    const existing = this.getNode('/home/fusuy/rabbithole2.sh');
    if (!existing) {
      const fusuyDir = this.getNode('/home/fusuy');
      if (fusuyDir && fusuyDir.type === 'dir' && fusuyDir.children) {
        fusuyDir.children['rabbithole2.sh'] = {
          name: 'rabbithole2.sh',
          type: 'file',
          permissions: '-rwxr-xr-x',
          content: `#!/bin/bash
# ==============================================================================
# 🌌 RABBITHOLE 2: THE TRUE SUBTERRANEAN KERNEL PROTOCOL
# ==============================================================================
# You uncovered the shell configuration anomaly with zero clues and synchronized.
#
# Usage: ./rabbithole2.sh or sh rabbithole2.sh
# ==============================================================================

echo "⚡ [RABBITHOLE-2]: Initializing master kernel convergence..."
exec /bin/rabbithole2`
        };
      }
    }
  }

  // Write / Overwrite file and persist to localStorage
  writeFile(pathStr: string, content: string): { success: boolean; error?: string } {
    const resolved = this.normalizePath(pathStr);
    const segments = resolved.split('/').filter(Boolean);
    const fileName = segments.pop();
    if (!fileName) return { success: false, error: 'writeFile: invalid file name' };

    const parentPath = '/' + segments.join('/');
    let parent = this.getNode(parentPath);
    if (!parent) {
      const dirRes = this.makeDir(parentPath);
      if (!dirRes.success) return { success: false, error: `writeFile: cannot create parent directory '${parentPath}'` };
      parent = this.getNode(parentPath);
    }
    if (!parent || parent.type !== 'dir' || !parent.children) {
      return { success: false, error: `writeFile: '${parentPath}' is not a directory` };
    }

    parent.children[fileName] = {
      name: fileName,
      type: 'file',
      permissions: parent.children[fileName]?.permissions || '-rw-r--r--',
      content
    };

    this.ensureRabbithole2Script();
    this.saveState();
    return { success: true };
  }

  // Append content to a file
  appendFile(pathStr: string, appendContent: string): { success: boolean; error?: string } {
    const existing = this.readFile(pathStr);
    if (!existing.success) {
      return this.writeFile(pathStr, appendContent);
    }
    const newContent = existing.content ? `${existing.content}\n${appendContent}` : appendContent;
    return this.writeFile(pathStr, newContent);
  }

  // Persist modified home files and custom permissions to localStorage
  saveState(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const fusuyDir = this.getNode('/home/fusuy');
      if (fusuyDir && fusuyDir.type === 'dir' && fusuyDir.children) {
        const delta: Record<string, { content?: string; permissions?: string }> = {};
        for (const [name, node] of Object.entries(fusuyDir.children)) {
          if (node.type === 'file') {
            delta[name] = { content: node.content, permissions: node.permissions };
          }
        }
        localStorage.setItem(STORAGE_KEYS.VFS_DELTA, JSON.stringify(delta));
      }
    } catch {
      // Ignore localStorage errors
    }
  }

  // Load persisted VFS state from localStorage on init
  loadState(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.VFS_DELTA);
      if (!raw) return;
      const delta = JSON.parse(raw);
      const fusuyDir = this.getNode('/home/fusuy');
      if (fusuyDir && fusuyDir.type === 'dir' && fusuyDir.children) {
        for (const [name, data] of Object.entries(delta as Record<string, { content?: string; permissions?: string }>)) {
          if (fusuyDir.children[name]) {
            if (data.content !== undefined) fusuyDir.children[name].content = data.content;
            if (data.permissions !== undefined) fusuyDir.children[name].permissions = data.permissions;
          } else if (data.content !== undefined) {
            fusuyDir.children[name] = {
              name,
              type: 'file',
              permissions: data.permissions || '-rw-r--r--',
              content: data.content
            };
          }
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  // Dynamic welcome banner text based on whether the config bug has been fixed
  getWelcomeBannerHtml(lang: 'tr' | 'en' = 'tr'): string {
    const isFixed = this.isShellConfigPatched();
    if (isFixed) {
      return lang === 'tr'
        ? 'Komutlar için <strong class="text-[#ffe600]">help</strong>, dosya sistemi için <strong class="text-[#10b981]">ls</strong>, gizli görev için <strong class="text-[#ff2a85]">rabbithole</strong> yazın.'
        : 'Type <strong class="text-[#ffe600]">help</strong> for commands, <strong class="text-[#10b981]">ls</strong> to browse VFS, or <strong class="text-[#ff2a85]">rabbithole</strong> for hidden mystery.';
    } else {
      return lang === 'tr'
        ? 'Komutlar için &lt;strong class="text-[#ffe600]"&gt;help&lt;/strong&gt;, dosya sistemi için &lt;strong class="text-[#10b981]"&gt;ls&lt;/strong&gt;, gizli görev için &lt;strong class="text-[#ff2a85]"&gt;rabbithole&lt;/strong&gt; yazın.'
        : 'Type &lt;strong class="text-[#ffe600]"&gt;help&lt;/strong&gt; for commands, &lt;strong class="text-[#10b981]"&gt;ls&lt;/strong&gt; to browse VFS, or &lt;strong class="text-[#ff2a85]"&gt;rabbithole&lt;/strong&gt; for hidden mystery.';
    }
  }
}

function getCommonPrefix(strings: string[]): string {
  if (!strings.length) return '';
  let prefix = strings[0];
  for (let i = 1; i < strings.length; i++) {
    while (!strings[i].startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return '';
    }
  }
  return prefix;
}
