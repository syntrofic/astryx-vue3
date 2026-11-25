<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref} from 'vue';
import {Avatar, CheckboxInput, HStack, Table, mergeProps, proportional, useContainerReveal, useTableSelectionState, type TableColumn} from '@syntrofic/core';

interface Automation extends Record<string, unknown> {
    id: string;
    name: string;
    owner: string;
    schedule: string;
}
const automations: Automation[] = [
    { id: '1', name: 'Nightly backup', owner: 'Alice', schedule: 'Daily, 2:00' },
    { id: '2', name: 'Weekly digest', owner: 'Bob', schedule: 'Mondays, 9:00' },
    { id: '3', name: 'Cache warmup', owner: 'Diana', schedule: 'Hourly' },
    { id: '4', name: 'Usage report', owner: 'Eve', schedule: 'Monthly, 1st' },
];
const styles = {
    mark: {
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
    },
    // A flex layer is exactly as tall as the 24px avatar; a block layer
    // follows the taller line box and lets the avatar's edge show under the
    // checkbox.
    layer: {
        gridArea: '1 / 1',
        display: 'flex',
    },
    // The checkbox covers the avatar while it shows, so the two never read as
    // one mark.
    checkbox: {
        borderRadius: '50%',
        backgroundColor: "var(--color-background-surface)",
    },
    name: {
        paddingInlineStart: "var(--spacing-1)",
    },
} as const;
export default defineComponent({
  name: "TableLeadingMarkSelection",
  setup() {
    const selectedKeys = ref<ReadonlySet<string>>(new Set());
    // The mark reveals its checkbox on hover and keyboard focus, and always
    // shows it on touch.
    const { getContainerProps, getContentRevealProps } = useContainerReveal();
    const { selectionConfig, selectionState } = useTableSelectionState<Automation>({
        data: automations,
        idKey: 'id',
        get selectedKeys() { return selectedKeys.value; },
        setSelectedKeys(next) {
            selectedKeys.value = typeof next === 'function' ? next(selectedKeys.value) : next;
        },
    });
    const columns = computed((): TableColumn<Automation>[] => [
        {
            key: 'name',
            header: (h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                    h(CheckboxInput, {
                        label: "Select all automations",
                        isLabelHidden: true,
                        value: selectionConfig.getIsAllSelected()
                            ? true
                            : selectionConfig.getIsIndeterminate?.()
                                ? 'indeterminate'
                                : false,
                        onChange: (checked: boolean) => selectionConfig.onSelectAll({ isAllSelected: checked })
                    }),
                    "Automation"
                ] })),
            width: proportional(2),
            renderCell: item => {
                const isSelected = selectionConfig.getIsItemSelected(item);
                return (h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                        h("span", { ...mergeProps({ style: { ...styles.mark } }, getContainerProps()) }, [
                            selectionState.hasSelection ? null : (h("span", { style: styles.layer }, [h(Avatar, { name: item.owner, size: "sm", tooltip: false })])),
                            h("span", { ...mergeProps({ style: { ...styles.layer, ...styles.checkbox } }, getContentRevealProps({
                                    isLayoutPreserved: true,
                                    forceVisibility: selectionState.hasSelection
                                        ? 'shown'
                                        : undefined,
                                })) }, [h(CheckboxInput, {
                                    label: `Select ${item.name}`,
                                    isLabelHidden: true,
                                    value: isSelected,
                                    onChange: (checked: boolean) => selectionConfig.onSelectItem({ item, isSelected: checked })
                                })])
                        ]),
                        h("span", { style: styles.name }, [item.name])
                    ] }));
            },
        },
        { key: 'owner', header: 'Owner', width: proportional(1) },
        { key: 'schedule', header: 'Schedule', width: proportional(1) },
    ]);
    return () => h(Table, { data: automations, columns: columns.value, idKey: "id" });
  },
});
</script>
