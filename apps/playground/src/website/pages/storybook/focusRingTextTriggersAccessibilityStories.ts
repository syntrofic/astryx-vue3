// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {ChatMessageBubble, ChatMessageList, HoverCard, Tooltip} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

const TabStopsView = view<Record<string, never>>(() => {
    return () => ((h("div", { style: { display: 'grid', gap: "24px", maxWidth: "480px" } }, [
        h("div", { "data-testid": "log-scroller", style: { height: "160px", overflow: 'auto', display: 'flex' } }, [h(ChatMessageList, null, { default: () => [h(ChatMessageBubble, null, { default: () => ["The issue is resolved."] })] })]),
        h("p", null, [
            "Saved by ",
            h(Tooltip, { content: "Signed in as Rowan" }, { default: () => ["Rowan"] }),
            "and",
            ' ',
            h(HoverCard, { content: h("p", null, ["Reviewer since 2024"]) }, { default: () => ["Kai"] }),
            "."
        ])
    ])));
});
const fixtures: readonly Fixture[] = [{ name: 'TabStops', view: TabStopsView, layout: 'padded' }];
export default fixtures;
