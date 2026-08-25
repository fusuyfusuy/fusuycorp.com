export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const ANSI_COLOR_MAP: Record<number, string> = {
  30: 'text-neutral-900',
  31: 'text-red-400',
  32: 'text-green-400',
  33: 'text-yellow-400',
  34: 'text-blue-400',
  35: 'text-fuchsia-400',
  36: 'text-[#00f0ff]',
  37: 'text-neutral-100',
  90: 'text-neutral-500',
  91: 'text-red-300',
  92: 'text-green-300',
  93: 'text-[#ffe600]',
  94: 'text-blue-300',
  95: 'text-[#ff2a85]',
  96: 'text-cyan-300',
  97: 'text-white'
};

export function ansiToHtml(input: string): string {
  if (!input) return '';
  if (!input.includes('\x1b')) {
    return escapeHtml(input);
  }

  const parts = input.split(/(\x1b\[[0-9;]*m)/g);
  let currentClasses: string[] = [];
  let result = '';

  for (const part of parts) {
    if (part.startsWith('\x1b[')) {
      const codes = part.slice(2, -1).split(';').map(c => parseInt(c, 10) || 0);
      for (const code of codes) {
        if (code === 0) {
          currentClasses = [];
        } else if (code === 1) {
          currentClasses.push('font-bold');
        } else if (code === 2) {
          currentClasses.push('opacity-75');
        } else if (code === 4) {
          currentClasses.push('underline');
        } else if (ANSI_COLOR_MAP[code]) {
          currentClasses = currentClasses.filter(c => !c.startsWith('text-') && !c.startsWith('text-['));
          currentClasses.push(ANSI_COLOR_MAP[code]);
        }
      }
    } else if (part) {
      const escaped = escapeHtml(part);
      if (currentClasses.length > 0) {
        result += `<span class="${currentClasses.join(' ')}">${escaped}</span>`;
      } else {
        result += escaped;
      }
    }
  }

  return result;
}
