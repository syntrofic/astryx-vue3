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

// Also augment the real path used by workspace-linked source consumers.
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
