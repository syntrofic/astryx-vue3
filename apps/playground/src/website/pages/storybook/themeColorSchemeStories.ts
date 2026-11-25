// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Fragment, h} from 'vue';
import {Theme, useTheme} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

import { neutralTheme } from './themeStoryPresets';
const Probe = view<{
    name: string;
}>((attrs) => {
    const { name } = attrs;
    const theme = useTheme();
    return () => ((h("p", { "data-probe": name, "data-hook-mode": theme.mode, style: { color: 'light-dark(rgb(1, 2, 3), rgb(4, 5, 6))' } }, [name])));
});
const CasesView = view<Record<string, never>>(() => {
    return () => ((h(Theme, { theme: neutralTheme, mode: "system" }, { default: () => [
            h(Probe, { name: "root-system" }),
            h(Theme, { theme: neutralTheme, mode: "light" }, { default: () => [
                    h(Probe, { name: "forced-light" }),
                    h(Theme, { theme: neutralTheme, mode: "system" }, { default: () => [h(Probe, { name: "system-under-light" })] })
                ] }),
            h(Theme, { theme: neutralTheme, mode: "system" }, { default: () => [h(Probe, { name: "system-under-system" })] })
        ] })));
});
const ForcedRootView = view<Record<string, never>>(() => {
    return () => ((h(Fragment, null, [
        h(Probe, { name: "page" }),
        h(Theme, { theme: neutralTheme, mode: "dark" }, { default: () => [h(Probe, { name: "forced-root" })] })
    ])));
});
const fixtures: readonly Fixture[] = [
  {name: 'Cases', view: CasesView, defaultTheme: 'none', layout: 'fullscreen'},
  {name: 'ForcedRoot', view: ForcedRootView, title: 'Forced root', defaultTheme: 'none', layout: 'fullscreen'},
];
export default fixtures;
