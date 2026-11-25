// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {AnimatedLayout} from '../motion/animatedLayout';
import {createSharedContext} from './sharedContext';

export interface SideNavShell {
  readonly animatedLayout: AnimatedLayout;
  attachSideNav(): () => void;
  rail(): HTMLElement | null;
  column(): HTMLElement | null;
  beforeRailChange(): void;
  afterRailChange(): () => void;
  landContent(): void;
}

export const SideNavShellContext = createSharedContext<SideNavShell | null>(
  'SideNavShellContext', 1, null,
);
