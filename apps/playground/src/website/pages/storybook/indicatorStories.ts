// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {CheckIndicator, CheckboxIndicator, HStack, RadioIndicator, Spinner, Text, VStack} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

const cellStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '40px',
    minHeight: '32px',
} as const;
const Row = view<Omit<{
    label: string;
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { label, } = attrs;
    return () => ((h(HStack, { gap: 4, vAlign: "center" }, { default: () => [
            h("span", { style: { minWidth: "260px" } }, [h(Text, { type: "supporting", color: "secondary" }, { default: () => [label] })]),
            slots.default?.()
        ] })));
});
const AllStatesView = view<Record<string, never>>(() => {
    return () => ((h(VStack, { gap: 4 }, { default: () => [
            h(Row, { label: "CheckIndicator \u2014 unchecked, checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "unchecked" })]),
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked" })])
                ] }),
            h(Row, { label: "CheckboxIndicator \u2014 unchecked, checked, indeterminate" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "unchecked" })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked" })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "indeterminate" })])
                ] }),
            h(Row, { label: "RadioIndicator \u2014 unchecked, checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "unchecked" })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked" })])
                ] })
        ] })));
});
const SizesView = view<Record<string, never>>(() => {
    return () => ((h(VStack, { gap: 4 }, { default: () => [
            h(Row, { label: "sm" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked", size: "sm" })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked", size: "sm" })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked", size: "sm" })])
                ] }),
            h(Row, { label: "md (default)" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked", size: "md" })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked", size: "md" })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked", size: "md" })])
                ] })
        ] })));
});
const DisabledView = view<Record<string, never>>(() => {
    return () => ((h(VStack, { gap: 4 }, { default: () => [
            h(Row, { label: "disabled \u2014 unchecked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "unchecked", isDisabled: true })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "unchecked", isDisabled: true })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "unchecked", isDisabled: true })])
                ] }),
            h(Row, { label: "disabled \u2014 checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked", isDisabled: true })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked", isDisabled: true })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked", isDisabled: true })])
                ] })
        ] })));
});
const BusyChildrenView = view<Record<string, never>>(() => {
    const idiom = (isBusy: boolean) => isBusy && h(Spinner, { size: "sm", shade: "inherit" });
    return () => ((h(VStack, { gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Column 1 keeps its mark (children renders nothing). Column 2 shows the spinner instead of the mark."] }),
            h(Row, { label: "CheckIndicator \u2014 checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked" }, { default: () => [idiom(false)] })]),
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked" }, { default: () => [idiom(true)] })])
                ] }),
            h(Row, { label: "CheckboxIndicator \u2014 checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked" }, { default: () => [idiom(false)] })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked" }, { default: () => [idiom(true)] })])
                ] }),
            h(Row, { label: "CheckboxIndicator \u2014 indeterminate" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "indeterminate" }, { default: () => [idiom(false)] })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "indeterminate" }, { default: () => [idiom(true)] })])
                ] }),
            h(Row, { label: "RadioIndicator \u2014 checked" }, { default: () => [
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked" }, { default: () => [idiom(false)] })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked" }, { default: () => [idiom(true)] })])
                ] })
        ] })));
});
const BusyToggleView = view<Record<string, never>>(() => {
    const isBusy = ref(false);
    const setIsBusy = (next: typeof isBusy.value) => { isBusy.value = next; };
    const busy = () => isBusy.value ? h(Spinner, { size: "sm", shade: "inherit" }) : null;
    return () => ((h(VStack, { gap: 4 }, { default: () => [
            h("label", null, [
                h("input", { type: "checkbox", checked: isBusy.value, onChange: (e: Event) => setIsBusy((e.target as HTMLInputElement).checked) }),
                ' ',
                h(Text, { type: "supporting" }, { default: () => ["isBusy"] })
            ]),
            h(HStack, { gap: 4, vAlign: "center" }, { default: () => [
                    h("span", { style: cellStyle }, [h(CheckIndicator, { state: "checked" }, { default: busy })]),
                    h("span", { style: cellStyle }, [h(CheckboxIndicator, { state: "checked" }, { default: busy })]),
                    h("span", { style: cellStyle }, [h(RadioIndicator, { state: "checked" }, { default: busy })])
                ] })
        ] })));
});
const fixtures: readonly Fixture[] = [{ name: 'AllStates', view: AllStatesView, layout: 'padded' },
    { name: 'Sizes', view: SizesView, layout: 'padded' },
    { name: 'Disabled', view: DisabledView, layout: 'padded' },
    { name: 'BusyChildren', view: BusyChildrenView, layout: 'padded' },
    { name: 'BusyToggle', view: BusyToggleView, layout: 'padded' }];
export default fixtures;
