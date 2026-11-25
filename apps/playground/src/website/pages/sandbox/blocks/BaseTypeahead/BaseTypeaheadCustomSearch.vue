<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {BaseTypeahead, HStack, Icon, Text, VStack, createStaticSource, type SearchableItem} from '@syntrofic/core';

import { SearchIcon } from './blockIcons';
const frameworks: SearchableItem[] = [
    { id: 'react', label: 'React' },
    { id: 'vue', label: 'Vue' },
    { id: 'angular', label: 'Angular' },
    { id: 'svelte', label: 'Svelte' },
    { id: 'solid', label: 'SolidJS' },
    { id: 'remix', label: 'Remix' },
    { id: 'next', label: 'Next.js' },
    { id: 'nuxt', label: 'Nuxt' },
];
const source = createStaticSource(frameworks);
const styles = {
    root: {
        width: '100%',
        maxWidth: "360px",
    },
    field: {
        backgroundColor: "var(--color-background-surface)",
        borderColor: "var(--color-border)",
        borderRadius: "var(--radius-element)",
        borderStyle: 'solid',
        borderWidth: "var(--border-width)",
        paddingBlock: "var(--spacing-1-5)",
        paddingInline: "var(--spacing-2)",
        outlineOffset: "var(--focus-outline-offset)",
        outlineStyle: 'solid',
    },
} as const;
export default defineComponent({
  name: "BaseTypeaheadCustomSearch",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    const wrapperRef = ref<HTMLElement | null>(null);
    return () => (h(VStack, { gap: 3, style: styles.root }, { default: () => [
            h(HStack, {
                ref: (instance: unknown) => { wrapperRef.value = (instance as {
                    el?: HTMLElement;
                } | null)?.el ?? null; },
                gap: 2,
                vAlign: "center",
                class: "block-typeahead-field",
                style: styles.field
            }, { default: () => [
                    h(Icon, { icon: SearchIcon, size: "sm", color: "secondary" }),
                    h(BaseTypeahead, {
                        "aria-label": "Search frameworks",
                        searchSource: source,
                        value: value.value,
                        onChange: setValue,
                        menuAnchor: wrapperRef.value,
                        placeholder: "Search frameworks\u2026",
                        hasEntriesOnFocus: true,
                        debounceMs: 0
                    })
                ] }),
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [value.value != null ? `Selected: ${value.value.label}` : 'No selection'] })
        ] }));
  },
});
</script>
<style>
.block-typeahead-field {
  outline-color: transparent;
  outline-width: 0;
}

.block-typeahead-field:has(input:focus-visible) {
  outline-color: var(--focus-outline-color);
  outline-width: var(--focus-outline-width);
}
</style>
