<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {BaseTypeahead, Text, VStack, createStaticSource, type SearchableItem} from '@syntrofic/core';

const frameworks: SearchableItem[] = [
    { id: 'react', label: 'React', auxiliaryData: { category: 'UI library' } },
    { id: 'remix', label: 'Remix', auxiliaryData: { category: 'Web framework' } },
    { id: 'next', label: 'Next.js', auxiliaryData: { category: 'Web framework' } },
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
    result: {
        minWidth: "0px",
    },
} as const;
export default defineComponent({
  name: "BaseTypeaheadShowcase",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    const wrapperRef = ref<HTMLElement | null>(null);
    return () => (h(VStack, { gap: 3, style: styles.root }, { default: () => [h("div", { ref: wrapperRef, class: "block-typeahead-field", style: styles.field }, [h(BaseTypeahead, {
                    "aria-label": "Search frameworks",
                    searchSource: source,
                    value: value.value,
                    onChange: setValue,
                    menuAnchor: wrapperRef.value,
                    placeholder: "Search frameworks\u2026",
                    hasEntriesOnFocus: true,
                    debounceMs: 0,
                    renderItem: (item: SearchableItem) => (h(VStack, { gap: 0, style: styles.result }, { default: () => [
                            h(Text, { type: "label" }, { default: () => [item.label] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => [(item.auxiliaryData as {
                                        category?: string;
                                    } | undefined)
                                        ?.category] })
                        ] }))
                })])] }));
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
