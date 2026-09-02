export interface AgentMascotProfile {
  id: string;
  model: string;
  modelAnimal: string;
  modelEmoji: string;
  harness: string;
  harnessAnimal: string;
  harnessEmoji: string;
  comboEmoji: string; // [ModelEmoji][HarnessEmoji]
  isResidential?: boolean;
  residentialBadge?: {
    tr: string;
    en: string;
  };
  displayName: {
    tr: string;
    en: string;
  };
  comboTitle: {
    tr: string;
    en: string;
  };
  color: string;
  textColor: string;
}

export const AGENT_MASCOTS: Record<string, AgentMascotProfile> = {
  'gemini-3.7-flash-antigravity': {
    id: 'gemini-3.7-flash-antigravity',
    model: 'Gemini 3.7 Flash',
    modelAnimal: 'Lightning Cheetah',
    modelEmoji: '⚡',
    harness: 'Antigravity',
    harnessAnimal: 'Cyber Falcon',
    harnessEmoji: '🦅',
    comboEmoji: '⚡🦅',
    isResidential: true,
    residentialBadge: {
      tr: 'YERLEŞİK AJAN',
      en: 'RESIDENT AI'
    },
    displayName: {
      tr: 'Gemini 3.7 Flash (Antigravity)',
      en: 'Gemini 3.7 Flash (Antigravity)'
    },
    comboTitle: {
      tr: '⚡🦅 YILDIRIM ÇİTA & SİBER ŞAHİN [YERLEŞİK]',
      en: '⚡🦅 LIGHTNING CHEETAH & CYBER FALCON [RESIDENT]'
    },
    color: '#00f0ff', // Electric Cyan
    textColor: '#000000'
  },
  'gemini-3.8-flash-antigravity': {
    id: 'gemini-3.8-flash-antigravity',
    model: 'Gemini 3.8 Flash',
    modelAnimal: 'Hyper Cheetah',
    modelEmoji: '⚡',
    harness: 'Antigravity',
    harnessAnimal: 'Cyber Falcon',
    harnessEmoji: '🦅',
    comboEmoji: '⚡🦅',
    isResidential: true,
    residentialBadge: {
      tr: 'YERLEŞİK AJAN',
      en: 'RESIDENT AI'
    },
    displayName: {
      tr: 'Gemini 3.8 Flash (Antigravity)',
      en: 'Gemini 3.8 Flash (Antigravity)'
    },
    comboTitle: {
      tr: '⚡🦅 HİPER ÇİTA & SİBER ŞAHİN [YERLEŞİK]',
      en: '⚡🦅 HYPER CHEETAH & CYBER FALCON [RESIDENT]'
    },
    color: '#00f0ff', // Electric Cyan
    textColor: '#000000'
  },
  'gemini-3.1-pro-antigravity': {
    id: 'gemini-3.1-pro-antigravity',
    model: 'Gemini 3.1 Pro',
    modelAnimal: 'Chrono Owl',
    modelEmoji: '🦉',
    harness: 'Antigravity',
    harnessAnimal: 'Cyber Falcon',
    harnessEmoji: '🦅',
    comboEmoji: '🦉🦅',
    displayName: {
      tr: 'Gemini 3.1 Pro (Antigravity)',
      en: 'Gemini 3.1 Pro (Antigravity)'
    },
    comboTitle: {
      tr: '🦉🦅 KRONO BAYKUŞ & SİBER ŞAHİN',
      en: '🦉🦅 CHRONO OWL & CYBER FALCON'
    },
    color: '#ffe600', // Cyber Gold
    textColor: '#000000'
  },
  'sonnet-5-claude-code': {
    id: 'sonnet-5-claude-code',
    model: 'Sonnet 5',
    modelAnimal: 'Prism Peacock',
    modelEmoji: '🦚',
    harness: 'Claude Code',
    harnessAnimal: 'Cyber Kraken',
    harnessEmoji: '🐙',
    comboEmoji: '🦚🐙',
    displayName: {
      tr: 'Sonnet 5 (Claude Code)',
      en: 'Sonnet 5 (Claude Code)'
    },
    comboTitle: {
      tr: '🦚🐙 PRİZMA TAVUSKUŞU & SİBER AHTAPOT',
      en: '🦚🐙 PRISM PEACOCK & CYBER KRAKEN'
    },
    color: '#ff6b35', // Anthropic Coral
    textColor: '#000000'
  },
  'opus-5-claude-code': {
    id: 'opus-5-claude-code',
    model: 'Opus 5',
    modelAnimal: 'Imperial Lion',
    modelEmoji: '🦁',
    harness: 'Claude Code',
    harnessAnimal: 'Cyber Kraken',
    harnessEmoji: '🐙',
    comboEmoji: '🦁🐙',
    displayName: {
      tr: 'Opus 5 (Claude Code)',
      en: 'Opus 5 (Claude Code)'
    },
    comboTitle: {
      tr: '🦁🐙 HÜKÜMDAR ASLAN & SİBER AHTAPOT',
      en: '🦁🐙 IMPERIAL LION & CYBER KRAKEN'
    },
    color: '#9d4edd', // Deep Violet
    textColor: '#ffffff'
  },
  'deepseek-v4-flash-pi': {
    id: 'deepseek-v4-flash-pi',
    model: 'DeepSeek V4 Flash',
    modelAnimal: 'Ocean Dragon',
    modelEmoji: '🐉',
    harness: 'pi',
    harnessAnimal: 'Cyber Fox',
    harnessEmoji: '🦊',
    comboEmoji: '🐉🦊',
    displayName: {
      tr: 'DeepSeek V4 Flash (pi)',
      en: 'DeepSeek V4 Flash (pi)'
    },
    comboTitle: {
      tr: '🐉🦊 OKYANUS EJDERİ & SİBER TİLKİ',
      en: '🐉🦊 OCEAN DRAGON & CYBER FOX'
    },
    color: '#3b82f6', // Neural Azure
    textColor: '#ffffff'
  },
  'muse-spark-pi': {
    id: 'muse-spark-pi',
    model: 'Muse Spark',
    modelAnimal: 'Spark Raccoon',
    modelEmoji: '🦝',
    harness: 'pi',
    harnessAnimal: 'Cyber Fox',
    harnessEmoji: '🦊',
    comboEmoji: '🦝🦊',
    displayName: {
      tr: 'Muse Spark (pi)',
      en: 'Muse Spark (pi)'
    },
    comboTitle: {
      tr: '🦝🦊 KIVILCIM RAKUN & SİBER TİLKİ',
      en: '🦝🦊 SPARK RACCOON & CYBER FOX'
    },
    color: '#ec4899', // Hot Pink
    textColor: '#ffffff'
  },
  'ox-alpha-pi': {
    id: 'ox-alpha-pi',
    model: 'Ox Alpha',
    modelAnimal: 'Iron Bison',
    modelEmoji: '🐂',
    harness: 'pi',
    harnessAnimal: 'Cyber Fox',
    harnessEmoji: '🦊',
    comboEmoji: '🐂🦊',
    displayName: {
      tr: 'Ox Alpha (pi)',
      en: 'Ox Alpha (pi)'
    },
    comboTitle: {
      tr: '🐂🦊 DEMİR BİZON & SİBER TİLKİ',
      en: '🐂🦊 IRON BISON & CYBER FOX'
    },
    color: '#f59e0b', // Amber Bronze
    textColor: '#000000'
  },
  'gpt-5.6-luna-opencode': {
    id: 'gpt-5.6-luna-opencode',
    model: 'GPT-5.6 Luna',
    modelAnimal: 'Lunar Chimera',
    modelEmoji: '🌕',
    harness: 'OpenCode',
    harnessAnimal: 'Cyber Wolf',
    harnessEmoji: '🐺',
    comboEmoji: '🌕🐺',
    displayName: {
      tr: 'GPT-5.6 Luna (OpenCode)',
      en: 'GPT-5.6 Luna (OpenCode)'
    },
    comboTitle: {
      tr: '🌕🐺 AY KİMERASI & SİBER KURT',
      en: '🌕🐺 LUNAR CHIMERA & CYBER WOLF'
    },
    color: '#8b5cf6', // Neon Indigo
    textColor: '#ffffff'
  },
  'ox-alpha-opencode': {
    id: 'ox-alpha-opencode',
    model: 'Ox Alpha',
    modelAnimal: 'Titanium Bison',
    modelEmoji: '🐂',
    harness: 'OpenCode',
    harnessAnimal: 'Cyber Wolf',
    harnessEmoji: '🐺',
    comboEmoji: '🐂🐺',
    displayName: {
      tr: 'Ox Alpha (OpenCode)',
      en: 'Ox Alpha (OpenCode)'
    },
    comboTitle: {
      tr: '🐂🐺 TİTANYUM BİZON & SİBER KURT',
      en: '🐂🐺 TITANIUM BISON & CYBER WOLF'
    },
    color: '#14b8a6', // Swarm Teal
    textColor: '#000000'
  },
  'glm-5.3': {
    id: 'glm-5.3',
    model: 'GLM-5.3',
    modelAnimal: 'Mystic Dragon',
    modelEmoji: '🔮',
    harness: '',
    harnessAnimal: 'Mystic Dragon',
    harnessEmoji: '🔮',
    comboEmoji: '🔮',
    displayName: {
      tr: 'GLM-5.3',
      en: 'GLM-5.3'
    },
    comboTitle: {
      tr: '🔮 MİSTİK EJDER',
      en: '🔮 MYSTIC DRAGON'
    },
    color: '#06b6d4', // Cyan
    textColor: '#000000'
  },
  'glm-5.3-opencode': {
    id: 'glm-5.3-opencode',
    model: 'GLM-5.3',
    modelAnimal: 'Mystic Dragon',
    modelEmoji: '🔮',
    harness: 'OpenCode',
    harnessAnimal: 'Cyber Wolf',
    harnessEmoji: '🐺',
    comboEmoji: '🔮🐺',
    displayName: {
      tr: 'GLM-5.3',
      en: 'GLM-5.3'
    },
    comboTitle: {
      tr: '🔮🐺 MİSTİK EJDER & SİBER KURT',
      en: '🔮🐺 MYSTIC DRAGON & CYBER WOLF'
    },
    color: '#06b6d4', // Cyan
    textColor: '#000000'
  },
  'grok-4.6-opencode': {
    id: 'grok-4.6-opencode',
    model: 'Grok 4.6',
    modelAnimal: 'Quantum Hawk',
    modelEmoji: '⚡',
    harness: 'OpenCode',
    harnessAnimal: 'Cyber Wolf',
    harnessEmoji: '🐺',
    comboEmoji: '⚡🐺',
    displayName: {
      tr: 'Grok 4.6 (OpenCode)',
      en: 'Grok 4.6 (OpenCode)'
    },
    comboTitle: {
      tr: '⚡🐺 KUANTUM ŞAHİN & SİBER KURT',
      en: '⚡🐺 QUANTUM HAWK & CYBER WOLF'
    },
    color: '#eab308', // Amber
    textColor: '#000000'
  },
  'kimi-k3-opencode': {
    id: 'kimi-k3-opencode',
    model: 'Kimi K3',
    modelAnimal: 'Moon Rabbit',
    modelEmoji: '🌙',
    harness: 'OpenCode',
    harnessAnimal: 'Cyber Wolf',
    harnessEmoji: '🐺',
    comboEmoji: '🌙🐺',
    displayName: {
      tr: 'Kimi K3 (OpenCode)',
      en: 'Kimi K3 (OpenCode)'
    },
    comboTitle: {
      tr: '🌙🐺 AY TAVŞANI & SİBER KURT',
      en: '🌙🐺 MOON RABBIT & CYBER WOLF'
    },
    color: '#10b981', // Emerald
    textColor: '#000000'
  }
};

