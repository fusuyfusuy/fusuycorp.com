const TURKISH_MONTHS: Record<string, number> = {
  ocak: 0,
  şubat: 1,
  subat: 1,
  mart: 2,
  nisan: 3,
  mayıs: 4,
  mayis: 4,
  haziran: 5,
  temmuz: 6,
  ağustos: 7,
  agustos: 7,
  eylül: 8,
  eylul: 8,
  ekim: 9,
  kasım: 10,
  kasim: 10,
  aralık: 11,
  aralik: 11,
};

const ENGLISH_MONTHS: Record<string, number> = {
  january: 0,
  jan: 0,
  february: 1,
  feb: 1,
  march: 2,
  mar: 2,
  april: 3,
  apr: 3,
  may: 4,
  june: 5,
  jun: 5,
  july: 6,
  jul: 6,
  august: 7,
  aug: 7,
  september: 8,
  sep: 8,
  sept: 8,
  october: 9,
  oct: 9,
  november: 10,
  nov: 10,
  december: 11,
  dec: 11,
};

/**
 * Parses frontmatter date strings (Turkish "31 Ağustos 2026", English "August 24, 2026", ISO "2026-08-31")
 * into a valid Date object for RFC 822 / RSS feed generation.
 */
export function parseViblogDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const trimmed = dateStr.trim();

  // 1. Match "DD Month YYYY" (Turkish or British English, e.g. "31 Ağustos 2026", "24 August 2026")
  const ddMonthYyyy = trimmed.match(/^(\d{1,2})\s+([^\s\d,]+)\s+(\d{4})$/u);
  if (ddMonthYyyy) {
    const day = parseInt(ddMonthYyyy[1], 10);
    const monthRaw = ddMonthYyyy[2];
    const trKey = monthRaw.toLocaleLowerCase('tr');
    const enKey = monthRaw.toLowerCase();
    const year = parseInt(ddMonthYyyy[3], 10);

    const trMonth =
      TURKISH_MONTHS[trKey] ??
      TURKISH_MONTHS[trKey.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
    const enMonth = ENGLISH_MONTHS[enKey];
    const month = trMonth !== undefined ? trMonth : enMonth;

    if (month !== undefined) {
      return new Date(Date.UTC(year, month, day));
    }
  }

  // 2. Match "Month DD, YYYY" or "Month DD YYYY" (US English, e.g. "August 24, 2026")
  const monthDdYyyy = trimmed.match(/^([^\s\d,]+)\s+(\d{1,2}),?\s+(\d{4})$/u);
  if (monthDdYyyy) {
    const enKey = monthDdYyyy[1].toLowerCase();
    const day = parseInt(monthDdYyyy[2], 10);
    const year = parseInt(monthDdYyyy[3], 10);
    const month = ENGLISH_MONTHS[enKey];
    if (month !== undefined) {
      return new Date(Date.UTC(year, month, day));
    }
  }

  // 3. Fallback to standard Date constructor (ISO strings, RFC strings, etc.)
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }

  return new Date();
}
