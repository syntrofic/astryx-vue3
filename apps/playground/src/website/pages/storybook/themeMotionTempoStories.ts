// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {Collapsible, ScrollableArea, SegmentedControl, SegmentedControlItem, Slider, Switch, Theme, defineTheme, useAnimatedLayout} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

const TEMPOS = [0.75, 1, 1.5] as const;
const THEMES = TEMPOS.map(tempo => defineTheme({
    name: `motion-tempo-${String(tempo).replace('.', '-')}`,
    motion: { tempo },
}));
const NAMES: Record<(typeof TEMPOS)[number], string> = {
    0.75: 'Tempo 0.75, the quickest',
    1: "Tempo 1, Astryx's own",
    1.5: 'Tempo 1.5, the slowest',
};
const card = {
    display: 'grid',
    gap: '16px',
    padding: '12px',
    borderRadius: '12px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-background-surface)',
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
} as const;
const title = {
    margin: '0 0 6px',
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--color-text-secondary)',
    fontFamily: 'var(--font-family-body)',
} as const;
const Details = view<{
    label: string;
}>((attrs) => {
    const { label } = attrs;
    const containerRef = ref<HTMLDivElement | null>(null);
    const animatedLayout = useAnimatedLayout({ containerRef });
    return () => ((h(ScrollableArea, { ref: (instance: unknown) => { containerRef.value = (instance as {el?: HTMLDivElement} | null)?.el ?? null; }, height: 180, label: label }, { default: () => [
            h(Collapsible, { trigger: "Shipping details", defaultIsOpen: false, animatedLayout: animatedLayout }, { default: () => [
                    h("p", { style: { margin: '4px 0' } }, ["Ships in 2 business days."]),
                    h("p", { style: { margin: '4px 0' } }, ["Free returns for 30 days."])
                ] }),
            h("p", { "data-after-collapsible": true, style: { margin: '8px 0 0' } }, ["The content after it glides on the theme's tempo."])
        ] })));
});
const Row = view<{
    index: number;
}>((attrs) => {
    const { index } = attrs;
    const tempo = TEMPOS[index];
    const isOn = ref(false);
    const setIsOn = (next: typeof isOn.value) => { isOn.value = next; };
    const volume = ref(40);
    const setVolume = (next: typeof volume.value) => { volume.value = next; };
    const view = ref('day');
    const setView = (next: typeof view.value) => { view.value = next; };
    return () => ((h("section", { "data-tempo": tempo, style: { margin: '0 0 20px', maxWidth: "420px" } }, [
        h("div", { style: title }, [NAMES[tempo]]),
        h(Theme, { theme: THEMES[index], mode: "light" }, { default: () => [h("div", { style: card }, [
                    h(Switch, { label: "Wi-Fi", value: isOn.value, onChange: setIsOn }),
                    h(Slider, { label: "Volume", value: volume.value, onChange: setVolume }),
                    h(SegmentedControl, { value: view.value, onChange: setView, label: "Range" }, { default: () => [
                            h(SegmentedControlItem, { value: "day", label: "Day" }),
                            h(SegmentedControlItem, { value: "week", label: "Week" }),
                            h(SegmentedControlItem, { value: "month", label: "Month" })
                        ] }),
                    h(Details, { label: `Details at tempo ${tempo}` })
                ])] })
    ])));
});
const ThreeTemposView = view<Record<string, never>>(() => {
    return () => ((h("div", null, [TEMPOS.map((tempo, index) => (h(Row, { key: tempo, index: index })))])));
});
/** A theme that sets only a duration scale, as an existing theme does. */
const durationScaleTheme = defineTheme({
    name: 'motion-duration-scale',
    motion: { fast: 130, medium: 310, ratio: 0.75 },
});
const NestedDurationScaleView = view<Record<string, never>>(() => {
    return () => ((h("div", { style: { maxWidth: "420px" } }, [
        h("section", { "data-row": "plain", style: { margin: '0 0 20px' } }, [
            h("div", { style: title }, ["No theme tempo"]),
            h("div", { style: card }, [h(Details, { label: "Details with no theme tempo" })])
        ]),
        h(Theme, { theme: THEMES[TEMPOS.indexOf(1.5)], mode: "light" }, { default: () => [
                h("section", { "data-row": "outer", style: { margin: '0 0 20px' } }, [
                    h("div", { style: title }, ["Tempo 1.5"]),
                    h("div", { style: card }, [h(Details, { label: "Details at tempo 1.5" })])
                ]),
                h(Theme, { theme: durationScaleTheme, mode: "light" }, { default: () => [h("section", { "data-row": "nested", style: { margin: '0 0 20px' } }, [
                            h("div", { style: title }, ["A duration scale inside tempo 1.5"]),
                            h("div", { style: card }, [h(Details, { label: "Details in a duration scale" })])
                        ])] })
            ] })
    ])));
});
const fixtures: readonly Fixture[] = [{ name: 'ThreeTempos', view: ThreeTemposView, title: 'Three tempos', layout: 'padded' },
    { name: 'NestedDurationScale', view: NestedDurationScaleView, title: 'A duration scale nested in a tempo', layout: 'padded' }];
export default fixtures;
