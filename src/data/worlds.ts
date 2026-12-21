import type { Locale } from '../i18n/utils';

export type WorldId =
  | 'punk-zine'
  | 'y2k-chrome'
  | 'bauhaus'
  | 'baroque'
  | 'crt-teletext'
  | 'risograph'
  | 'receipt-vault'
  | 'arcade-vapor'
  | 'constructivist-pit'
  | 'win95-baroque';

export type WorldDividerKind =
  | 'none'
  | 'torn-paper'
  | 'chrome-wave'
  | 'bauhaus-slash'
  | 'baroque-arch'
  | 'crt-glitch'
  | 'riso-dots'
  | 'receipt-teeth'
  | 'arcade-zigzag';

export type WorldCanvasKind =
  | 'none'
  | 'y2k-liquid'
  | 'bauhaus-kandinsky'
  | 'baroque-dust'
  | 'crt-raster'
  | 'outrun-grid'
  | 'win95-static';

export interface WorldSpec {
  id: WorldId;
  code: string;
  accent: string;
  inkOnAccent: string;
  canvas: WorldCanvasKind;
  label: Record<Locale, string>;
  era: Record<Locale, string>;
}

export const WORLD_REGISTRY: Record<WorldId, WorldSpec> = {
  'punk-zine': {
    id: 'punk-zine',
    code: 'WING 01',
    accent: '#d7ff00',
    inkOnAccent: '#09090b',
    canvas: 'none',
    label: { tr: 'PUNK XEROX FANZİN', en: 'PUNK XEROX ZINE' },
    era: { tr: '1977 KORSAN MATBAA', en: '1977 PIRATE PRESS' },
  },
  'y2k-chrome': {
    id: 'y2k-chrome',
    code: 'WING 02',
    accent: '#00f5ff',
    inkOnAccent: '#060814',
    canvas: 'y2k-liquid',
    label: { tr: 'Y2K SIVI KROM', en: 'Y2K LIQUID CHROME' },
    era: { tr: '1999 ASİT SİBER', en: '1999 ACID CYBER' },
  },
  bauhaus: {
    id: 'bauhaus',
    code: 'WING 03',
    accent: '#b91c1c',
    inkOnAccent: '#f5efe0',
    canvas: 'bauhaus-kandinsky',
    label: { tr: 'BAUHAUS KONSTRÜKTİVİZM', en: 'BAUHAUS CONSTRUCTIVISM' },
    era: { tr: '1923 WEİMAR ATLAS', en: '1923 WEIMAR ATLAS' },
  },
  baroque: {
    id: 'baroque',
    code: 'WING 04',
    accent: '#e5be67',
    inkOnAccent: '#14080e',
    canvas: 'baroque-dust',
    label: { tr: 'BAROK ALTIN VARAK', en: 'ILLUMINATED BAROQUE' },
    era: { tr: '1640 NADİRE KABİNESİ', en: '1640 CABINET OF CURIOSITIES' },
  },
  'crt-teletext': {
    id: 'crt-teletext',
    code: 'WING 05',
    accent: '#39ff88',
    inkOnAccent: '#040a07',
    canvas: 'crt-raster',
    label: { tr: 'CRT TELETEXT 1984', en: 'CRT TELETEXT 1984' },
    era: { tr: 'CEEFAX CANLI YAYIN', en: 'CEEFAX LIVE FEED' },
  },
  risograph: {
    id: 'risograph',
    code: 'WING 06',
    accent: '#be185d',
    inkOnAccent: '#faf4e8',
    canvas: 'none',
    label: { tr: 'RİSOGRAPH POP-ART', en: 'RISOGRAPH POP-ART' },
    era: { tr: '2-MÜREKKEP BASKI', en: '2-INK OVERPRINT' },
  },
  'receipt-vault': {
    id: 'receipt-vault',
    code: 'WING 07',
    accent: '#7dd3fc',
    inkOnAccent: '#072452',
    canvas: 'none',
    label: { tr: 'SİYANOTİP × MAKBUZ', en: 'CYANOTYPE × RECEIPT' },
    era: { tr: 'TEKNİK DOĞRULAMA', en: 'TECHNICAL PROOF' },
  },
  'arcade-vapor': {
    id: 'arcade-vapor',
    code: 'HALL 02',
    accent: '#fff05a',
    inkOnAccent: '#090318',
    canvas: 'outrun-grid',
    label: { tr: 'OUTRUN ATARİ SALONU', en: 'OUTRUN ARCADE HALL' },
    era: { tr: '1986 SİNTEZ UFUK', en: '1986 SYNTH HORIZON' },
  },
  'constructivist-pit': {
    id: 'constructivist-pit',
    code: 'RING 04',
    accent: '#b91c1c',
    inkOnAccent: '#efe6d2',
    canvas: 'none',
    label: { tr: 'AGİTPROP MİNDER', en: 'AGITPROP FIGHT RING' },
    era: { tr: '1925 AFİŞ MATBAASI', en: '1925 FIGHT BROADSIDE' },
  },
  'win95-baroque': {
    id: 'win95-baroque',
    code: 'ERR 404',
    accent: '#006666',
    inkOnAccent: '#ffffff',
    canvas: 'win95-static',
    label: { tr: 'WIN95 × BAROK ÇÖKÜŞ', en: 'WIN95 × BAROQUE FAULT' },
    era: { tr: '1995 SİSTEM TAŞMASI', en: '1995 ART OVERFLOW' },
  },
};

export function isWorldId(value: string | null | undefined): value is WorldId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(WORLD_REGISTRY, value);
}
