// Internationalization & Localization Dictionary for Pirate Press CLI
import type { VFSLanguage } from './vfs.ts';

export interface HelpCommandEntry {
  cmd: string;
  desc: string;
}

export interface LocalizedManPage {
  name: string;
  synopsis: string;
  desc: string;
  examples: string[];
}

export const TERMINAL_I18N = {
  tr: {
    // POSIX Standard Error Messages
    errors: {
      noSuchFile: (cmd: string, path: string) => `${cmd}: ${path}: Böyle bir dosya veya dizin yok`,
      isADirectory: (cmd: string, path: string) => `${cmd}: ${path}: Bu bir dizin`,
      notADirectory: (cmd: string, path: string) => `${cmd}: ${path}: Bir dizin değil`,
      permissionDenied: (cmd: string, path: string) => `${cmd}: ${path}: Erişim engellendi`,
      commandNotFound: (cmd: string) => `yusufsh: komut bulunamadı: "${cmd}". Kullanım kılavuzları için "help" veya "man" yazın.`,
      fileExists: (cmd: string, path: string) => `${cmd}: '${path}' oluşturulamıyor: Dosya zaten var`,
      missingOperand: (cmd: string) => `${cmd}: eksik parametre`,
      readError: (cmd: string, path: string) => `${cmd}: ${path} okuma hatası`,
      invalidOption: (cmd: string, opt: string) => `${cmd}: geçersiz seçenek: '${opt}'`,
      accessDenied: (subsys: string) => `[ERİŞİM ENGELLENDİ]: ${subsys}`,
      redirNoTarget: (op: string) => `yusufsh: sözdizimi hatası: '${op}' işleminden sonra hedef bekleniyor`
    },
    // Success & Notice Messages (user-facing confirmations; machine-syntax echoes stay literal)
    success: {
      dirCreated: (dirs: string) => `Dizin oluşturuldu: ${dirs}`,
      touched: (files: string) => `Dosya oluşturuldu/güncellendi: ${files}`,
      copied: (src: string, dest: string) => `Kopyalandı: ${src} -> ${dest}`,
      moved: (src: string, dest: string) => `Taşındı: ${src} -> ${dest}`,
      removed: (targets: string) => `Silindi: ${targets}`,
      modeChanged: (path: string, mode: string) => `'${path}' modu ${mode} olarak değiştirildi`,
      filesIdentical: () => `Dosyalar aynı.`,
      unsetVar: (name: string) => `Değişken kaldırıldı: ${name}`,
      unaliased: (name: string) => `Takma ad kaldırıldı: ${name}`,
      whichAlias: (name: string, target: string) => `${name}, '${target}' için bir takma addır`,
      whichBuiltin: (name: string) => `${name} bir kabuk yerleşkesidir (/bin/${name})`,
      noJobs: () => `Aktif arka plan işi yok.`
    },
    // Usages & Notifications
    usages: {
      identity: "Kullanım: identity [set <isim>] [--list [filtre]] [--reroll [evren]] [--export]",
      sound: "Kullanım: sound [on|off|toggle|switch <ibm-model-m|cherry-blue|sci-fi-relay|cyberdeck>|test]",
      ambient: "Kullanım: ambient [drone|rain|engine|off|volume <0-100>|status]",
      tmux: "Kullanım: tmux [split [-h|-v]|kill-pane|status]",
      radio: "Kullanım: radio [frekans|morse <metin>|off]",
      goto: "Kullanım: goto <rota> (örn: goto /viblog, goto /sandboxes, goto /discussions)",
      lang: "Kullanım: lang <tr|en>",
      theme: "Kullanım: theme <amber|matrix|apple-ii|cyberpunk|synthwave|dracula|monokai|solarized-dark|nord|monochrome>",
      creditsLocked: "Kredi jeneriği yeraltı yakınsama protokolünün arkasında şifrelenmiştir. Kabuk ortamınızı inceleyin (cat ~/.zshrc) ve geçidi açmak için sistem derinliklerini keşfedin."
    },
    // Help Command Grid
    helpHeader: "// KORSAN MATBAA KABUĞU - KULLANILABİLİR KOMUTLAR:",
    helpFooter: "⚡ Unix Boruları (<code>|</code>), Yönlendirmeler (<code>&gt;</code>, <code>&gt;&gt;</code>), Zincirleme (<code>&amp;&amp;</code>, <code>||</code>, <code>;</code>) ve <code>$VAR</code> değişkenleri desteklenir!",
    helpCommands: [
      { cmd: 'ambient', desc: 'Siber-uzay ambiyans sentezleyici (drone/rain/engine)' },
      { cmd: 'btop / htop', desc: 'Gerçek zamanlı sistem ve işlem monitörü' },
      { cmd: 'cat <dosya>', desc: 'Dosya içeriğini oku' },
      { cmd: 'cava', desc: 'WebAudio frekans spektrum görselleştiricisi' },
      { cmd: 'cd <dizin>', desc: 'Çalışma dizinini değiştir' },
      { cmd: 'cp / mv / rm', desc: 'Dosya kopyala, taşı, sil' },
      { cmd: 'credits', desc: 'Jeneriği oynat (kilitli)' },
      { cmd: 'crt / sound', desc: 'CRT ve mekanik ses efektleri' },
      { cmd: 'curl <url>', desc: 'HTTP istek denetleyicisi' },
      { cmd: 'cut / tr', desc: 'Sütun ve karakter dönüştürücü' },
      { cmd: 'diff <d1> <d2>', desc: 'Dosyaları satır satır karşılaştır' },
      { cmd: 'echo / printf', desc: 'Biçimlendirilmiş çıktı' },
      { cmd: 'figlet <metin>', desc: 'Büyük ASCII tipografi' },
      { cmd: 'full-reset', desc: 'Fabrika ayarlarına sıfırla' },
      { cmd: 'glitch', desc: 'Analog CRT EMP sinyal bozulması' },
      { cmd: 'goto <rota>', desc: 'Web sayfasına yönlendir' },
      { cmd: 'grep <desen>', desc: 'Metin/boru içinde ara' },
      { cmd: 'head / tail', desc: 'İlk/son N satırı göster' },
      { cmd: 'icebreak', desc: 'Bellek matrisi siber şifre kırma mini oyunu' },
      { cmd: 'identity [set]', desc: 'Sci-fi persona ve token yönetimi' },
      { cmd: 'inventory', desc: 'Taşınan eşyaları incele' },
      { cmd: 'lang <tr|en>', desc: 'Terminal dilini değiştir' },
      { cmd: 'less / more', desc: 'Sayfalanmış dosya görüntüleyici' },
      { cmd: 'ls [yol]', desc: 'Dizin içeriğini listele' },
      { cmd: 'man [komut]', desc: 'Komut kullanım kılavuzları' },
      { cmd: 'nmap <hedef>', desc: 'Nöral ağ port ve servis tarayıcısı' },
      { cmd: 'ping <adres>', desc: 'ICMP ağ gecikme testi' },
      { cmd: 'pipes / snake', desc: 'Terminal oyunları' },
      { cmd: 'pwd', desc: 'Mevcut dizini yazdır' },
      { cmd: 'rabbithole', desc: 'Kriptografik bulmaca ARG' },
      { cmd: 'radio <frekans>', desc: 'Şifreli kısa dalga sayı istasyonu alıcısı' },
      { cmd: 'sed / awk', desc: 'Akış ve desen filtreleri' },
      { cmd: 'sort / uniq', desc: 'Satır sırala ve tekilleştir' },
      { cmd: 'starfield / warp', desc: '3D ASCII uzay uçuş simülatörü' },
      { cmd: 'theme <tema>', desc: 'Renk paletini değiştir' },
      { cmd: 'tmux', desc: 'Bölünmüş panel terminal çoğullayıcı' },
      { cmd: 'vim / nano', desc: 'Metin düzenleyicileri' },
      { cmd: 'whoami', desc: 'Aktif kimlik ve unvanı göster' }
    ],
    // Lang Switch Notice
    langSwitched: "⚡ Terminal dili TÜRKÇE (TR) olarak ayarlandı. Sanal dosya sistemi güncellendi."
  },
  en: {
    // POSIX Standard Error Messages
    errors: {
      noSuchFile: (cmd: string, path: string) => `${cmd}: cannot access '${path}': No such file or directory`,
      isADirectory: (cmd: string, path: string) => `${cmd}: error reading '${path}': Is a directory`,
      notADirectory: (cmd: string, path: string) => `${cmd}: cannot access '${path}': Not a directory`,
      permissionDenied: (cmd: string, path: string) => `${cmd}: cannot access '${path}': Permission denied`,
      commandNotFound: (cmd: string) => `yusufsh: command not found: "${cmd}". Type help or man for manuals.`,
      fileExists: (cmd: string, path: string) => `${cmd}: cannot create directory '${path}': File exists`,
      missingOperand: (cmd: string) => `${cmd}: missing operand`,
      readError: (cmd: string, path: string) => `${cmd}: error reading ${path}`,
      invalidOption: (cmd: string, opt: string) => `${cmd}: invalid option -- '${opt}'`,
      accessDenied: (subsys: string) => `[ACCESS DENIED]: ${subsys}`,
      redirNoTarget: (op: string) => `yusufsh: syntax error: missing target for '${op}'`
    },
    // Success & Notice Messages (English strings are byte-identical to the legacy literals)
    success: {
      dirCreated: (dirs: string) => `Created directory ${dirs}`,
      touched: (files: string) => `Touched ${files}`,
      copied: (src: string, dest: string) => `Copied ${src} to ${dest}`,
      moved: (src: string, dest: string) => `Moved ${src} to ${dest}`,
      removed: (targets: string) => `Removed ${targets}`,
      modeChanged: (path: string, mode: string) => `Mode of '${path}' changed to ${mode}`,
      filesIdentical: () => `Files are identical.`,
      unsetVar: (name: string) => `unset ${name}`,
      unaliased: (name: string) => `unaliased ${name}`,
      whichAlias: (name: string, target: string) => `${name} is an alias for ${target}`,
      whichBuiltin: (name: string) => `${name} is a shell built-in command (/bin/${name})`,
      noJobs: () => `No active background jobs.`
    },
    // Usages & Notifications
    usages: {
      identity: "Usage: identity [set <name>] [--list [filter]] [--reroll [universe]] [--export]",
      sound: "Usage: sound [on|off|toggle|switch <ibm-model-m|cherry-blue|sci-fi-relay|cyberdeck>|test]",
      ambient: "Usage: ambient [drone|rain|engine|off|volume <0-100>|status]",
      tmux: "Usage: tmux [split [-h|-v]|kill-pane|status]",
      radio: "Usage: radio [frequency|morse <text>|off]",
      goto: "Usage: goto <route> (e.g. goto /viblog, goto /sandboxes, goto /discussions)",
      lang: "Usage: lang <tr|en>",
      theme: "Usage: theme <amber|matrix|apple-ii|cyberpunk|synthwave|dracula|monokai|solarized-dark|nord|monochrome>",
      creditsLocked: "The credits sequence is encrypted behind the subterranean convergence protocol. Inspect your shell environment (cat ~/.zshrc) and explore system depths to unlock the gateway."
    },
    // Help Command Grid
    helpHeader: "// PIRATE PRESS SHELL - AVAILABLE COMMANDS:",
    helpFooter: "⚡ Supports Unix Pipes (<code>|</code>), Redirections (<code>&gt;</code>, <code>&gt;&gt;</code>), Chaining (<code>&amp;&amp;</code>, <code>||</code>, <code>;</code>), and <code>$VAR</code> expansion!",
    helpCommands: [
      { cmd: 'ambient', desc: 'Generative cybernetic ambient synthesizer (drone/rain/engine)' },
      { cmd: 'btop / htop', desc: 'Real-time system telemetry and process monitor' },
      { cmd: 'cat <file>', desc: 'Read file contents' },
      { cmd: 'cava', desc: 'Real-time WebAudio ASCII spectrum visualizer' },
      { cmd: 'cd <path>', desc: 'Change directory' },
      { cmd: 'cp / mv / rm', desc: 'File management' },
      { cmd: 'credits', desc: 'Roll credits (subterranean clearance required)' },
      { cmd: 'crt / sound', desc: 'Toggle CRT & mechanical key audio' },
      { cmd: 'curl <url>', desc: 'HTTP inspector' },
      { cmd: 'cut / tr', desc: 'Column/char transforms' },
      { cmd: 'diff <f1> <f2>', desc: 'Compare files line by line' },
      { cmd: 'echo / printf', desc: 'Formatted I/O' },
      { cmd: 'figlet <text>', desc: 'Big ASCII typography' },
      { cmd: 'full-reset', desc: 'Factory reset ground zero' },
      { cmd: 'glitch', desc: 'Analog CRT EMP distortion & sync tear' },
      { cmd: 'goto <route>', desc: 'Navigate browser page' },
      { cmd: 'grep <pat>', desc: 'Search text / pipes' },
      { cmd: 'head / tail', desc: 'First/last N lines' },
      { cmd: 'icebreak', desc: 'Cyberpunk memory matrix cryptanalysis game' },
      { cmd: 'identity [set]', desc: 'Sci-fi persona & token manager' },
      { cmd: 'inventory', desc: 'Inspect equipped gear & relics' },
      { cmd: 'lang <tr|en>', desc: 'Switch terminal language' },
      { cmd: 'less / more', desc: 'Paged file viewer' },
      { cmd: 'ls [path]', desc: 'List directory contents' },
      { cmd: 'man [cmd]', desc: 'Command manuals' },
      { cmd: 'nmap <host>', desc: 'Neural network port & node discovery' },
      { cmd: 'ping <host>', desc: 'ICMP network ping' },
      { cmd: 'pipes / snake', desc: 'Terminal arcade & games' },
      { cmd: 'pwd', desc: 'Print working directory' },
      { cmd: 'rabbithole', desc: 'Cryptographic ARG' },
      { cmd: 'radio <freq>', desc: 'Shortwave encrypted numbers station receiver' },
      { cmd: 'sed / awk', desc: 'Stream & record filters' },
      { cmd: 'sort / uniq', desc: 'Line manipulation' },
      { cmd: 'starfield / warp', desc: '3D parallax ASCII starfield flight simulator' },
      { cmd: 'theme <name>', desc: 'Switch color theme' },
      { cmd: 'tmux', desc: 'Terminal multiplexer with split-pane viewports' },
      { cmd: 'vim / nano', desc: 'Text editors' },
      { cmd: 'whoami', desc: 'Display active identity credentials' }
    ],
    // Lang Switch Notice
    langSwitched: "⚡ Terminal language set to ENGLISH (EN). Virtual file system synchronized."
  }
};

export function getTerminalI18n(lang: VFSLanguage = 'tr') {
  return TERMINAL_I18N[lang] || TERMINAL_I18N.tr;
}
