/**
 * Generated declarations for @syntrofic/theme-chocolate (the `.` export).
 * Mirrors the upstream @astryxdesign surface: the unbuilt defineTheme result,
 * the palette data, the icon registry and the color modes, plus the additive
 * Vue packaging metadata. Regenerate: node scripts/release/gen-theme-source.mjs
 */
import type {ResolvedDefinedTheme} from '@syntrofic/core/theme';
import type {IconRegistry} from '@syntrofic/core/Icon';

export declare const colorModes: readonly ["light", "dark"];
export declare const chocolateTheme: ResolvedDefinedTheme<never>;
export declare const chocolateIconRegistry: IconRegistry;

export declare const themeName: "chocolate";
export declare const themeDisplayName: "Chocolate";
export declare const themeDescription: "Warm chocolate theme for Astryx - rich brown palette with Fraunces headings, Albert Sans body, and Lucide icons";
export declare const themeColorModes: readonly ["light", "dark"];
export declare const themeCssPath: '@syntrofic/theme-chocolate/theme.css';
export declare const themeFontsCssPath: '@syntrofic/theme-chocolate/fonts.css';
export declare const themeSource: {
  readonly package: '@astryxdesign/theme-chocolate';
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
