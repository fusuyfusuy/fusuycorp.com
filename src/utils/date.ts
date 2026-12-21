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

/** Parses TR ("31 Ağustos 2026"), EN ("August 24, 2026"), or ISO frontmatter dates into UTC Date. */
export function parseFrontmatterDate(dateStr: string): Date {
  if (!dateStr) return new Date(0);
  const trimmed = dateStr.trim();

  const ddMonthYyyy = trimmed.match(/^(\d{1,2})\s+([^\s\d,]+)\s+(\d{4})$/u);
  if (ddMonthYyyy) {
    const day = parseInt(ddMonthYyyy[1], 10);
    const monthRaw = ddMonthYyyy[2];
    const trKey = monthRaw.toLocaleLowerCase('tr');
    const trMonth =
      TURKISH_MONTHS[trKey] ??
      TURKISH_MONTHS[trKey.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
    const month = trMonth !== undefined ? trMonth : ENGLISH_MONTHS[monthRaw.toLowerCase()];
    if (month !== undefined) return new Date(Date.UTC(parseInt(ddMonthYyyy[3], 10), month, day));
  }

  const monthDdYyyy = trimmed.match(/^([^\s\d,]+)\s+(\d{1,2}),?\s+(\d{4})$/u);
  if (monthDdYyyy) {
    const month = ENGLISH_MONTHS[monthDdYyyy[1].toLowerCase()];
    if (month !== undefined) return new Date(Date.UTC(parseInt(monthDdYyyy[3], 10), month, parseInt(monthDdYyyy[2], 10)));
  }

  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? new Date(0) : parsed;
}
