<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Badge, Button, Icon, Stack, Table, Toolbar, useImperativeAlertDialog, useTableSelection, useTableSelectionState, useToast} from '@syntrofic/core';

import { DeleteIcon } from '../../../../../templates/shared/templateIcons';
import { ArchiveIcon } from './blockIcons';
const DATA = [
    { id: '1', name: 'Alex Johnson', status: 'Active', role: 'Admin' },
    { id: '2', name: 'Sam Rivera', status: 'Active', role: 'Editor' },
    { id: '3', name: 'Jordan Lee', status: 'Invited', role: 'Viewer' },
    { id: '4', name: 'Taylor Kim', status: 'Active', role: 'Editor' },
    { id: '5', name: 'Casey Park', status: 'Active', role: 'Viewer' },
];
export default defineComponent({
  name: "ToolbarBulkActions",
  setup() {
    const showToast = useToast();
    const confirm = useImperativeAlertDialog();
    const selectedKeys = ref<Set<string>>(new Set(['1', '3', '5']));
    const setSelectedKeys = (next: ReadonlySet<string> | ((current: ReadonlySet<string>) => ReadonlySet<string>)) => {
      selectedKeys.value = new Set(typeof next === 'function' ? next(selectedKeys.value) : next);
    };
    const { selectionConfig } = useTableSelectionState({
        data: DATA,
        idKey: 'id',
        get selectedKeys() { return selectedKeys.value; },
        setSelectedKeys,
    });
    const selectionPlugin = useTableSelection(selectionConfig);
    return () => (h(Stack, { direction: "vertical" }, { default: () => [
            selectedKeys.value.size > 0 && (h(Toolbar, {
                label: "Bulk actions",
                size: "sm",
                variant: "muted",
                dividers: ['bottom'],
                startContent: h(Fragment, null, [
                    h(Badge, { label: `${selectedKeys.value.size} selected` }),
                    h(Button, {
                        label: "Delete",
                        variant: "ghost",
                        icon: h(Icon, { icon: DeleteIcon }),
                        isIconOnly: true,
                        onClick: () => confirm.show({
                            title: `Delete ${selectedKeys.value.size} ${selectedKeys.value.size === 1 ? 'row' : 'rows'}?`,
                            description: "This demo won't delete anything.",
                            actionLabel: 'Delete',
                            onAction: () => {
                                confirm.hide();
                                // Demo only: replace this toast with the call that performs the action.
                                showToast({
                                    body: 'Demo: the selected rows would be deleted here',
                                });
                            },
                        })
                    }),
                    h(Button, {
                        label: "Archive",
                        variant: "ghost",
                        icon: h(Icon, { icon: ArchiveIcon }),
                        isIconOnly: true,
                        onClick: () => confirm.show({
                            title: `Archive ${selectedKeys.value.size} ${selectedKeys.value.size === 1 ? 'row' : 'rows'}?`,
                            description: "This demo won't archive anything.",
                            actionLabel: 'Archive',
                            onAction: () => {
                                confirm.hide();
                                // Demo only: replace this toast with the call that performs the action.
                                showToast({
                                    body: 'Demo: the selected rows would be archived here',
                                });
                            },
                        })
                    })
                ]),
                endContent: h(Button, { label: "Deselect all", variant: "ghost", onClick: () => setSelectedKeys(new Set()) })
            })),
            h(Table, {
                idKey: "id",
                columns: [
                    { key: 'name', header: 'Name' },
                    { key: 'status', header: 'Status' },
                    { key: 'role', header: 'Role' },
                ],
                data: DATA,
                plugins: { selection: selectionPlugin }
            }),
            confirm.element.value
        ] }));
  },
});
</script>
