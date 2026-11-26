// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, watchPostEffect, type CSSProperties, type VNodeChild} from 'vue';
import {Button, MediaTheme, Stack, Text, Theme, Toast, defineTheme, useTheme} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

// A theme whose "inverted" background is barely inverted — the case a
// hardcoded mode gets wrong, in both color modes.
const flatSurfaceTheme = defineTheme({
    name: 'flat-surface',
    tokens: {
        '--color-background-inverted': ['#E4E6EB', '#1C1F24'],
    },
});
const noop = () => { };
const SurfacePanel = view<Omit<{
    label: string;
    children: VNodeChild;
}, 'children'>>((attrs, slots) => {
    const { label, } = attrs;
    return () => ((h(Stack, { gap: 2 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [label] }),
            slots.default?.()
        ] })));
});
const surfaceStyle: CSSProperties = {
    backgroundColor: 'var(--color-background-inverted)',
    borderRadius: 'var(--radius-container)',
    padding: '16px',
    width: '400px',
    maxWidth: '100%',
    boxShadow: 'var(--shadow-med)',
};
const SurfaceBody = view<Record<string, never>>(() => {
    return () => ((h(Stack, { direction: "horizontal", gap: 3, align: "center" }, { default: () => [
            h(Text, null, { default: () => ["Your changes were saved"] }),
            h(Button, { label: "Undo", variant: "ghost", size: "sm" })
        ] })));
});
const HardcodedToast = view<Record<string, never>>(() => {
    const theme = useTheme();
    return () => ((h("div", { style: surfaceStyle }, [h(MediaTheme, { mode: theme.mode === 'light' ? 'dark' : 'light' }, { default: () => [h(SurfaceBody, null)] })])));
});
const AutoToast = view<Record<string, never>>(() => {
    return () => ((h("div", { style: surfaceStyle }, [h(MediaTheme, { mode: "auto" }, { default: () => [h(SurfaceBody, null)] })])));
});
const FlatSurfaceThemeView = view<Record<string, never>>(() => {
    const theme = useTheme();
    return () => ((h(Theme, { theme: flatSurfaceTheme, mode: theme.mode }, { default: () => [h(Stack, { gap: 5 }, { default: () => [
                    h(Text, null, { default: () => [
                            "This theme sets ",
                            h("code", null, ["--color-background-inverted"]),
                            "to a pale grey in light mode and a near-black in dark mode \u2014 so the hardcoded rule is wrong in",
                            h("em", null, ["both"]),
                            ". Toggle the color mode."
                        ] }),
                    h(SurfacePanel, { label: "Hardcoded \u2014 inverts because the page is light" }, { default: () => [h(HardcodedToast, null)] }),
                    h(SurfacePanel, { label: "Auto \u2014 the surface reads fine already, so no media context" }, { default: () => [h(AutoToast, null)] })
                ] })] })));
});
const StockThemeView = view<Record<string, never>>(() => {
    return () => ((h(Stack, { gap: 5 }, { default: () => [
            h(Text, null, { default: () => ["When the inverted surface really is inverted, auto agrees with the hardcoded rule \u2014 this is the no-change case."] }),
            h(SurfacePanel, { label: "Hardcoded" }, { default: () => [h(HardcodedToast, null)] }),
            h(SurfacePanel, { label: "Auto" }, { default: () => [h(AutoToast, null)] })
        ] })));
});
const ToastVariantsView = view<Record<string, never>>(() => {
    return () => ((h(Stack, { gap: 5 }, { default: () => [
            h(SurfacePanel, { label: "Default" }, { default: () => [h(Toast, {
                        type: "info",
                        body: "Your changes were saved",
                        endContent: h(Button, { label: "Undo", variant: "ghost", size: "sm" }),
                        isAutoHide: false,
                        autoHideDuration: 0,
                        onDismiss: noop
                    })] }),
            h(SurfacePanel, { label: "Error \u2014 a saturated surface, dark in both modes" }, { default: () => [h(Toast, {
                        type: "error",
                        body: "Could not reach the server",
                        isAutoHide: false,
                        autoHideDuration: 0,
                        onDismiss: noop
                    })] })
        ] })));
});
// =============================================================================
// The limit: a surface auto cannot read
// =============================================================================
const PHOTO = 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=600&h=200&fit=crop';
const UnmeasurableSurfaceView = view<Record<string, never>>(() => {
    return () => ((h(Stack, { gap: 4, style: { maxWidth: "440px" } }, { default: () => [
            h(Text, null, { default: () => [
                    "A ",
                    h("code", null, ["background-image"]),
                    "has no color a stylesheet can report, and reading its pixels needs canvas sampling and CORS access \u2014 so auto declines to guess and uses",
                    h("code", null, ["fallback"]),
                    ". For real image surfaces, sample with",
                    h("code", null, ["useImageMode"]),
                    "and pass the result as an explicit mode."
                ] }),
            (['dark', 'light'] as const).map(fallback => (h("div", { key: fallback, style: {
                    backgroundImage: `url(${PHOTO})`,
                    backgroundSize: 'cover',
                    borderRadius: 'var(--radius-container)',
                    padding: "16px",
                } }, [h(MediaTheme, { mode: "auto", fallback: fallback }, { default: () => [h(Text, null, { default: () => [
                                "fallback=\"",
                                fallback,
                                "\""
                            ] })] })])))
        ] })));
});
const PlaygroundView = view<Record<string, never>>(() => {
    const surface = ref('#E4E6EB');
    const setSurface = (next: typeof surface.value) => { surface.value = next; };
    const mode = ref<'auto' | 'dark' | 'light' | 'off'>('auto');
    const setMode = (next: 'auto' | 'dark' | 'light' | 'off') => { mode.value = next; };
    const surfaceEl = ref<HTMLDivElement | null>(null);
    const applied = ref('—');
    const setApplied = (next: typeof applied.value) => { applied.value = next; };
    // Read back what MediaTheme resolved to, so the probe reports the real
    // DOM rather than re-deriving the decision alongside it.
    watchPostEffect(onCleanup => {
        const wrapper = surfaceEl.value?.querySelector(':scope > div');
        const read = () => setApplied(wrapper?.getAttribute('data-astryx-media') ?? 'off');
        read();
        const Observer = wrapper?.ownerDocument.defaultView?.MutationObserver;
        if (!wrapper || !Observer) return;
        const observer = new Observer(read);
        observer.observe(wrapper, {attributes: true, attributeFilter: ['data-astryx-media']});
        onCleanup(() => observer.disconnect());
    });
    return () => ((h(Stack, { gap: 4 }, { default: () => [
            h(Stack, {
                direction: "horizontal",
                gap: 4,
                align: "center",
                wrap: "wrap"
            }, { default: () => [
                    h("label", { style: { fontSize: "13px" } }, [
                        "Surface",
                        ' ',
                        h("input", { type: "color", value: surface.value, onInput: (e: Event) => setSurface((e.target as HTMLInputElement).value) })
                    ]),
                    h("label", { style: { fontSize: "13px" } }, [
                        "mode",
                        ' ',
                        h("select", { value: mode.value, onChange: (e: Event) => setMode((e.target as HTMLSelectElement).value as 'auto' | 'dark' | 'light' | 'off') }, [
                            h("option", { value: "auto" }, ["auto"]),
                            h("option", { value: "dark" }, ["dark"]),
                            h("option", { value: "light" }, ["light"]),
                            h("option", { value: "off" }, ["off"])
                        ])
                    ]),
                    h("span", { style: {
                            fontFamily: 'var(--font-family-mono, monospace)',
                            fontSize: "12px",
                        } }, [
                        "resolved: ",
                        h("strong", null, [applied.value])
                    ])
                ] }),
            h("div", { ref: surfaceEl, style: {
                    backgroundColor: surface.value,
                    borderRadius: 'var(--radius-container)',
                    padding: "16px",
                    width: "400px",
                    maxWidth: '100%',
                } }, [h(MediaTheme, { mode: mode.value }, { default: () => [h(SurfaceBody, null)] })])
        ] })));
});
const fixtures: readonly Fixture[] = [{ name: 'FlatSurfaceTheme', view: FlatSurfaceThemeView },
    { name: 'StockTheme', view: StockThemeView },
    { name: 'ToastVariants', view: ToastVariantsView },
    { name: 'UnmeasurableSurface', view: UnmeasurableSurfaceView },
    { name: 'Playground', view: PlaygroundView }];
export default fixtures;
