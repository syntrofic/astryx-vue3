<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref, type PropType, watchPostEffect} from 'vue';
import {ComplexSelector, Text, useGridFocus} from '@syntrofic/core';

type Fruit = 'Apple' | 'Pear' | 'Peach' | 'Plum';
type Ripeness = 'Crisp' | 'Tender' | 'Juicy' | 'Peak';
interface FruitValue {
    fruit: Fruit;
    ripeness: Ripeness;
}
const fruits: Array<{
    id: Fruit;
    emoji: string;
    description: string;
}> = [
    { id: 'Apple', emoji: '🍎', description: 'Bright and balanced' },
    { id: 'Pear', emoji: '🍐', description: 'Soft floral sweetness' },
    { id: 'Peach', emoji: '🍑', description: 'Round summer flavor' },
    { id: 'Plum', emoji: '🟣', description: 'Jammy and tart' },
];
const ripenessLevels: Array<{
    id: Ripeness;
    shortLabel: string;
    description: string;
}> = [
    { id: 'Crisp', shortLabel: 'C', description: 'Snappy bite' },
    { id: 'Tender', shortLabel: 'T', description: 'Easy bite' },
    { id: 'Juicy', shortLabel: 'J', description: 'Full juice' },
    { id: 'Peak', shortLabel: 'P', description: 'Most intense' },
];
const GRID_CELL_SELECTOR = '[role="gridcell"]';
const styles = {
    grid: {
        display: 'flex',
        flexDirection: 'column',
        gap: "var(--spacing-1)",
        minWidth: "280px",
    },
    row: {
        display: 'grid',
        gridTemplateColumns: 'minmax(150px, 1fr) repeat(4, 44px)',
        alignItems: 'center',
        columnGap: "var(--spacing-1)",
    },
    rowHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: "var(--spacing-2)",
        textAlign: 'start',
        minWidth: "0px",
    },
    emoji: {
        fontSize: "18px",
        flexShrink: 0,
    },
    fruitText: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: "0px",
    },
    cell: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: "36px",
        borderWidth: "var(--border-width)",
        borderStyle: 'solid',
        borderColor: "var(--color-border)",
        borderRadius: "var(--radius-container)",
        backgroundColor: "var(--color-background-card)",
        color: "var(--color-text-secondary)",
        fontFamily: 'inherit',
        cursor: 'pointer',
        ':hover': {
            '@media (hover: hover)': {
                borderColor: "var(--color-border-emphasized)",
                color: "var(--color-text-primary)",
            },
        },
    },
    cellSelected: {
        borderColor: "var(--color-accent)",
        backgroundColor: "var(--color-accent)",
        color: "var(--color-on-accent)",
    },
} as const;
const FruitRipenessGrid = defineComponent({props: {value: {type: Object as PropType<FruitValue>, required: true}, onChange: {type: Function as PropType<(v: FruitValue) => void>, required: true}, close: Function as PropType<() => void>}, setup(props) {
    const { gridRef, handleKeyDown, handleFocus, focusCell } = useGridFocus<HTMLDivElement>({
        columns: ripenessLevels.length,
        cellSelector: GRID_CELL_SELECTOR,
        hasRovingTabIndex: true,
    });
    watchPostEffect(onCleanup => {
        const rowIndex = fruits.findIndex(f => f.id === props.value.fruit);
        const columnIndex = ripenessLevels.findIndex(l => l.id === props.value.ripeness);
        const view = gridRef.value?.ownerDocument.defaultView;
        if (!view) return;
        const frame = view.requestAnimationFrame(() => {
            focusCell(rowIndex >= 0 && columnIndex >= 0
                ? rowIndex * ripenessLevels.length + columnIndex
                : 0);
        });
        onCleanup(() => view.cancelAnimationFrame(frame));
    });
    return () => (h("div", {
        ref: gridRef,
        role: "grid",
        "aria-label": "Fruit ripeness choices",
        onKeydown: handleKeyDown,
        onFocusin: handleFocus,
        style: styles.grid
    }, [fruits.map(fruit => (h("div", { key: fruit.id, role: "row", style: styles.row }, [
            h("div", { role: "rowheader", style: styles.rowHeader }, [
                h("span", { "aria-hidden": "true", style: styles.emoji }, [fruit.emoji]),
                h("span", { style: styles.fruitText }, [
                    h(Text, { type: "body" }, { default: () => [fruit.id] }),
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [fruit.description] })
                ])
            ]),
            ripenessLevels.map(level => {
                const isSelected = props.value.fruit === fruit.id && props.value.ripeness === level.id;
                return (h("button", {
                    key: `${fruit.id}-${level.id}`,
                    type: "button",
                    role: "gridcell",
                    "aria-label": `${fruit.id}, ${level.id}: ${level.description}`,
                    "aria-selected": isSelected || undefined,
                    tabIndex: isSelected ? 0 : -1,
                    onClick: () => props.onChange({ fruit: fruit.id, ripeness: level.id }),
                    style: [styles.cell, isSelected && styles.cellSelected]
                }, [level.shortLabel]));
            })
        ])))]));
}});
export default defineComponent({
  name: "ComplexSelectorShowcase",
  setup() {
    const value = ref<FruitValue>({
        fruit: 'Apple',
        ripeness: 'Juicy',
    });
    const setValue = (next: FruitValue) => { value.value = next; };
    return () => (h(ComplexSelector, {
        label: "Fruit blend",
        description: "Choose a fruit and ripeness in one control. Arrow keys move across the grid.",
        value: value.value,
        onChange: setValue,
        triggerLabel: `${value.value.fruit} · ${value.value.ripeness}`,
        controlStyle: { width: "280px" },
        children: (selectedValue: FruitValue, onChange: (value: FruitValue) => void, close: () => void) => (h(FruitRipenessGrid, { value: selectedValue, onChange: (nextValue: FruitValue) => {
                onChange(nextValue);
                close();
            } }))
    }));
  },
});
</script>
