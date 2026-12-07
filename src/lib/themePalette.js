/**
 * Calibrated Architectural Semantic Palette for SystemBlocks.
 * Maps any legacy hex color (including harsh #00ffff / #ff0055 / #ec4899 neon values)
 * into restrained, professional engineering tones suitable for both Graphite Dark
 * and Architectural Light themes.
 */

const SEMANTIC_FAMILIES = {
  blue: {
    dark: {
      accent: '#60a5fa',
      stroke: '#3b82f6',
      tintBg: 'rgba(59, 130, 246, 0.12)',
      tintBorder: 'rgba(96, 165, 250, 0.26)',
      packet: '#3b82f6',
    },
    light: {
      accent: '#2563eb',
      stroke: '#2563eb',
      tintBg: 'rgba(37, 99, 235, 0.08)',
      tintBorder: 'rgba(37, 99, 235, 0.22)',
      packet: '#2563eb',
    },
  },
  sky: {
    dark: {
      accent: '#38bdf8',
      stroke: '#0284c7',
      tintBg: 'rgba(56, 189, 248, 0.11)',
      tintBorder: 'rgba(56, 189, 248, 0.24)',
      packet: '#0ea5e9',
    },
    light: {
      accent: '#0284c7',
      stroke: '#0284c7',
      tintBg: 'rgba(2, 132, 199, 0.08)',
      tintBorder: 'rgba(2, 132, 199, 0.22)',
      packet: '#0284c7',
    },
  },
  emerald: {
    dark: {
      accent: '#34d399',
      stroke: '#10b981',
      tintBg: 'rgba(16, 185, 129, 0.12)',
      tintBorder: 'rgba(52, 211, 153, 0.25)',
      packet: '#10b981',
    },
    light: {
      accent: '#059669',
      stroke: '#059669',
      tintBg: 'rgba(5, 150, 105, 0.08)',
      tintBorder: 'rgba(5, 150, 105, 0.22)',
      packet: '#059669',
    },
  },
  amber: {
    dark: {
      accent: '#fbbf24',
      stroke: '#d97706',
      tintBg: 'rgba(245, 158, 11, 0.12)',
      tintBorder: 'rgba(251, 191, 36, 0.25)',
      packet: '#f59e0b',
    },
    light: {
      accent: '#b45309',
      stroke: '#d97706',
      tintBg: 'rgba(217, 119, 6, 0.09)',
      tintBorder: 'rgba(217, 119, 6, 0.24)',
      packet: '#d97706',
    },
  },
  violet: {
    dark: {
      accent: '#a78bfa',
      stroke: '#7c3aed',
      tintBg: 'rgba(139, 92, 246, 0.12)',
      tintBorder: 'rgba(167, 139, 250, 0.25)',
      packet: '#8b5cf6',
    },
    light: {
      accent: '#6d28d9',
      stroke: '#6d28d9',
      tintBg: 'rgba(109, 40, 217, 0.08)',
      tintBorder: 'rgba(109, 40, 217, 0.22)',
      packet: '#7c3aed',
    },
  },
  indigo: {
    dark: {
      accent: '#818cf8',
      stroke: '#6366f1',
      tintBg: 'rgba(99, 102, 241, 0.12)',
      tintBorder: 'rgba(129, 140, 248, 0.25)',
      packet: '#6366f1',
    },
    light: {
      accent: '#4f46e5',
      stroke: '#4f46e5',
      tintBg: 'rgba(79, 70, 229, 0.08)',
      tintBorder: 'rgba(79, 70, 229, 0.22)',
      packet: '#4f46e5',
    },
  },
  rose: {
    dark: {
      accent: '#fb7185',
      stroke: '#e11d48',
      tintBg: 'rgba(225, 29, 72, 0.13)',
      tintBorder: 'rgba(251, 113, 133, 0.28)',
      packet: '#ef4444',
    },
    light: {
      accent: '#dc2626',
      stroke: '#dc2626',
      tintBg: 'rgba(220, 38, 38, 0.08)',
      tintBorder: 'rgba(220, 38, 38, 0.24)',
      packet: '#dc2626',
    },
  },
  neutral: {
    dark: {
      accent: '#9ca3af',
      stroke: '#525866',
      tintBg: 'rgba(156, 163, 175, 0.10)',
      tintBorder: 'rgba(156, 163, 175, 0.22)',
      packet: '#9ca3af',
    },
    light: {
      accent: '#4b5563',
      stroke: '#6b7280',
      tintBg: 'rgba(75, 85, 99, 0.08)',
      tintBorder: 'rgba(75, 85, 99, 0.20)',
      packet: '#4b5563',
    },
  },
};

const COLOR_TO_FAMILY = {
  '#0ff': 'sky',
  '#00ffff': 'sky',
  '#22d3ee': 'sky',
  '#06b6d4': 'sky',
  '#38bdf8': 'sky',
  '#0ea5e9': 'sky',
  '#3b82f6': 'blue',
  '#60a5fa': 'blue',
  '#2563eb': 'blue',
  '#10b981': 'emerald',
  '#22c55e': 'emerald',
  '#34d399': 'emerald',
  '#059669': 'emerald',
  '#eab308': 'amber',
  '#facc15': 'amber',
  '#f59e0b': 'amber',
  '#f97316': 'amber',
  '#d97706': 'amber',
  '#ff9900': 'amber',
  '#a855f7': 'violet',
  '#8b5cf6': 'violet',
  '#c084fc': 'violet',
  '#7c3aed': 'violet',
  '#8c4fff': 'violet',
  '#ec4899': 'indigo',
  '#db2777': 'indigo',
  '#f472b6': 'indigo',
  '#c925d1': 'indigo',
  '#6366f1': 'indigo',
  '#ff0055': 'rose',
  '#f43f5e': 'rose',
  '#ef4444': 'rose',
  '#dc2626': 'rose',
  '#dc382d': 'rose',
  '#64748b': 'neutral',
  '#94a3b8': 'neutral',
  '#475569': 'neutral',
  '#334155': 'neutral',
};

export function getActiveTheme() {
  if (typeof document !== 'undefined' && document.documentElement?.dataset?.theme === 'light') {
    return 'light';
  }
  return 'dark';
}

export function resolveSemanticPalette(rawColor, fallbackFamily = 'blue', explicitTheme) {
  const theme = explicitTheme || getActiveTheme();
  const normalized =
    typeof rawColor === 'string' ? rawColor.trim().toLowerCase().split('/')[0] : '';
  const familyKey = COLOR_TO_FAMILY[normalized] || fallbackFamily;
  const family = SEMANTIC_FAMILIES[familyKey] || SEMANTIC_FAMILIES.blue;
  return family[theme === 'light' ? 'light' : 'dark'];
}