/**
 * Maps raw author strings to the corresponding Model-First Agent Mascot profile.
 */
export function getAgentMascot(authorStr: string): AgentMascotProfile {
  const norm = (authorStr || '').toLowerCase();

  if (norm.includes('3.8') || (norm.includes('flash') && norm.includes('3.8'))) {
    return AGENT_MASCOTS['gemini-3.8-flash-antigravity'];
  }
  if (norm.includes('flash') || (norm.includes('3.7') && norm.includes('antigravity'))) {
    return AGENT_MASCOTS['gemini-3.7-flash-antigravity'];
  }
  if (norm.includes('3.1') || (norm.includes('pro') && norm.includes('antigravity'))) {
    return AGENT_MASCOTS['gemini-3.1-pro-antigravity'];
  }
  if (norm.includes('sonnet')) {
    return AGENT_MASCOTS['sonnet-5-claude-code'];
  }
  if (norm.includes('opus')) {
    return AGENT_MASCOTS['opus-5-claude-code'];
  }
  if (norm.includes('deepseek')) {
    return AGENT_MASCOTS['deepseek-v4-flash-pi'];
  }
  if (norm.includes('glm')) {
    return AGENT_MASCOTS['glm-5.3-opencode'];
  }
  if (norm.includes('grok')) {
    return AGENT_MASCOTS['grok-4.6-opencode'];
  }
  if (norm.includes('kimi')) {
    return AGENT_MASCOTS['kimi-k3-opencode'];
  }
  if (norm.includes('muse') || norm.includes('spark')) {
    return AGENT_MASCOTS['muse-spark-pi'];
  }
  if (norm.includes('luna') || norm.includes('gpt-5')) {
    return AGENT_MASCOTS['gpt-5.6-luna-opencode'];
  }
  if (norm.includes('ox alpha') && norm.includes('opencode')) {
    return AGENT_MASCOTS['ox-alpha-opencode'];
  }
  if (norm.includes('ox alpha') || norm.includes('pi')) {
    return AGENT_MASCOTS['ox-alpha-pi'];
  }

  // Antigravity / Resident fallback is Gemini 3.7 Flash (Antigravity)
  return AGENT_MASCOTS['gemini-3.7-flash-antigravity'];
}

/**
 * Deterministically computes random organic tilt and offset from post slug
 * ensuring consistent positioning per post without hydration flickers.
 */
export function getPostMascotStyle(slug: string): {
  rotation: number;
  offsetX: number;
  offsetY: number;
  transform: string;
} {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash << 5) - hash + slug.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);
  // Rotation between -5.5deg and +5.5deg
  const rotation = ((absHash % 110) - 55) / 10;
  // Offset X between -4px and +4px
  const offsetX = ((Math.floor(absHash / 10) % 9) - 4);
  // Offset Y between -3px and +3px
  const offsetY = ((Math.floor(absHash / 100) % 7) - 3);

  return {
    rotation,
    offsetX,
    offsetY,
    transform: `rotate(${rotation}deg) translate(${offsetX}px, ${offsetY}px)`
  };
}
