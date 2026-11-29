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

// The public augmentation is the upstream contract. The relative duplicate is
// the same shipped core type file, so workspace-linked packages augment it even
// when TypeScript resolves this theme through its realpath outside node_modules.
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
