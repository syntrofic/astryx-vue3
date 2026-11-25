// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type VNodeChild} from 'vue';
import {Button, ButtonGroup, DropdownMenu, InputGroup, TextInput, Tooltip} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

/** `count` closed layer pieces of one kind, as inline siblings. */
function pieces(kind: 'popover' | 'template' | 'dialog', count: number) {
    return Array.from({ length: count }, (_, index) => {
        const key = `${kind}-${index}`;
        if (kind === 'template') {
            return h("template", { key: key });
        }
        if (kind === 'dialog') {
            return h("dialog", { key: key });
        }
        return h("div", { key: key, popover: "manual" });
    });
}
const Shape = view<Omit<{
    name: string;
    orientation?: 'horizontal' | 'vertical';
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { name, orientation = 'horizontal', } = attrs;
    return () => ((h("div", { "data-corner-shape": name, style: { padding: "8px" } }, [h(ButtonGroup, { label: name, orientation: orientation }, { default: () => [slots.default?.()] })])));
});
const member = (name: string, trailing: 'round' | 'square', label: string) => (h(Button, { label: label, "data-corner-case": name, "data-trailing": trailing }));
const ShapesView = view<Record<string, never>>(() => {
    return () => ((h("div", null, [
        h(Shape, { name: "two" }, { default: () => [
                member('two', 'square', 'One'),
                member('two', 'round', 'Two')
            ] }),
        h(Shape, { name: "two-vertical", orientation: "vertical" }, { default: () => [
                member('two-vertical', 'square', 'One'),
                member('two-vertical', 'round', 'Two')
            ] }),
        h(Shape, { name: "popover-and-template-after" }, { default: () => [
                member('popover-and-template-after', 'square', 'One'),
                member('popover-and-template-after', 'round', 'Two'),
                pieces('popover', 1),
                pieces('template', 1)
            ] }),
        h(Shape, { name: "dialog-then-raw-child" }, { default: () => [
                member('dialog-then-raw-child', 'square', 'One'),
                pieces('dialog', 1),
                h("button", { type: "button" }, ["Raw"])
            ] }),
        h(Shape, { name: "contents-wrapper-follows" }, { default: () => [
                member('contents-wrapper-follows', 'square', 'One'),
                h("div", { style: { display: 'contents' } }, [h(Button, { label: "Wrapped" })])
            ] }),
        h(Shape, { name: "between-popovers" }, { default: () => [
                pieces('popover', 1),
                member('between-popovers', 'round', 'Only'),
                pieces('popover', 1)
            ] }),
        h(Shape, { name: "four-pieces-each" }, { default: () => [
                member('four-pieces-each', 'square', 'One'),
                pieces('popover', 2),
                pieces('template', 2),
                member('four-pieces-each', 'round', 'Two'),
                pieces('popover', 2),
                pieces('template', 2)
            ] }),
        [5, 6, 7].map(count => (h(Shape, { key: count, name: `${count}-pieces-after` }, { default: () => [
                member(`${count}-pieces-after`, 'square', 'One'),
                member(`${count}-pieces-after`, 'round', 'Two'),
                pieces('popover', count)
            ] }))),
        h(Shape, { name: "tooltip-trailing" }, { default: () => [
                member('tooltip-trailing', 'square', 'Save'),
                h(Button, {
                    label: "More",
                    tooltip: "More options",
                    "data-corner-case": "tooltip-trailing",
                    "data-trailing": "round"
                })
            ] }),
        h(Shape, { name: "dropdown-trailing" }, { default: () => [
                member('dropdown-trailing', 'square', 'Allow once'),
                h(DropdownMenu, { button: {
                        label: 'Allow options',
                        'data-corner-case': 'dropdown-trailing',
                        'data-trailing': 'round',
                    }, items: [{ label: 'Always allow' }] })
            ] }),
        h(Shape, { name: "tooltip-wrapper-follows" }, { default: () => [
                member('tooltip-wrapper-follows', 'square', 'Save'),
                h(Tooltip, { content: "Rich tip" }, { default: () => [h(Button, { label: "More" })] })
            ] }),
        h("div", { "data-corner-shape": "input-group-addon", style: { padding: "8px" } }, [h(InputGroup, { label: "Visibility" }, { default: () => [
                    h(TextInput, {
                        label: "Audience",
                        isLabelHidden: true,
                        value: "Members",
                        onChange: () => { }
                    }),
                    h(Button, { label: "Save", "data-corner-case": "input-group-addon", "data-trailing": "round" })
                ] })]),
        h("div", { "data-corner-shape": "input-group-addon-then-member", style: { padding: "8px" } }, [h(InputGroup, { label: "Visibility" }, { default: () => [
                    h(Button, { label: "Pick", "data-corner-case": "input-group-addon-then-member", "data-trailing": "square" }),
                    h(TextInput, {
                        label: "Audience",
                        isLabelHidden: true,
                        value: "Members",
                        onChange: () => { }
                    })
                ] })])
    ])));
});
const fixtures: readonly Fixture[] = [{ name: 'Shapes', view: ShapesView }];
export default fixtures;
