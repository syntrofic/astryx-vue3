type Mode = 'light' | 'dark';
type ByMode<T> = Readonly<Partial<Record<Mode, Readonly<Record<string, T>>>>>;

export interface ThemePreviewColors {
  palette: Readonly<Record<string, ByMode<string>>>;
  seeds: Readonly<Partial<Record<string, string>>>;
  uses: Readonly<Partial<Record<string, ByMode<readonly string[]>>>>;
}
