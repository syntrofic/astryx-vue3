// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {Card, DateInput, HStack, Heading, Icon, Selector, Text, TextInput, Theme, TimeInput, VStack, defineTheme, type DateInputProps, type ISOTimeString} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

import { neutralTheme } from './themeStoryPresets';
import { BellIcon } from './themeAndNavStoryIcons';
// =============================================================================
// Themes
// =============================================================================
const SIZES = ['xsm', 'sm', 'md', 'lg'] as const;
const FRUITS: string[] = ['Apple', 'Banana', 'Orange'];
/**
 * Icon's own scale is 12/16/20/24px. A theme re-points the whole scale by
 * setting `width` and `height` on each `size:*` key of the `icon` target. A
 * registry icon (`icon="search"`) sizes its 1em artwork from that dimension
 * itself, so no `fontSize` is needed.
 */
function iconScale(xsm: string, sm: string, md: string, lg: string): Record<string, Record<string, string>> {
    return Object.fromEntries(([xsm, sm, md, lg] as const).map((value, i) => [
        `size:${SIZES[i]}`,
        { width: value, height: value },
    ]));
}
const compactIcons = defineTheme({
    name: 'compact-icons',
    extends: neutralTheme,
    components: {
        icon: iconScale('0.625rem', '0.75rem', '0.875rem', '1rem'),
    },
});
const spaciousIcons = defineTheme({
    name: 'spacious-icons',
    extends: neutralTheme,
    components: {
        icon: iconScale('1rem', '1.375rem', '1.75rem', '2.25rem'),
    },
});
const VARIANTS = [
    { label: 'Default', theme: neutralTheme, scale: '12 / 16 / 20 / 24' },
    { label: 'Compact', theme: compactIcons, scale: '10 / 12 / 14 / 16' },
    { label: 'Spacious', theme: spaciousIcons, scale: '16 / 22 / 28 / 36' },
] as const;
const Panel = view<Omit<{
    label: string;
    scale: string;
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { label, scale, } = attrs;
    return () => ((h(Card, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(VStack, { gap: 1 }, { default: () => [
                            h(Heading, { level: 5 }, { default: () => [label] }),
                            h(Text, { size: "sm", color: "secondary" }, { default: () => [
                                    scale,
                                    "px"
                                ] })
                        ] }),
                    slots.default?.()
                ] })] })));
});
const SizeRow = view<Record<string, never>>(() => {
    return () => ((h(VStack, { gap: 3 }, { default: () => [
            h(HStack, { gap: 4, vAlign: "center" }, { default: () => [SIZES.map(size => (h(VStack, { key: size, gap: 1, hAlign: "center" }, { default: () => [
                            h(Icon, { icon: "search", size: size, color: "primary" }),
                            h(Text, { size: "xsm", color: "secondary" }, { default: () => [size] })
                        ] })))] }),
            h(HStack, { gap: 4, vAlign: "center" }, { default: () => [SIZES.map(size => (h(VStack, { key: size, gap: 1, hAlign: "center" }, { default: () => [
                            h(Icon, { icon: BellIcon, size: size, color: "primary" }),
                            h(Text, { size: "xsm", color: "secondary" }, { default: () => [size] })
                        ] })))] })
        ] })));
});
const InputsWithBuiltInIcons = view<Record<string, never>>(() => {
    const text = ref('');
    const setText = (next: typeof text.value) => { text.value = next; };
    const fruit = ref('');
    const setFruit = (next: typeof fruit.value) => { fruit.value = next; };
    const date = ref<DateInputProps['value']>(undefined);
    const setDate = (next: DateInputProps['value']) => { date.value = next; };
    const time = ref<ISOTimeString | undefined>(undefined);
    const setTime = (next: ISOTimeString | undefined) => { time.value = next; };
    return () => ((h(VStack, { gap: 3 }, { default: () => [
            h(TextInput, {
                label: "Search",
                placeholder: "Search\u2026",
                startIcon: "search",
                value: text.value,
                onChange: setText
            }),
            h(Selector, {
                label: "Fruit",
                placeholder: "Select a fruit\u2026",
                options: FRUITS,
                value: fruit.value,
                onChange: setFruit
            }),
            h(DateInput, {
                label: "Date",
                placeholder: "Select a date",
                value: date.value,
                onChange: setDate
            }),
            h(TimeInput, {
                label: "Time",
                placeholder: "Select a time",
                value: time.value,
                onChange: setTime
            })
        ] })));
});
const Columns = view<{
    render: () => VNodeChild;
}>((attrs) => {
    const { render } = attrs;
    return () => ((h("div", { style: {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: "16px",
            alignItems: 'start',
        } }, [VARIANTS.map(({ label, theme, scale }) => (h(Theme, { key: label, theme: theme, mode: "light" }, { default: () => [h(Panel, { label: label, scale: scale }, { default: () => [render()] })] })))])));
});
const SizeScaleView = view<Record<string, never>>(() => { return () => (h(Columns, { render: () => h(SizeRow, null) })); });
const BuiltInComponentIconsView = view<Record<string, never>>(() => { return () => (h(Columns, { render: () => h(InputsWithBuiltInIcons, null) })); });
const fixtures: readonly Fixture[] = [{ name: 'SizeScale', view: SizeScaleView },
    { name: 'BuiltInComponentIcons', view: BuiltInComponentIconsView }];
export default fixtures;
