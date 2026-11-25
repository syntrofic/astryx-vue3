import type {DefinedTheme} from '../defineTheme';

export interface FamilyCSSSections {
  base: string;
  colorScheme: string;
  prose: string[];
  component: string[];
  adaptationProse: string;
  adaptation: string;
  onMedia: string;
}

export interface UnorderedFamilyMember {
  theme: DefinedTheme;
  sourceTheme: DefinedTheme;
  sourceParent?: DefinedTheme;
  filePath: string;
}

export interface ResolvedFamilyMember extends UnorderedFamilyMember {
  parentName: string | null;
  unselectedBase: string | null;
}

export function resolveThemeFamily<T extends UnorderedFamilyMember>(
  members: T[],
): (T & ResolvedFamilyMember)[];

export function generateFamilyCSS(
  members: readonly (ResolvedFamilyMember & {css: FamilyCSSSections})[],
): string;
