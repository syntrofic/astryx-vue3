// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {Button, Card, Section, Text, VStack, VisuallyHidden} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

const DefaultView = view<{
    children?: string;
    as?: string;
}>((attrs) => {
    const args = attrs;
    return () => ((h(Section, { variant: "muted" }, { default: () => [h(Card, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                            h(Text, { type: "body" }, { default: () => ["There is visually-hidden text below this line. Inspect the DOM or use a screen reader to perceive it."] }),
                            h(VisuallyHidden, { as: args.as }, { default: () => [args.children] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["(nothing visible renders between the two paragraphs)"] })
                        ] })] })] })));
});
const SupplementaryContextView = view<Record<string, never>>(() => {
    return () => ((h(Section, { variant: "muted" }, { default: () => [h(Card, null, { default: () => [h(VStack, { gap: 2, align: "start" }, { default: () => [
                            h(Text, { type: "body" }, { default: () => [
                                    "Read more",
                                    ' ',
                                    h("a", { href: "https://example.com" }, [
                                        "here",
                                        h(VisuallyHidden, null, { default: () => ["about accessibility primitives"] })
                                    ])
                                ] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["The link is announced as \u201Chere about accessibility primitives\u201D, so it is not an ambiguous \u201Chere\u201D out of context."] })
                        ] })] })] })));
});
const LiveRegionView = view<Record<string, never>>(() => { return () => (h(LiveRegionDemo, null)); });
const LiveRegionDemo = view<Record<string, never>>(() => {
    const count = ref(0);
    const setCount = (next: typeof count.value) => { count.value = next; };
    return () => ((h(Section, { variant: "muted" }, { default: () => [h(Card, null, { default: () => [h(VStack, { gap: 3, align: "start" }, { default: () => [
                            h(Text, { type: "body" }, { default: () => ["Activating the button updates a polite live region that a screen reader announces."] }),
                            h(Button, { label: "Add item", onClick: () => setCount(count.value + 1) }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => [
                                    "Items added: ",
                                    count.value
                                ] }),
                            h(VisuallyHidden, { as: "div", role: "status", "aria-live": "polite" }, { default: () => [count.value > 0 ? `${count.value} item${count.value === 1 ? '' : 's'} added` : ''] })
                        ] })] })] })));
});
const fixtures: readonly Fixture[] = [{ name: 'Default', view: DefaultView, fullscreenArgs: ['children'], props: {
            children: 'This text is only announced to screen readers',
        } },
    { name: 'SupplementaryContext', view: SupplementaryContextView },
    { name: 'LiveRegion', view: LiveRegionView }];
export default fixtures;
