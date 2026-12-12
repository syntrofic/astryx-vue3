/**
 * Generated Vue-compatible declarations for @syntrofic/theme-stone/built.
 */
import type {DefinedTheme} from '@syntrofic/core/theme';
import type {IconRegistry} from '@syntrofic/core/Icon';

export declare const stoneIconRegistry: IconRegistry;
export declare const stoneTheme: DefinedTheme & {
  readonly name: 'stone';
  readonly __built: true;
};

// Also augment the real path used by workspace-linked source consumers.
declare module '@syntrofic/core/ProgressBar' {
  interface ProgressBarVariantMap {
    'disabled': true;
  }
}

declare module '../../core/src/components/ProgressBar/index.ts' {
  interface ProgressBarVariantMap {
    'disabled': true;
  }
}
