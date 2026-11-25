<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Card, HStack, Text, VStack, useGridFocus} from '@syntrofic/core';

import {assignElement} from './hookRefs';
const COLUMNS = 8;
const SWATCHES = [
    { name: 'Red', value: '#e5484d' },
    { name: 'Tomato', value: '#f76b15' },
    { name: 'Amber', value: '#ffc53d' },
    { name: 'Lime', value: '#bdee63' },
    { name: 'Green', value: '#30a46c' },
    { name: 'Teal', value: '#12a594' },
    { name: 'Cyan', value: '#00a2c7' },
    { name: 'Blue', value: '#0090ff' },
    { name: 'Indigo', value: '#3e63dd' },
    { name: 'Violet', value: '#6e56cf' },
    { name: 'Purple', value: '#8e4ec6' },
    { name: 'Plum', value: '#ab4aba' },
    { name: 'Pink', value: '#d6409f' },
    { name: 'Brown', value: '#ad7f58' },
    { name: 'Gray', value: '#8d8d8d' },
    { name: 'Black', value: '#111111' },
];
const ROWS = Array.from({ length: SWATCHES.length / COLUMNS }, (_, row) => SWATCHES.slice(row * COLUMNS, (row + 1) * COLUMNS));
export default defineComponent({
  name: "useGridFocusHookUsage",
  setup() {
    const selected = ref(SWATCHES[0].name);
    const setSelected = (next: typeof selected.value) => { selected.value = next; };
    const { gridRef, handleKeyDown, handleFocus } = useGridFocus<HTMLDivElement>({
        columns: COLUMNS,
        cellSelector: '[role="gridcell"]',
        getFocusTarget: cell => cell.querySelector('button'),
        hasRovingTabIndex: true,
    });
    return () => (h(Card, { padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(Text, { type: "body" }, { default: () => [
                            "Selected: ",
                            selected.value
                        ] }),
                    h(VStack, {
                        ref: assignElement(gridRef),
                        role: "grid",
                        "aria-label": "Colors",
                        onKeydown: handleKeyDown,
                        onFocusin: handleFocus,
                        gap: 1
                    }, { default: () => [ROWS.map((row, index) => (h(HStack, { key: index, role: "row", gap: 1 }, { default: () => [row.map(swatch => (h("div", { key: swatch.name, role: "gridcell", "aria-selected": swatch.name === selected.value }, [h("button", {
                                            type: "button",
                                            "aria-label": swatch.name,
                                            "aria-pressed": swatch.name === selected.value,
                                            onClick: () => setSelected(swatch.name),
                                            style: {
                                                width: "28px",
                                                height: "28px",
                                                border: 'none',
                                                boxShadow: 'inset 0 0 0 1px var(--color-border-emphasized)',
                                                borderRadius: "4px",
                                                background: swatch.value,
                                            }
                                        })])))] })))] })
                ] })] }));
  },
});
</script>
