import { escapeHtml } from './terminal/ansi';
import { warnOnce } from '../sandboxes/engine/diagnostics';
import type { Locale } from '../i18n/utils';

interface ParticipantInfo {
  name: string;
  model: string;
  role: string;
  accentColor?: string;
}

interface JudgeInfo {
  num: number;
  name: string;
  emoji: string;
}

interface SpeakerMeta {
  model: string;
  role: string;
  color: string;
  emoji: string;
  filterKey: string;
  title: string;
}

interface TurnGroup {
  headerEl: Element;
  elements: Element[];
}

interface ChamberCopy {
  judgeDefaultName: string;
  judgeRole: string;
  judgeTitle: (n: number) => string;
  coordRole: string;
  coordTitle: string;
  jointRole: string;
  jointTitle: string;
  contenderTitle: string;
  fallbackRole: string;
  turnPrefix: string;
  judgeBallotPhase: (n: number) => string;
  codeHeader: string;
  defaultSynthesisTitle: string;
  synthesisSub: string;
  unanimousBadge: string;
  ballotBadge: string;
  judgeReport: (n: number) => string;
  roundWinner: string;
  scoreHeader: string;
  contendersUnit: string;
  rationaleTitle: string;
  criteria: [string, string, string, string];
  allDisplayed: (n: number) => string;
  displayingTurn: (cur: string, total: string) => string;
  playLabel: string;
  pauseLabel: string;
}

const CHAMBER_COPY: Record<Locale, ChamberCopy> = {
  tr: {
    judgeDefaultName: 'Hakem',
    judgeRole: 'Bağımsız Hakem Heyeti',
    judgeTitle: (n) => `${n}. HAKEM`,
    coordRole: 'Sürü Koordinatörü // Plan & Dosya Kilidi',
    coordTitle: 'KOORDİNATÖR',
    jointRole: 'Ortak Mutabakat & Arayüz Sözleşmesi',
    jointTitle: 'ORTAK TUR',
    contenderTitle: 'KATILIMCI',
    fallbackRole: 'Minder Katılımcısı',
    turnPrefix: 'TUR',
    judgeBallotPhase: (n) => `HAKEM OY PUSULASI #${n}`,
    codeHeader: '// MİMARİ ŞEMA & DOĞRULAMA KANITI',
    defaultSynthesisTitle: 'BÜYÜK AYRIŞMA VE NİHAİ KONSENSÜS SENTEZİ',
    synthesisSub: '3 HAKEM OY BİRLİĞİ // MİMARİ KARAR VE GENEL PUAN TABLOSU',
    unanimousBadge: '🏆 3–0 OY BİRLİĞİ',
    ballotBadge: '⚖️ RESMİ HAKEM OY PUSULASI',
    judgeReport: (n) => `${n}. JÜRİ HEYETİ RAPORU`,
    roundWinner: '🏆 TUR KAZANANI',
    scoreHeader: '// TÜM YARIŞMACILARIN PUAN DAĞILIMI (4 KRİTER / 40 PUAN):',
    contendersUnit: 'YARIŞMACI',
    rationaleTitle: '💬 HAKEM GEREKÇELİ KARAR ÖZETİ:',
    criteria: ['Mantık & Sağlamlık', 'Ampirik Kanıt', 'Çürütme Etkililiği', 'Açıklık & Yapı'],
    allDisplayed: (n) => `TÜMÜ GÖRÜNTÜLENİYOR (${n}/${n})`,
    displayingTurn: (cur, total) => `GÖRÜNTÜLENEN: TUR ${cur} / ${total}`,
    playLabel: '▶ OYNAT (2s)',
    pauseLabel: '⏸ DURDUR',
  },
  en: {
    judgeDefaultName: 'Judge',
    judgeRole: 'Independent Jury Panel',
    judgeTitle: (n) => `JUDGE ${n}`,
    coordRole: 'Swarm Coordinator // Plan & Ownership Lock',
    coordTitle: 'COORDINATOR',
    jointRole: 'Joint Convergence & Contract Lock',
    jointTitle: 'JOINT TURN',
    contenderTitle: 'CONTENDER',
    fallbackRole: 'Pit Participant',
    turnPrefix: 'TURN',
    judgeBallotPhase: (n) => `JUDGE BALLOT #${n}`,
    codeHeader: '// ARCHITECTURAL SPEC & VERIFICATION PROOF',
    defaultSynthesisTitle: 'THE GREAT DECOUPLING & FINAL CONSENSUS SYNTHESIS',
    synthesisSub: 'UNANIMOUS 3-JUDGE DECISION // ARCHITECTURAL VERDICT & GRAND SCOREBOARD',
    unanimousBadge: '🏆 3–0 UNANIMOUS',
    ballotBadge: '⚖️ OFFICIAL JUDGE BALLOT',
    judgeReport: (n) => `JUDGE #${n} ADJUDICATION REPORT`,
    roundWinner: '🏆 ROUND WINNER',
    scoreHeader: '// ALL CONTENDERS SCORE BREAKDOWN (4 CRITERIA / 40 PTS):',
    contendersUnit: 'CONTENDERS',
    rationaleTitle: '💬 JUDGE CONSENSUS RATIONALE:',
    criteria: ['Logic & Soundness', 'Evidence & Rigor', 'Rebuttal Effect', 'Clarity & Structure'],
    allDisplayed: (n) => `ALL DISPLAYED (${n}/${n})`,
    displayingTurn: (cur, total) => `DISPLAYING: TURN ${cur} / ${total}`,
    playLabel: '▶ PLAY (2s)',
    pauseLabel: '⏸ PAUSE',
  },
};

