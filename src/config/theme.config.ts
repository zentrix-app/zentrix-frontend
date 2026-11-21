export interface ThemeConfig {
  primaryColor: string;
  primaryForeground?: string;
  radius?: string;
}

export const DEFAULT_PRIMARY_COLOR = '#00FF7F';
export const DEFAULT_PRIMARY_FOREGROUND = '#0a1117';
export const DEFAULT_RADIUS = '1rem';

export function getThemeConfig(): ThemeConfig {
  return {
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || DEFAULT_PRIMARY_COLOR,
    primaryForeground: process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND || DEFAULT_PRIMARY_FOREGROUND,
    radius: process.env.NEXT_PUBLIC_THEME_RADIUS || DEFAULT_RADIUS
  };
}

export const themeConfig: ThemeConfig = getThemeConfig();
