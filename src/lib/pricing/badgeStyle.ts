import type { CSSProperties } from 'react';

export interface BadgeColorPreset {
  id: string;
  label: string;
  swatch: string;
  className: string;
}

export const BADGE_COLOR_PRESETS: BadgeColorPreset[] = [
  {
    id: 'red',
    label: 'Rojo',
    swatch: '#DC2626',
    className: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  },
  {
    id: 'green',
    label: 'Verde',
    swatch: '#059669',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  },
  {
    id: 'orange',
    label: 'Naranja',
    swatch: '#D97706',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  },
  {
    id: 'blue',
    label: 'Azul',
    swatch: '#0284C7',
    className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  },
  {
    id: 'black',
    label: 'Negro',
    swatch: '#111827',
    className: 'bg-neutral-900 text-white ring-1 ring-neutral-900',
  },
  {
    id: 'purple',
    label: 'Violeta',
    swatch: '#7C3AED',
    className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  },
  {
    id: 'gold',
    label: 'Dorado',
    swatch: '#CA8A04',
    className: 'bg-yellow-100 text-yellow-900 ring-1 ring-yellow-300',
  },
  {
    id: 'pink',
    label: 'Rosa',
    swatch: '#DB2777',
    className: 'bg-pink-50 text-pink-700 ring-1 ring-pink-200',
  },
];

const PRESET_MAP = new Map(BADGE_COLOR_PRESETS.map((p) => [p.id, p]));
const HEX_COLOR_RE = /^#([0-9a-f]{6})$/i;

export function isValidBadgeVariant(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return PRESET_MAP.has(trimmed) || HEX_COLOR_RE.test(trimmed);
}

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Luminancia relativa YIQ
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 155 ? '#111827' : '#FFFFFF';
}

export function resolveBadgePresentation(
  variant?: string | null,
  badgeText?: string
): { className: string; style?: CSSProperties } {
  const v = typeof variant === 'string' ? variant.trim() : '';

  if (HEX_COLOR_RE.test(v)) {
    return {
      className: 'ring-1 ring-black/10',
      style: {
        backgroundColor: v,
        color: getContrastTextColor(v),
      },
    };
  }

  const preset = PRESET_MAP.get(v);
  if (preset) {
    return { className: preset.className };
  }

  if (badgeText && badgeText.toUpperCase() === 'ENVÍO GRATIS') {
    return { className: PRESET_MAP.get('green')!.className };
  }

  return { className: PRESET_MAP.get('red')!.className };
}
