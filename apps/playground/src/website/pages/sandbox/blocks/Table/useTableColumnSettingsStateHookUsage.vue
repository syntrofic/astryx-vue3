<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, CheckboxInput, HStack, Popover, Table, VStack, useTableColumnSettings, useTableColumnSettingsState, type ColumnSettingsOption, type TableColumn} from '@syntrofic/core';

interface Member extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
}
const members: Member[] = [
    { id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer' },
    { id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer' },
    { id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager' },
];
const allColumns: TableColumn<Member>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
];
const columnOptions: ColumnSettingsOption[] = [
    { key: 'name' as const, label: 'Name', isAlwaysVisible: true },
    { key: 'email' as const, label: 'Email' },
    { key: 'role' as const, label: 'Role' },
];
const defaultKeys = ['name', 'email', 'role'];
export default defineComponent({
  name: "useTableColumnSettingsStateHookUsage",
  setup() {
    const activeKeys = ref<readonly string[]>(defaultKeys);
    const state = useTableColumnSettingsState({
        columns: columnOptions,
        get activeColumnKeys() { return activeKeys.value; },
        onChangeActiveColumnKeys: keys => { activeKeys.value = keys; },
        defaultColumnKeys: defaultKeys,
    });
    const plugin = useTableColumnSettings<Member>(state.columnSettingsConfig);
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(HStack, { hAlign: "start" }, { default: () => [h(Popover, { placement: "below", label: "Column settings", width: 200 }, {
                        content: () => h(VStack, { gap: 2 }, { default: () => [
                                columnOptions.map(col => (h(CheckboxInput, {
                                    key: col.key,
                                    label: col.label,
                                    value: state.isColumnActive(col.key),
                                    isDisabled: !state.isColumnToggleable(col.key),
                                    onChange: () => state.toggleColumn(col.key)
                                }))),
                                h(Button, {
                                    label: "Reset",
                                    size: "sm",
                                    variant: "secondary",
                                    onClick: state.resetToDefault
                                }, { default: () => ["Reset"] })
                            ] }),
                        default: () => [h(Button, { label: "Columns", size: "sm" }, { default: () => ["Columns"] })]
                    })] }),
            h(Table, {
                data: members,
                columns: allColumns,
                idKey: "id",
                plugins: { columnSettings: plugin }
            })
        ] }));
  },
});
</script>
