// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {CheckboxInput, RadioList, RadioListItem, Stack, Switch, Text} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

type Size = 'sm' | 'md';
const ControlRow = view<{
    size: Size;
}>((attrs) => {
    const { size } = attrs;
    const checked = ref(true);
    const setChecked = (next: typeof checked.value) => { checked.value = next; };
    const radio = ref('a');
    const setRadio = (next: typeof radio.value) => { radio.value = next; };
    const on = ref(true);
    const setOn = (next: typeof on.value) => { on.value = next; };
    return () => ((h(Stack, { direction: "horizontal", gap: 8, align: "center" }, { default: () => [
            h(CheckboxInput, {
                label: "Checkbox",
                size: size,
                value: checked.value,
                onChange: setChecked
            }),
            h(RadioList, {
                label: "Radio",
                isLabelHidden: true,
                size: size,
                value: radio.value,
                onChange: setRadio
            }, { default: () => [h(RadioListItem, { label: "Radio", value: "a" })] }),
            h(Switch, {
                label: "Switch",
                size: size,
                value: on.value,
                onChange: setOn
            })
        ] })));
});
const AllSizesView = view<Record<string, never>>(() => {
    return () => ((h(Stack, { direction: "vertical", gap: 8 }, { default: () => [(['sm', 'md'] as const).map(size => (h(Stack, { key: size, direction: "vertical", gap: 3 }, { default: () => [
                    h(Text, { type: "label", weight: "bold" }, { default: () => [
                            "size=\"",
                            size,
                            "\""
                        ] }),
                    h(ControlRow, { size: size })
                ] })))] })));
});
const SmallView = view<Record<string, never>>(() => { return () => (h(ControlRow, { size: "sm" })); });
const MediumView = view<Record<string, never>>(() => { return () => (h(ControlRow, { size: "md" })); });
const fixtures: readonly Fixture[] = [{ name: 'AllSizes', view: AllSizesView, layout: 'padded' },
    { name: 'Small', view: SmallView, layout: 'padded' },
    { name: 'Medium', view: MediumView, layout: 'padded' }];
export default fixtures;