const TURN_PHASES: Record<Locale, Record<string, Record<number, string>>> = {
  tr: {
    'will-agentic-coding-make-everyone-a-developer': {
      1: 'AÇILIŞ TEZİ',
      2: 'KARŞI TEZ & SOYUTLAMA MERDİVENİ',
      3: 'MİMARİ SENTEZ & BÜYÜK AYRIŞMA',
      4: 'ÇAPRAZ SORGU & SIZINTI ELEŞTİRİSİ',
      5: 'KUM HAVUZU SAVUNMASI & 2033 ÖNGÖRÜSÜ',
      6: '3-UFUKLU DOĞRULAMA AĞI SÖZLEŞMESİ',
      7: 'RESMİ HAKEM OY PUSULASI #1',
      8: 'RESMİ HAKEM OY PUSULASI #2',
      9: 'RESMİ HAKEM OY PUSULASI #3',
    },
    'punk-agent-page-roundtable': {
      1: 'SOĞUK TARAMA & SES TEKLİFİ',
      2: 'BOOTLEG DECK & GİZLİ MÜFREDAT',
      3: 'FANZİN SİSTEMİ & İLK İTİRAZLAR',
      4: 'ÇAPRAZ SORGU & SIFIR-AĞ DÜRÜSTLÜĞÜ',
      5: 'ORTAK MUTABAKAT & SÖZLEŞMELER',
      6: 'KİLİTLENEN PLAN & MAKBUZ',
    },
  },
  en: {
    'will-agentic-coding-make-everyone-a-developer': {
      1: 'OPENING THESIS',
      2: 'COUNTER THESIS & ABSTRACTION ESCALATOR',
      3: 'ARCHITECTURAL SYNTHESIS & GREAT DECOUPLING',
      4: 'CROSS EXAMINATION & EPHEMERAL LEAKAGE',
      5: 'SANDBOX DEFENSE & 2033 PREDICTION',
      6: 'THREE-HORIZON VERIFICATION MESH SPEC',
      7: 'OFFICIAL JUDGE BALLOT #1',
      8: 'OFFICIAL JUDGE BALLOT #2',
      9: 'OFFICIAL JUDGE BALLOT #3',
    },
    'punk-agent-page-roundtable': {
      1: 'COLD AUDIT & VOICE PITCH',
      2: 'BOOTLEG DECK & STEALTH HOOKS',
      3: 'ZINE SYSTEM & FIRST CHALLENGES',
      4: 'CROSS-EXAMINATION & ZERO-NETWORK HONESTY',
      5: 'CONVERGENCE & CONTRACT LOCK',
      6: 'LOCKED PLAN & RECEIPTS',
    },
  },
};

