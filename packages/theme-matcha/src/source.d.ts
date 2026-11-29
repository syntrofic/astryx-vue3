/**
 * Generated declarations for @syntrofic/theme-matcha (the `.` export).
 * Mirrors the upstream @astryxdesign surface: the unbuilt defineTheme result,
 * the palette data, the icon registry and the color modes, plus the additive
 * Vue packaging metadata. Regenerate: node scripts/release/gen-theme-source.mjs
 */
import type {ResolvedDefinedTheme} from '@syntrofic/core/theme';
import type {IconRegistry} from '@syntrofic/core/Icon';

export declare const colorModes: readonly ["light", "dark"];
export declare const matchaTheme: ResolvedDefinedTheme<never>;
export declare const matchaIconRegistry: IconRegistry;

export declare const themeName: "matcha";
export declare const themeDisplayName: "Matcha";
export declare const themeDescription: "Earthy greens with a calm, organic feel. Naturalistic and grounded, great for wellness or content-first apps.";
export declare const themeColorModes: readonly ["light", "dark"];
export declare const themeCssPath: '@syntrofic/theme-matcha/theme.css';
export declare const themeFontsCssPath: '@syntrofic/theme-matcha/fonts.css';
export declare const themeSource: {
  readonly package: '@astryxdesign/theme-matcha';
  readonly version: '0.7.17';
  readonly license: 'MIT';
};
export interface ThemeVendorMeta {
  readonly name: typeof themeName;
  readonly displayName: typeof themeDisplayName;
  readonly description: typeof themeDescription;
  readonly colorModes: typeof themeColorModes;
  readonly css: typeof themeCssPath;
  readonly fontsCss: typeof themeFontsCssPath;
  readonly source: typeof themeSource;
}
export declare const themeMeta: ThemeVendorMeta;
export default themeMeta;
