// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNode, VNodeChild} from 'vue';

export interface NavigationScreenProps {
  title: string;
  backTitle?: string;
  endContent?: VNodeChild;
  titleDisplayMode?: 'large' | 'inline';
  children?: VNodeChild;
}

export interface NavigationStackProps<T> {
  root: VNode;
  path: readonly T[];
  onPathChange: (path: T[]) => void;
  renderScreen: (entry: T, index: number) => VNode;
  getKey?: (entry: T, index: number) => string | number;
  isInteractivePopEnabled?: boolean;
  label?: string;
  'data-testid'?: string;
}

export interface NavigationStackApi<T = unknown> {
  push: (entry: T, options?: {source?: Element | null}) => void;
  pop: () => void;
  popToRoot: () => void;
  readonly depth: number;
}