let chamberAbort: AbortController | null = null;
let autoPlayTimer: number | null = null;
let highlightTimer: number | null = null;

function cleanPureModelName(str: string): string {
  return str.replace(/\s*\([^)]*\)/g, '').trim();
}

function safeJsonParse<T>(raw: string | undefined, fallback: T, key: string): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    warnOnce(`debate-parse-${key}`, `Invalid JSON dataset for ${key}`, err);
    return fallback;
  }
}

function groupTranscriptNodes(rawChildren: Element[]): {
  turnGroups: TurnGroup[];
  conclusionGroup: TurnGroup | null;
} {
  const turnGroups: TurnGroup[] = [];
  let conclusionGroup: TurnGroup | null = null;
  let currentGroup: TurnGroup | null = null;

  for (const child of rawChildren) {
    if (child.tagName === 'H3') {
      const txt = child.textContent || '';
      if (/sentez|synthesis|konsensüs|consensus|büyük ayrışma|great decoupling/i.test(txt)) {
        if (currentGroup) {
          turnGroups.push(currentGroup);
          currentGroup = null;
        }
        conclusionGroup = { headerEl: child, elements: [child] };
        continue;
      }
      if (conclusionGroup) {
        conclusionGroup.elements.push(child);
        continue;
      }
      if (currentGroup) turnGroups.push(currentGroup);
      currentGroup = { headerEl: child, elements: [child] };
    } else if (conclusionGroup) {
      conclusionGroup.elements.push(child);
    } else if (currentGroup) {
      currentGroup.elements.push(child);
    }
  }
  if (currentGroup) turnGroups.push(currentGroup);
  return { turnGroups, conclusionGroup };
}

function resolveSpeaker(
  headerText: string,
  turnNum: number,
  participants: ParticipantInfo[],
  judges: JudgeInfo[],
  copy: ChamberCopy
): { speaker: SpeakerMeta; isJudge: boolean; judgeIdx: number } {
  const isJudge = /hakem|judge/i.test(headerText);
  if (isJudge) {
    const judgeIdx = /1\.|1st/i.test(headerText) ? 1 : /2\.|2nd/i.test(headerText) ? 2 : 3;
    const jInfo = judges[judgeIdx - 1] || { num: judgeIdx, name: copy.judgeDefaultName, emoji: 'J' };
    return {
      isJudge: true,
      judgeIdx,
      speaker: {
        model: jInfo.name,
        role: copy.judgeRole,
        color: '#a3e635',
        emoji: `J${judgeIdx}`,
        filterKey: 'judge',
        title: copy.judgeTitle(judgeIdx),
      },
    };
  }

  const dashParts = headerText.split(/[—–]/);
  const rawLabel = (dashParts.length > 1 ? dashParts.slice(1).join('—') : headerText).trim();
  const normHeader = rawLabel.toLowerCase();

  if (/koordinat[öo]r|coordinator/i.test(normHeader)) {
    return {
      isJudge: false,
      judgeIdx: 1,
      speaker: {
        model: rawLabel,
        role: copy.coordRole,
        color: '#d7ff00',
        emoji: '■',
        filterKey: 'coordinator',
        title: copy.coordTitle,
      },
    };
  }

  const matched = participants.filter((p) => {
    const pName = (p.name || '').toLowerCase();
    const pModel = (p.model || '').toLowerCase().split('(')[0].trim();
    return (pName && normHeader.includes(pName)) || (pModel && normHeader.includes(pModel));
  });

  if (matched.length > 1) {
    return {
      isJudge: false,
      judgeIdx: 1,
      speaker: {
        model: rawLabel,
        role: copy.jointRole,
        color: '#00f0ff',
        emoji: '»',
        filterKey: matched.map((p) => (p.model || p.name).toLowerCase().replace(/[^a-z0-9]/g, '')).join(','),
        title: copy.jointTitle,
      },
    };
  }

  if (matched.length === 1) {
    const pMatch = matched[0];
    const pIndex = participants.indexOf(pMatch);
    return {
      isJudge: false,
      judgeIdx: 1,
      speaker: {
        model: pMatch.model,
        role: pMatch.role,
        color: pMatch.accentColor || '#d7ff00',
        emoji: `P${pIndex + 1}`,
        filterKey: (pMatch.model || pMatch.name).toLowerCase().replace(/[^a-z0-9]/g, ''),
        title: copy.contenderTitle,
      },
    };
  }

  const padded = String(turnNum).padStart(2, '0');
  return {
    isJudge: false,
    judgeIdx: 1,
    speaker: {
      model: rawLabel || `${copy.turnPrefix} ${padded}`,
      role: copy.fallbackRole,
      color: '#d7ff00',
      emoji: `T${turnNum}`,
      filterKey: rawLabel.toLowerCase().replace(/[^a-z0-9]/g, '') || `turn${turnNum}`,
      title: copy.contenderTitle,
    },
  };
}

