// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Fragment, h, ref, watchPostEffect, type CSSProperties} from 'vue';
import {Heading, Stack, Text, Theme, type DefinedTheme} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

import { neutralTheme } from './themeStoryPresets';
import { y2kTheme } from './themeStoryPresets';
// When this page was loaded: it changes only on a reload, so a text size
// change that restyles the page while it stays open leaves it alone.
const LOADED_AT = new Date().toLocaleTimeString('en-US', { hour12: false });
// The readout is instrumentation rather than sample text, so it keeps one
// small fixed size at every text size.
const readoutStyle: CSSProperties = {
    font: '12px/16px system-ui, sans-serif',
    color: '#555',
};
const DynamicTypeSamples = view<{
    theme: DefinedTheme;
    headings?: boolean;
}>((attrs) => {
    const { theme, headings = true, } = attrs;
    const samplesRef = ref<HTMLDivElement | null>(null);
    const bodySize = ref<string | null>(null);
    const setBodySize = (next: string | null) => { bodySize.value = next; };
    watchPostEffect(onCleanup => {
        // The body text sample's own size: it follows the reader's text size
        // where the browser exposes it, so it changes in place when they do. The
        // sample is inline, which a ResizeObserver never reports, so its block
        // wrapper is observed: the wrapper's height follows the text's.
        const wrapper = samplesRef.value?.querySelector<HTMLElement>('[data-testid="body-sample"]');
        const body = wrapper?.firstElementChild;
        if (wrapper == null || body == null) {
            return;
        }
        const win = wrapper.ownerDocument.defaultView;
        if (!win) return;
        const read = () => setBodySize(win.getComputedStyle(body).fontSize);
        read();
        const observer = new win.ResizeObserver(read);
        observer.observe(wrapper);
        onCleanup(() => observer.disconnect());
    });
    return () => ((h(Theme, { theme: theme }, { default: () => [h(Stack, {
                ref: (instance: unknown) => { samplesRef.value = (instance as {el?: HTMLDivElement} | null)?.el ?? null; },
                direction: "vertical",
                gap: 3,
                style: { padding: "16px" }
            }, { default: () => [
                    h("div", { style: readoutStyle }, [
                        h("span", { "data-testid": "body-size" }, [
                            "Body text: ",
                            bodySize.value ?? '…'
                        ]),
                        ' · ',
                        h("span", { "data-testid": "page-loaded-at" }, [
                            "page loaded at ",
                            LOADED_AT
                        ])
                    ]),
                    headings && (h(Fragment, null, [
                        h(Heading, { level: 1, type: "display-1" }, { default: () => ["Display 1"] }),
                        h(Heading, { level: 1 }, { default: () => ["Heading 1"] }),
                        h(Heading, { level: 2 }, { default: () => ["Heading 2"] }),
                        h(Heading, { level: 3 }, { default: () => ["Heading 3"] })
                    ])),
                    h("div", { "data-testid": "body-sample" }, [h(Text, { type: "body" }, { default: () => ["Body text"] })]),
                    h(Text, { type: "supporting" }, { default: () => ["Supporting text"] })
                ] })] })));
});
const DynamicTypeView = view<Record<string, never>>(() => { return () => (h(DynamicTypeSamples, { theme: neutralTheme })); });
const FixedSupportingSizeView = view<Record<string, never>>(() => { return () => (h(DynamicTypeSamples, { theme: y2kTheme, headings: false })); });
const fixtures: readonly Fixture[] = [{ name: 'DynamicType', view: DynamicTypeView },
    { name: 'FixedSupportingSize', view: FixedSupportingSizeView }];
export default fixtures;
