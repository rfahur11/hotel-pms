export const THEME_PRESETS = [
  'classic-stone',
  'tropical-resort',
  'urban-boutique',
] as const;

export type ThemePreset = (typeof THEME_PRESETS)[number];

export interface ThemeTokens {
  label: string;
  description: string;
  pageBg: string;
  headerBg: string;
  headerBorder: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  inputBg: string;
  inputBorder: string;
  primaryBtn: string;
  badgeAvailable: string;
  chipBg: string;
}

export const THEME_PRESET_MAP: Record<ThemePreset, ThemeTokens> = {
  'classic-stone': {
    label: 'Classic Stone',
    description: 'Warm neutral hospitality aesthetic with crisp stone contrast.',
    pageBg: 'bg-stone-50 text-stone-900',
    headerBg: 'bg-white',
    headerBorder: 'border-stone-200',
    surfaceBg: 'bg-white',
    surfaceMutedBg: 'bg-stone-50',
    surfaceBorder: 'border-stone-200',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-600',
    inputBg: 'bg-white text-stone-900',
    inputBorder: 'border-stone-300',
    primaryBtn: 'bg-stone-900 text-white hover:bg-stone-800',
    badgeAvailable: 'bg-emerald-50 text-emerald-800',
    chipBg: 'bg-stone-100 text-stone-700',
  },
  'tropical-resort': {
    label: 'Tropical Resort',
    description: 'Airy coastal palette with deep teal accents.',
    pageBg: 'bg-teal-50/40 text-slate-900',
    headerBg: 'bg-white',
    headerBorder: 'border-teal-200',
    surfaceBg: 'bg-white',
    surfaceMutedBg: 'bg-teal-50/60',
    surfaceBorder: 'border-teal-200',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    inputBg: 'bg-white text-slate-900',
    inputBorder: 'border-teal-300',
    primaryBtn: 'bg-teal-800 text-white hover:bg-teal-900',
    badgeAvailable: 'bg-teal-50 text-teal-800',
    chipBg: 'bg-teal-50 text-teal-800',
  },
  'urban-boutique': {
    label: 'Urban Boutique',
    description: 'Cohesive dark-slate boutique theme with high-contrast highlights.',
    pageBg: 'bg-zinc-950 text-zinc-100',
    headerBg: 'bg-zinc-900',
    headerBorder: 'border-zinc-800',
    surfaceBg: 'bg-zinc-900',
    surfaceMutedBg: 'bg-zinc-950',
    surfaceBorder: 'border-zinc-800',
    textPrimary: 'text-zinc-100',
    textSecondary: 'text-zinc-400',
    inputBg: 'bg-zinc-950 text-zinc-100',
    inputBorder: 'border-zinc-700',
    primaryBtn: 'bg-zinc-100 text-zinc-950 hover:bg-white',
    badgeAvailable: 'bg-emerald-950 text-emerald-300',
    chipBg: 'bg-zinc-800 text-zinc-200',
  },
};

export function getThemeTokens(preset?: ThemePreset | null): ThemeTokens {
  if (preset && preset in THEME_PRESET_MAP) {
    return THEME_PRESET_MAP[preset];
  }
  return THEME_PRESET_MAP['classic-stone'];
}
