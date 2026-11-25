// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {Badge, Button, Card, CheckboxInput, CodeBlock, Heading, Icon, Popover, RadioList, RadioListItem, Stack, Switch, Text, Theme, useTheme} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';
import {probeTheme} from './probeStoryTheme';

const iconNames = [
    'close',
    'check',
    'success',
    'warning',
    'info',
    'calendar',
    'search',
    'copy',
] as const;
const code = `type ThemeAxis =
  | 'components'
  | 'tokens'
  | 'icons'
  | 'indicators'
  | 'fonts'
  | 'syntax';

export const covered = true;`;
const AxisCard = view<Omit<{
    title: string;
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { title, } = attrs;
    return () => ((h(Card, null, { default: () => [h("div", { style: styles.axisCard }, [
                h(Heading, { level: 3, accessibilityLevel: 2 }, { default: () => [title] }),
                slots.default?.()
            ])] })));
});
const TokenSwatches = view<Record<string, never>>(() => {
    const { token } = useTheme();
    const tokens = [
        ['accent', '--color-accent', styles.accent],
        ['body', '--color-background-body', styles.body],
        ['text', '--color-text-primary', styles.text],
        ['border', '--color-border', styles.border],
    ] as const;
    return () => ((h("div", { style: styles.swatchGrid }, [tokens.map(([label, name, swatch]) => (h("div", { key: name, style: styles.swatchItem }, [
            h("div", { style: [styles.swatch, swatch] }),
            h(Text, { type: "label" }, { default: () => [label] }),
            h(Text, { type: "supporting" }, { default: () => [token(name)] })
        ])))])));
});
const RegistrySpecimen = view<Record<string, never>>(() => {
    const checked = ref<boolean | 'indeterminate'>(true);
    const setChecked = (next: boolean | 'indeterminate') => { checked.value = next; };
    const radio = ref('one');
    const setRadio = (next: typeof radio.value) => { radio.value = next; };
    const enabled = ref(true);
    const setEnabled = (next: typeof enabled.value) => { enabled.value = next; };
    return () => ((h(Stack, { direction: "vertical", gap: 5 }, { default: () => [
            h("div", { style: styles.iconRow }, [iconNames.map(name => (h("div", { key: name, style: styles.iconCell }, [
                    h(Icon, { icon: name, size: "lg", label: name }),
                    h(Text, { type: "supporting" }, { default: () => [name] })
                ])))]),
            h("div", { style: styles.controlGrid }, [
                h(CheckboxInput, { label: "Checkbox indicator", value: checked.value, onChange: setChecked }),
                h(Switch, { label: "Switch control", value: enabled.value, onChange: setEnabled }),
                h(RadioList, { label: "Radio indicator", value: radio.value, onChange: setRadio }, { default: () => [
                        h(RadioListItem, { label: "First", value: "one" }),
                        h(RadioListItem, { label: "Second", value: "two" })
                    ] })
            ])
        ] })));
});
const ComponentSpecimen = view<Record<string, never>>(() => {
    return () => ((h(Stack, { direction: "vertical", gap: 5 }, { default: () => [
            h("div", { style: styles.row }, [
                h(Button, { label: "Primary", variant: "primary" }),
                h(Button, { label: "Secondary", variant: "secondary" }),
                h(Button, { label: "Ghost", variant: "ghost" }),
                h(Button, { label: "Destructive", variant: "destructive" })
            ]),
            h("div", { style: styles.row }, [
                h(Badge, { label: "Neutral", variant: "neutral" }),
                h(Badge, { label: "Info", variant: "info" }),
                h(Badge, { label: "Success", variant: "success" }),
                h(Badge, { label: "Warning", variant: "warning" }),
                h(Badge, { label: "Error", variant: "error" })
            ]),
            h(Popover, {
                isOpen: true,
                hasAutoFocus: false,
                hasCloseButton: false,
                hasLightDismiss: false,
                label: "Popover radius probe",
                width: 240
            }, {
                content: () => h(Text, { type: "body" }, { default: () => ["Painted Popover surface"] }),
                default: () => [h(Button, { label: "Popover radius probe" })]
            })
        ] })));
});
const AllAxesSheet = view<Record<string, never>>(() => {
    const theme = useTheme();
    return () => ((h("main", { style: styles.page }, [
        h("div", { style: styles.header }, [
            h("div", null, [
                h(Heading, { level: 1 }, { default: () => ["Probe theme \u2014 all axes"] }),
                h(Text, { type: "body" }, { default: () => [
                        "Select ",
                        h("strong", null, ["Probe (test fixture)"]),
                        "in the Theme toolbar. Every axis should become unmistakably synthetic."
                    ] })
            ]),
            h(Badge, { label: `${theme.name} · ${theme.mode}`, variant: theme.name === 'probe' ? 'success' : 'neutral' })
        ]),
        h("div", { style: styles.grid }, [
            h(AxisCard, { title: "1 \u00B7 Component targets" }, { default: () => [h(ComponentSpecimen, null)] }),
            h(AxisCard, { title: "2 \u00B7 Tokens" }, { default: () => [h(TokenSwatches, null)] }),
            h(AxisCard, { title: "3 + 4 \u00B7 Icon and indicator registries" }, { default: () => [h(RegistrySpecimen, null)] }),
            h(AxisCard, { title: "5 \u00B7 Typography" }, { default: () => [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                            h(Heading, { level: 2, accessibilityLevel: 3 }, { default: () => ["AstryxProbeFace heading"] }),
                            h(Text, { type: "body" }, { default: () => ["Body text inherits the probe font token."] }),
                            h(Text, { type: "code" }, { default: () => ["const fontAxis = 'covered';"] })
                        ] })] }),
            h("div", { style: styles.wide }, [h(AxisCard, { title: "6 \u00B7 Syntax" }, { default: () => [h(CodeBlock, {
                            code: code,
                            language: "typescript",
                            title: "theme-axes.ts",
                            hasLineNumbers: true
                        })] })])
        ])
    ])));
});
const AllAxesView = view<Record<string, never>>(() => { return () => (h(AllAxesSheet, null)); });
const ComponentTargetsView = view<Record<string, never>>(() => {
    return () => ((h("main", { style: styles.compactPage }, [h(ComponentSpecimen, null)])));
});
const RegistriesView = view<Record<string, never>>(() => {
    return () => ((h("main", { style: styles.compactPage }, [h(RegistrySpecimen, null)])));
});
const styles = {
    page: {
        backgroundColor: 'var(--color-background-body)',
        minHeight: '100vh',
        padding: "32px",
    },
    compactPage: {
        backgroundColor: 'var(--color-background-surface)',
        minHeight: '100vh',
        padding: "32px",
    },
    header: {
        alignItems: 'flex-start',
        display: 'flex',
        gap: "24px",
        justifyContent: 'space-between',
        marginBottom: '24px',
    },
    grid: {
        display: 'grid',
        gap: "16px",
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    wide: {
        gridColumn: '1 / -1',
    },
    axisCard: {
        display: 'flex',
        flexDirection: 'column',
        gap: "16px",
        padding: "20px",
    },
    row: {
        alignItems: 'center',
        display: 'flex',
        flexWrap: 'wrap',
        gap: "12px",
    },
    iconRow: {
        display: 'grid',
        gap: "12px",
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    },
    iconCell: {
        alignItems: 'center',
        display: 'flex',
        flexDirection: 'column',
        gap: "4px",
    },
    controlGrid: {
        display: 'grid',
        gap: "16px",
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    },
    swatchGrid: {
        display: 'grid',
        gap: "12px",
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    },
    swatchItem: {
        display: 'flex',
        flexDirection: 'column',
        gap: "4px",
        minWidth: "0px",
    },
    swatch: {
        borderColor: 'var(--color-border)',
        borderRadius: 'var(--radius-element)',
        borderStyle: 'solid',
        borderWidth: "2px",
        height: "48px",
    },
    accent: {
        backgroundColor: 'var(--color-accent)',
    },
    body: {
        backgroundColor: 'var(--color-background-body)',
    },
    text: {
        backgroundColor: 'var(--color-text-primary)',
    },
    border: {
        backgroundColor: 'var(--color-border)',
    },
} as const;
function withProbe(component: NonNullable<Fixture['view']>) {
    return view(() => () => h(Theme, {theme: probeTheme}, () => h(component)));
}

const fixtures: readonly Fixture[] = [{ name: 'AllAxes', view: withProbe(AllAxesView), title: 'All Axes', layout: 'fullscreen' },
    { name: 'ComponentTargets', view: withProbe(ComponentTargetsView), title: 'Component Targets', layout: 'fullscreen' },
    { name: 'Registries', view: withProbe(RegistriesView), layout: 'fullscreen' }];
export default fixtures;
