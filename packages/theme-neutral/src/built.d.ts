/**
 * Generated Vue-compatible declarations for @syntrofic/theme-neutral/built.
 */
import type {DefinedTheme} from '@syntrofic/core/theme';
import type {IconRegistry} from '@syntrofic/core/Icon';

export declare const neutralIconRegistry: IconRegistry;
export declare const neutralTheme: DefinedTheme & {
  readonly name: 'neutral';
  readonly __built: true;
};

// The public augmentation is the upstream contract. The relative duplicate is
// the same shipped core type file, so workspace-linked packages augment it even
// when TypeScript resolves this theme through its realpath outside node_modules.
declare module '@syntrofic/core/Badge' {
  interface BadgeVariantMap {
    'gray': true;
  }
}

declare module '../../core/src/components/Badge/index.ts' {
  interface BadgeVariantMap {
    'gray': true;
  }
}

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
