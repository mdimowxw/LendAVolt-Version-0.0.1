export type AccentScheme = 'emerald' | 'cyan' | 'amber' | 'blue' | 'rose';

export interface AccentSchemeOption {
  id: AccentScheme;
  label: string;
  primary: string;
  hover: string;
  bright: string;
  strong: string;
  darker: string;
  ink: string;
}

export const ACCENT_SCHEMES: AccentSchemeOption[] = [
  {
    id: 'emerald',
    label: 'Volt Green',
    primary: '#22C55E',
    hover: '#1EA850',
    bright: '#4ADE80',
    strong: '#16A34A',
    darker: '#15803D',
    ink: '#051B0C',
  },
  {
    id: 'cyan',
    label: 'Electric Cyan',
    primary: '#06B6D4',
    hover: '#0891B2',
    bright: '#22D3EE',
    strong: '#0891B2',
    darker: '#0E7490',
    ink: '#03191F',
  },
  {
    id: 'amber',
    label: 'Solar Amber',
    primary: '#F59E0B',
    hover: '#D97706',
    bright: '#FBBF24',
    strong: '#D97706',
    darker: '#B45309',
    ink: '#1F1302',
  },
  {
    id: 'blue',
    label: 'Cobalt Blue',
    primary: '#3B82F6',
    hover: '#2563EB',
    bright: '#60A5FA',
    strong: '#2563EB',
    darker: '#1D4ED8',
    ink: '#FFFFFF',
  },
  {
    id: 'rose',
    label: 'Pulse Rose',
    primary: '#F43F5E',
    hover: '#E11D48',
    bright: '#FB7185',
    strong: '#E11D48',
    darker: '#BE123C',
    ink: '#FFFFFF',
  },
];

export const SUPPORT_CONTACTS = {
  githubUsername: 'mdimowxw',
  instagramHandle: 'm.dimowv_',
  instagramUrl: 'https://www.instagram.com/m.dimowv_/',
  email: 'angel2109@abv.bg',
  buyMeACoffeeHandle: 'm1hail',
  buyMeACoffeeUrl: 'https://buymeacoffee.com/m1hail',
} as const;

const THEME_STORAGE_KEY = 'lendavolt_theme_mode';
const ACCENT_STORAGE_KEY = 'lendavolt_accent_scheme';

export function loadThemePrefs(): { isDark: boolean; accentScheme: AccentScheme } {
  if (typeof window === 'undefined') {
    return { isDark: true, accentScheme: 'emerald' };
  }
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const savedAccent = window.localStorage.getItem(ACCENT_STORAGE_KEY) as AccentScheme | null;
    const validAccent = ACCENT_SCHEMES.some((s) => s.id === savedAccent)
      ? (savedAccent as AccentScheme)
      : 'emerald';
    return {
      isDark: savedTheme === 'light' ? false : true,
      accentScheme: validAccent,
    };
  } catch {
    return { isDark: true, accentScheme: 'emerald' };
  }
}

export function saveThemePrefs(isDark: boolean, accentScheme: AccentScheme): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    window.localStorage.setItem(ACCENT_STORAGE_KEY, accentScheme);
  } catch {
    // Ignore storage quota errors
  }
}