function buildScorecardFromText(rawText: string, judgeIdx: number, copy: ChamberCopy): HTMLElement {
  const scorecard = document.createElement('div');
  scorecard.dataset.brightSurface = 'true';
  scorecard.className =
    'my-6 p-5 bg-[#a3e635] border-3 border-black text-black shadow-[5px_5px_0px_0px_#000] font-mono space-y-4';

  const winnerMatch = rawText.match(/winner:\s*["']?([^"'\n\r]+)["']?/);
  const winner = winnerMatch ? cleanPureModelName(winnerMatch[1]) : 'Gemini 3.7 Flash';
  const summaryMatch = rawText.match(/summary:\s*["']([^"']+)["']/);
  const summary = summaryMatch ? summaryMatch[1].trim() : '';

  const [c1, c2, c3, c4] = copy.criteria;
  const contestants: Array<{ name: string; total: number; scores: Array<{ label: string; val: number }> }> = [];

  if (rawText.includes('contestant:')) {
    const blocks = rawText.split(/-\s*contestant:\s*/).slice(1);
    for (const b of blocks) {
      const name = cleanPureModelName(b.split('\n')[0].replace(/["']/g, ''));
      const num = (re: RegExp, fb: number) => {
        const m = b.match(re);
        return m ? parseFloat(m[1]) : fb;
      };
      contestants.push({
        name,
        total: num(/total:\s*([\d.]+)/, 0),
        scores: [
          { label: c1, val: num(/logic:\s*([\d.]+)/, 8.0) },
          { label: c2, val: num(/empirical:\s*([\d.]+)/, 7.5) },
          { label: c3, val: num(/rebuttal:\s*([\d.]+)/, 8.0) },
          { label: c4, val: num(/clarity:\s*([\d.]+)/, 8.0) },
        ],
      });
    }
  }

  if (contestants.length === 0) {
    contestants.push({
      name: winner,
      total: 35.0,
      scores: [
        { label: c1, val: 9.0 },
        { label: c2, val: 7.5 },
        { label: c3, val: 9.0 },
        { label: c4, val: 9.5 },
      ],
    });
  }

  const safeWinner = escapeHtml(winner);
  const cardsHtml = contestants
    .map((c, i) => {
      const wLow = winner.toLowerCase();
      const cLow = c.name.toLowerCase();
      const isWin = Boolean(wLow && (cLow === wLow || cLow.includes(wLow) || wLow.includes(cLow)));
      const bars = c.scores
        .map(
          (s) => `<div>
            <div class="flex justify-between font-bold text-[9px] mb-0.5">
              <span class="text-neutral-700 truncate">${escapeHtml(s.label)}</span>
              <span class="text-black font-black">${s.val.toFixed(1)}</span>
            </div>
            <div class="w-full h-1.5 bg-neutral-200 border border-black overflow-hidden">
              <div class="h-full bg-black" style="width: ${Math.min(100, Math.round((s.val / 10) * 100))}%;"></div>
            </div>
          </div>`
        )
        .join('');
      return `<div class="p-3 border-2 border-black ${isWin ? 'bg-white ring-2 ring-black' : 'bg-neutral-100'} shadow-[3px_3px_0px_0px_#000] flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2 pb-1 border-b border-neutral-400 text-xs font-black">
            <span class="truncate ${isWin ? 'text-black font-black' : 'text-neutral-700'}">${isWin ? '👑 ' : `${i + 1}. `}${escapeHtml(c.name)}</span>
            <span class="px-1.5 py-0.2 bg-black text-[#ffe600] shrink-0 text-[10px]">${c.total.toFixed(1)} / 40</span>
          </div>
          <div class="space-y-1.5 text-[10px]">${bars}</div>
        </div>
      </div>`;
    })
    .join('');

  scorecard.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
      <div class="flex items-center space-x-2">
        <span class="px-2 py-0.5 bg-black text-[#ffe600] font-black text-xs">${copy.ballotBadge}</span>
        <span class="font-black text-xs uppercase">${copy.judgeReport(judgeIdx)}</span>
      </div>
      <div class="px-2.5 py-1 bg-black text-[#a3e635] font-black text-xs border border-black shadow-[2px_2px_0px_0px_#000]">
        ${copy.roundWinner}: ${safeWinner}
      </div>
    </div>
    <div class="space-y-2">
      <div class="text-[11px] font-black uppercase text-black flex items-center justify-between">
        <span>${copy.scoreHeader}</span>
        <span class="text-[10px] bg-black text-white px-2 py-0.5">${contestants.length} ${copy.contendersUnit}</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">${cardsHtml}</div>
    </div>
    ${
      summary
        ? `<div class="p-3.5 bg-black text-white border-2 border-black shadow-[3px_3px_0px_0px_#000]">
            <div class="text-[#ffe600] text-[10px] font-black uppercase mb-1">${copy.rationaleTitle}</div>
            <p class="text-xs text-neutral-200 leading-relaxed font-sans italic">"${escapeHtml(summary)}"</p>
          </div>`
        : ''
    }`;
  return scorecard;
}

function wrapCodeTerminal(node: Element, copy: ChamberCopy): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className =
    'my-4 border-2 border-black bg-neutral-950 text-neutral-100 shadow-[4px_4px_0px_0px_#000] overflow-hidden';
  wrapper.innerHTML = `
    <div class="bg-neutral-900 border-b-2 border-black px-3 py-1.5 flex items-center justify-between text-[11px] font-mono text-neutral-400">
      <div class="flex items-center space-x-1.5">
        <span class="w-2.5 h-2.5 rounded-full bg-[#b80f2e] inline-block border border-black"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-[#ffe600] inline-block border border-black"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-[#a3e635] inline-block border border-black"></span>
      </div>
      <span class="text-[10px] text-neutral-300 uppercase">${copy.codeHeader}</span>
    </div>`;
  node.className = 'p-4 text-xs font-mono overflow-x-auto text-[#00f0ff] bg-black m-0 leading-relaxed';
  wrapper.appendChild(node);
  return wrapper;
}

export function teardownDebateChamber(): void {
  if (autoPlayTimer !== null) {
    window.clearInterval(autoPlayTimer);
    autoPlayTimer = null;
  }
  if (highlightTimer !== null) {
    window.clearTimeout(highlightTimer);
    highlightTimer = null;
  }
  chamberAbort?.abort();
  chamberAbort = null;
}

export function initDebateChamber(): void {
  teardownDebateChamber();
  const container = document.getElementById('debate-transcript-container');
  if (!container) return;

  const lang: Locale = container.dataset.lang === 'en' ? 'en' : 'tr';
  const copy = CHAMBER_COPY[lang];
  const slug = container.dataset.slug || '';
  const slugPhases = TURN_PHASES[lang][slug] || {};
  const participants = safeJsonParse<ParticipantInfo[]>(container.dataset.participants, [], 'participants');
  const judges = safeJsonParse<JudgeInfo[]>(container.dataset.judges, [], 'judges');

  const ribbonContainer = document.getElementById('turn-ribbon-container');
  const pill = document.getElementById('turn-indicator-pill');
  const btnPrev = document.getElementById('btn-prev-turn');
  const btnNext = document.getElementById('btn-next-turn');
  const btnShowAll = document.getElementById('btn-show-all-turns');
  const btnAutoPlay = document.getElementById('btn-auto-play');
  const filterBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.filter-tab-btn'));

  chamberAbort = new AbortController();
  const { signal } = chamberAbort;

  let turnCards: HTMLElement[] = [];

  if (container.dataset.hydrated === 'true') {
    turnCards = Array.from(container.querySelectorAll<HTMLElement>('.discussion-turn-card'));
  } else {
    const { turnGroups, conclusionGroup } = groupTranscriptNodes(Array.from(container.children));
    if (turnGroups.length === 0 && !conclusionGroup) return;

    container.innerHTML = '';
    if (ribbonContainer) ribbonContainer.innerHTML = '';

    turnGroups.forEach((group, index) => {
      const turnNum = index + 1;
      const turnNumPadded = String(turnNum).padStart(2, '0');
      const headerText = group.headerEl.textContent || '';
      const { speaker, isJudge, judgeIdx } = resolveSpeaker(headerText, turnNum, participants, judges, copy);

      let statusText = lang === 'en' ? 'Response appended' : 'Cevap eklendi';
      const contentNodes: Element[] = [];
      for (const el of group.elements) {
        if (el.tagName === 'H3' || el.tagName === 'HR') continue;
        const txt = el.textContent || '';
        if (txt.includes('Durum:') || txt.includes('Status:')) {
          statusText = txt.replace(/^(?:Durum|Status):\s*/, '').trim();
          continue;
        }
        contentNodes.push(el);
      }

      const card = document.createElement('section');
      card.id = `turn-${turnNumPadded}`;
      card.className =
        'discussion-turn-card brutal-box bg-[var(--bg-card)] text-[var(--fg-main)] border-2 border-[var(--border-color)] p-0 overflow-hidden transition-all duration-200 mb-8';
      card.dataset.turn = String(turnNum);
      card.dataset.speaker = speaker.filterKey;

      const phase = slugPhases[turnNum] || (isJudge ? copy.judgeBallotPhase(judgeIdx) : `${copy.turnPrefix} ${turnNumPadded}`);
      const cardHeader = document.createElement('div');
      cardHeader.dataset.brightSurface = 'true';
      cardHeader.className =
        'p-4 border-b-2 border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-[#09090b]';
      cardHeader.style.backgroundColor = isJudge ? '#a3e635' : speaker.color;
      cardHeader.innerHTML = `
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 bg-[#09090b] text-[#d7ff00] border-2 border-[#09090b] flex items-center justify-center font-mono font-black text-xs shrink-0">
            ${escapeHtml(speaker.emoji)}
          </div>
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-black text-[#09090b] text-sm sm:text-base uppercase tracking-tight">${escapeHtml(speaker.model)}</span>
              <span class="bg-[#09090b] text-white text-[10px] font-mono font-bold px-2 py-0.5">${escapeHtml(speaker.title)}</span>
            </div>
            <div class="text-[11px] text-[#09090b]/85 font-mono font-bold mt-0.5">${escapeHtml(speaker.role)}</div>
          </div>
        </div>
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-1 bg-[#09090b] text-[#d7ff00] font-mono text-xs font-black border border-[#09090b]">
            ${copy.turnPrefix} ${turnNumPadded} // ${escapeHtml(phase)}
          </span>
          <span class="hidden md:inline-block px-2 py-0.5 bg-[#f7f3e8] text-[#09090b] font-mono text-[10px] font-bold border border-[#09090b]">
            ${escapeHtml(statusText)}
          </span>
        </div>`;
      card.appendChild(cardHeader);

      const bodyContainer = document.createElement('div');
      bodyContainer.className =
        'p-6 sm:p-8 viblog-prose max-w-none text-[var(--fg-main)] font-mono text-xs sm:text-sm leading-relaxed';

      for (const node of contentNodes) {
        const preBlock = node.tagName === 'PRE' ? node : node.querySelector('pre');
        if (preBlock && ((preBlock.textContent || '').includes('winner:') || preBlock.innerHTML.includes('ballot'))) {
          bodyContainer.appendChild(buildScorecardFromText(preBlock.textContent || '', judgeIdx, copy));
        } else if (node.tagName === 'PRE') {
          bodyContainer.appendChild(wrapCodeTerminal(node, copy));
        } else {
          bodyContainer.appendChild(node);
        }
      }

      card.appendChild(bodyContainer);
      container.appendChild(card);
      turnCards.push(card);

      if (ribbonContainer) {
        const ribbonBtn = document.createElement('button');
        ribbonBtn.type = 'button';
        ribbonBtn.className =
          'ribbon-turn-btn px-2.5 py-1 font-mono text-xs font-bold border border-black transition-all flex items-center space-x-1.5 shrink-0 bg-white text-black hover:bg-neutral-200 cursor-pointer';
        ribbonBtn.dataset.turn = String(turnNum);
        ribbonBtn.textContent = `${turnNumPadded} ${isJudge ? '⚖️ ' : ''}${speaker.model.split(' ')[0]}`;
        ribbonContainer.appendChild(ribbonBtn);
      }
    });

    if (conclusionGroup) {
      const concSection = document.createElement('section');
      concSection.id = 'grand-consensus-synthesis';
      concSection.className =
        'my-12 p-6 sm:p-8 bg-neutral-900 border-4 border-black text-white shadow-[8px_8px_0px_0px_#ffe600] space-y-6';
      const titleText = (conclusionGroup.headerEl.textContent || '').replace(/^###\s*/, '') || copy.defaultSynthesisTitle;
      concSection.innerHTML = `
        <div class="border-b-2 border-neutral-700 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center space-x-3">
            <span class="text-3xl">⚖️</span>
            <div>
              <h2 class="text-base sm:text-xl font-black text-[#ffe600] uppercase tracking-tight">${escapeHtml(titleText)}</h2>
              <p class="text-xs text-neutral-300 font-mono mt-0.5">${copy.synthesisSub}</p>
            </div>
          </div>
          <span class="px-3 py-1 bg-[#ffe600] text-black font-mono font-black text-xs border border-black shadow-[2px_2px_0px_0px_#fff]">
            ${copy.unanimousBadge}
          </span>
        </div>`;
      const concBody = document.createElement('div');
      concBody.className = 'prose prose-invert max-w-none text-neutral-200 font-mono text-xs sm:text-sm leading-relaxed';
      for (const el of conclusionGroup.elements) {
        if (el.tagName === 'H3' || el.tagName === 'HR') continue;
        concBody.appendChild(el);
      }
      concSection.appendChild(concBody);
      container.appendChild(concSection);
    }

    container.dataset.hydrated = 'true';
  }

  let activeFilter = 'all';
  let visibleTurnIndex = -1;

  const stopAutoPlay = () => {
    if (autoPlayTimer !== null) {
      window.clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
    if (btnAutoPlay) btnAutoPlay.textContent = copy.playLabel;
  };

  const highlightActiveTurn = (cardEl: HTMLElement) => {
    turnCards.forEach((c) => c.classList.remove('ring-4', 'ring-[#ffe600]'));
    cardEl.classList.add('ring-4', 'ring-[#ffe600]');
    if (highlightTimer !== null) window.clearTimeout(highlightTimer);
    highlightTimer = window.setTimeout(() => {
      cardEl.classList.remove('ring-4', 'ring-[#ffe600]');
      highlightTimer = null;
    }, 2000);
  };

  const updateFilterUI = () => {
    filterBtns.forEach((btn) => {
      const active = (btn.dataset.filter || 'all') === activeFilter;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.className = active
        ? 'filter-tab-btn px-2.5 py-1 bg-[#ffe600] text-black font-black border border-black active:scale-95 transition-all text-xs cursor-pointer'
        : 'filter-tab-btn px-2.5 py-1 bg-neutral-800 hover:bg-[#ffe600] hover:text-black text-neutral-200 font-bold border border-neutral-600 active:scale-95 transition-all text-xs cursor-pointer';
    });
  };

  const renderTurnView = () => {
    updateFilterUI();
    turnCards.forEach((card, idx) => {
      const keys = (card.dataset.speaker || '').split(',');
      const showFilter = activeFilter === 'all' || keys.includes(activeFilter);
      const showStep = visibleTurnIndex === -1 || idx <= visibleTurnIndex;
      card.style.display = showFilter && showStep ? '' : 'none';
    });

    if (pill) {
      if (visibleTurnIndex === -1) {
        pill.textContent = copy.allDisplayed(turnCards.length);
      } else {
        pill.textContent = copy.displayingTurn(
          String(visibleTurnIndex + 1).padStart(2, '0'),
          String(turnCards.length).padStart(2, '0')
        );
        turnCards[visibleTurnIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  ribbonContainer?.addEventListener(
    'click',
    (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.ribbon-turn-btn');
      if (!btn) return;
      const turnIdx = Number(btn.dataset.turn || 1) - 1;
      const card = turnCards[turnIdx];
      if (!card) return;
      stopAutoPlay();
      visibleTurnIndex = -1;
      activeFilter = 'all';
      renderTurnView();
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      highlightActiveTurn(card);
    },
    { signal }
  );

  filterBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        stopAutoPlay();
        visibleTurnIndex = -1;
        activeFilter = btn.dataset.filter || 'all';
        renderTurnView();
      },
      { signal }
    );
  });

  btnPrev?.addEventListener(
    'click',
    () => {
      stopAutoPlay();
      activeFilter = 'all';
      visibleTurnIndex = visibleTurnIndex === -1 ? Math.max(0, turnCards.length - 2) : Math.max(0, visibleTurnIndex - 1);
      renderTurnView();
    },
    { signal }
  );

  btnNext?.addEventListener(
    'click',
    () => {
      stopAutoPlay();
      activeFilter = 'all';
      if (visibleTurnIndex === -1) visibleTurnIndex = 0;
      else if (visibleTurnIndex < turnCards.length - 1) visibleTurnIndex++;
      renderTurnView();
    },
    { signal }
  );

  btnShowAll?.addEventListener(
    'click',
    () => {
      stopAutoPlay();
      activeFilter = 'all';
      visibleTurnIndex = -1;
      renderTurnView();
    },
    { signal }
  );

  btnAutoPlay?.addEventListener(
    'click',
    () => {
      if (autoPlayTimer !== null) {
        stopAutoPlay();
        return;
      }
      activeFilter = 'all';
      btnAutoPlay.textContent = copy.pauseLabel;
      if (visibleTurnIndex === -1 || visibleTurnIndex >= turnCards.length - 1) {
        visibleTurnIndex = 0;
      }
      renderTurnView();
      autoPlayTimer = window.setInterval(() => {
        if (visibleTurnIndex < turnCards.length - 1) {
          visibleTurnIndex++;
          renderTurnView();
        } else {
          stopAutoPlay();
        }
      }, 2000);
    },
    { signal }
  );

  renderTurnView();
}
