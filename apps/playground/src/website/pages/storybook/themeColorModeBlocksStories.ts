// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {Heading, MediaTheme, Pagination, Stack, Text, TextInput, Theme, defineTheme, type ThemeMode} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

// =============================================================================
// Themes
// =============================================================================
/** The same theme with nothing set: what the other mode keeps. */
const plainTheme = defineTheme({ name: 'color-mode-plain' });
/** A dark-only ghost button background and a light-only field border. */
const blocksTheme = defineTheme({
    name: 'color-mode-blocks',
    components: {
        button: {
            'variant:ghost': {
                '@dark': {
                    backgroundColor: '#ff00ff',
                    ':active': { backgroundColor: '#550055' },
                },
            },
        },
        'text-input': { base: { '@light': { borderColor: '#00ff00' } } },
        text: { base: { '@dark': { fontSize: '30px', color: '#ff8800' } } },
        heading: { base: { '@dark': { fontWeight: '300' } } },
    },
});
const Subjects = view<{
    label: string;
}>((attrs) => {
    const { label } = attrs;
    const page = ref(2);
    const setPage = (next: typeof page.value) => { page.value = next; };
    return () => ((h(Stack, { gap: 2 }, { default: () => [
            h(Text, { weight: "semibold" }, { default: () => [label] }),
            h(Pagination, {
                page: page.value,
                totalPages: 5,
                onChange: setPage,
                label: `Pagination: ${label}`
            }),
            h("div", { "data-probe": "error" }, [h(TextInput, {
                    label: "Email",
                    value: "",
                    onChange: () => { },
                    status: { type: 'error', message: 'Required' }
                })]),
            h("div", { "data-probe": "plain" }, [h(TextInput, { label: "Name", value: "", onChange: () => { } })])
        ] })));
});
const Explicit = view<Record<string, never>>(() => {
    return () => ((h(Stack, { gap: 2 }, { default: () => [
            h("div", { "data-probe": "explicit-text" }, [h(Text, { size: "lg", color: "secondary" }, { default: () => ["Explicit size and color"] })]),
            h("div", { "data-probe": "explicit-heading" }, [h(Heading, { level: 2, weight: "bold" }, { default: () => ["Explicit weight"] })]),
            h("div", { "data-probe": "plain-text" }, [h(Text, null, { default: () => ["No explicit props"] })])
        ] })));
});
const Page = view<Omit<{
    children: VNodeChild;
}, 'children'>>((_attrs, slots) => {
    return () => ((h("div", { style: {
            backgroundColor: 'var(--color-background-body)',
            color: 'var(--color-text-primary)',
            padding: "16px",
        } }, [slots.default?.()])));
});
const Surface = view<Omit<{
    mode: 'light' | 'dark';
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { mode, } = attrs;
    return () => ((h("div", { style: {
            backgroundColor: 'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
            padding: "16px",
        } }, [h(MediaTheme, { mode: mode }, { default: () => [slots.default?.()] })])));
});
const Case = view<Omit<{
    id: string;
    theme: typeof plainTheme;
    mode: ThemeMode;
    children?: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { id, theme, mode, } = attrs;
    return () => ((h("section", { "data-case": id }, [h(Theme, { theme: theme, mode: mode }, { default: () => [h(Page, null, { default: () => [slots.default?.() ?? h(Subjects, { label: `${theme.name}, ${mode}` })] })] })])));
});
const CasesDemo = view<Record<string, never>>(() => {
    return () => ((h(Stack, { gap: 4 }, { default: () => [
            h(Case, { id: "plain-light", theme: plainTheme, mode: "light" }),
            h(Case, { id: "plain-dark", theme: plainTheme, mode: "dark" }),
            h(Case, { id: "blocks-light", theme: blocksTheme, mode: "light" }),
            h(Case, { id: "blocks-dark", theme: blocksTheme, mode: "dark" }),
            h(Case, { id: "blocks-system", theme: blocksTheme, mode: "system" }),
            h(Case, { id: "nested", theme: blocksTheme, mode: "dark" }, { default: () => [h(Theme, { theme: blocksTheme, mode: "light" }, { default: () => [h(Page, null, { default: () => [h(Subjects, { label: "a light Theme inside a dark one" })] })] })] }),
            h(Case, { id: "surface", theme: blocksTheme, mode: "dark" }, { default: () => [h(Surface, { mode: "light" }, { default: () => [h(Subjects, { label: "a light surface inside a dark Theme" })] })] }),
            h(Case, { id: "blocks-other-mode", theme: blocksTheme, mode: 'high-contrast' as ThemeMode }),
            h(Case, { id: "explicit-root", theme: blocksTheme, mode: "dark" }, { default: () => [h(Explicit, null)] }),
            h(Case, { id: "explicit-surface", theme: blocksTheme, mode: "light" }, { default: () => [h(Surface, { mode: "dark" }, { default: () => [h(Explicit, null)] })] }),
            h(Case, { id: "alternating", theme: blocksTheme, mode: "light" }, { default: () => [h(Surface, { mode: "dark" }, { default: () => [
                            h("div", { "data-case": "alternating-dark" }, [h(Subjects, { label: "a dark surface" })]),
                            h(Surface, { mode: "light" }, { default: () => [
                                    h("div", { "data-case": "alternating-light" }, [h(Subjects, { label: "a light surface inside it" })]),
                                    h(Surface, { mode: "dark" }, { default: () => [h("div", { "data-case": "alternating-dark-again" }, [h(Subjects, { label: "a dark surface inside that" })])] })
                                ] })
                        ] })] })
        ] })));
});
const CasesView = view<Record<string, never>>(() => { return () => (h(CasesDemo, null)); });
const fixtures: readonly Fixture[] = [{ name: 'Cases', view: CasesView }];
export default fixtures;
