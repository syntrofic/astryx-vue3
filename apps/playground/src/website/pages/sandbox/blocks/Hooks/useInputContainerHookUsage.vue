<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Icon, InputClearButton, useInputContainer} from '@syntrofic/core';

import { SearchIcon } from './blockIcons';
const styles = {
    field: {
        display: 'flex',
        alignItems: 'center',
        gap: "var(--spacing-2)",
        width: "320px",
        minHeight: "40px",
        paddingInline: "var(--spacing-3)",
        borderWidth: "1px",
        borderStyle: 'solid',
        borderColor: "var(--color-border-emphasized)",
        borderRadius: "var(--radius-element)",
        cursor: 'text',
    },
    input: {
        flexGrow: 1,
        minWidth: "0px",
        borderStyle: 'none',
        outlineStyle: 'none',
        backgroundColor: 'transparent',
        color: 'inherit',
        fontFamily: 'inherit',
        fontSize: 'inherit',
    },
} as const;
export default defineComponent({
  name: "useInputContainerHookUsage",
  setup() {
    const containerRef = ref<HTMLDivElement | null>(null);
    const inputRef = ref<HTMLInputElement | null>(null);
    const query = ref('');
    const setQuery = (next: typeof query.value) => { query.value = next; };
    const { onClick, onMouseUp } = useInputContainer({ containerRef, inputRef });
    return () => (h("div", {
        ref: containerRef,
        onClick: onClick,
        onMouseup: onMouseUp,
        class: "hook-demo-input-container",
        style: styles.field
    }, [
        h(Icon, { icon: SearchIcon, color: "secondary" }),
        h("input", {
            ref: inputRef,
            type: "text",
            "aria-label": "Search",
            placeholder: "Search",
            value: query.value,
            onInput: (event: Event) => setQuery((event.target as HTMLInputElement).value),
            style: styles.input
        }),
        query.value !== '' && (h(InputClearButton, { label: "Clear search", onClick: () => {
                setQuery('');
                inputRef.value?.focus();
            } }))
    ]));
  },
});
</script>

<style>
.hook-demo-input-container:has(> input:focus-visible) {
  outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
  outline-offset: var(--focus-outline-offset);
}
</style>
