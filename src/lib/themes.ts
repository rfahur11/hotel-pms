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
    pageBg: 'bg-[var(--brand-bg)] text-stone-900',
    headerBg: 'bg-white',
    headerBorder: 'border-stone-200',
    surfaceBg: 'bg-[var(--brand-surface)]',
    surfaceMutedBg: 'bg-stone-50',
    surfaceBorder: 'border-stone-200',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-600',
    inputBg: 'bg-white text-stone-900',
    inputBorder: 'border-stone-300',
    primaryBtn: 'bg-[var(--brand-accent)] text-white hover:opacity-90',
    badgeAvailable: 'bg-emerald-50 text-emerald-800',
    chipBg: 'bg-stone-100 text-stone-700',
  },
  'tropical-resort': {
    label: 'Tropical Resort',
    description: 'Warm sandstone ivory with deep forest-emerald accents.',
    pageBg: 'bg-[var(--brand-bg)] text-[#1C2420]',
    headerBg: 'bg-[#FAF8F5]/95 backdrop-blur-md',
    headerBorder: 'border-[#E7E0D6]',
    surfaceBg: 'bg-[var(--brand-surface)]',
    surfaceMutedBg: 'bg-[#F4EFE6]',
    surfaceBorder: 'border-[#E5DDD0]',
    textPrimary: 'text-[#1C2420]',
    textSecondary: 'text-[#5C635E]',
    inputBg: 'bg-white text-[#1C2420]',
    inputBorder: 'border-[#D6CDC0]',
    primaryBtn: 'bg-[var(--brand-accent)] text-[#FAF8F5] hover:opacity-90',
    badgeAvailable: 'bg-[#E8F0EC] text-[#163F34]',
    chipBg: 'bg-[#F3EFE8] text-[#4A504B]',
  },
  'urban-boutique': {
    label: 'Urban Boutique',
    description: 'Cohesive dark-slate boutique theme with high-contrast highlights.',
    pageBg: 'bg-[var(--brand-bg)] text-zinc-100',
    headerBg: 'bg-zinc-900',
    headerBorder: 'border-zinc-800',
    surfaceBg: 'bg-[var(--brand-surface)]',
    surfaceMutedBg: 'bg-zinc-950',
    surfaceBorder: 'border-zinc-800',
    textPrimary: 'text-zinc-100',
    textSecondary: 'text-zinc-400',
    inputBg: 'bg-zinc-950 text-zinc-100',
    inputBorder: 'border-zinc-700',
    primaryBtn: 'bg-[var(--brand-accent)] text-white hover:opacity-90',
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
