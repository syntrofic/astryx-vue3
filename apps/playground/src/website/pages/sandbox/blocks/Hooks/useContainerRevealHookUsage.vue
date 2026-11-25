<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type PropType} from 'vue';
import {Button, Card, Icon, Item, Stack, Text, useContainerReveal, useImperativeAlertDialog, useToast} from '@syntrofic/core';

import { EditIcon, DeleteIcon } from './blockIcons';
const styles = {
    intro: {
        paddingInline: "12px",
        paddingBottom: '8px',
    },
} as const;
const FileRow = defineComponent({props: {name: {type: String, required: true}, onDelete: {type: Function as PropType<(name: string) => void>, required: true}}, setup(props) {
    // Destructure the two prop getters. Spreading getContainerProps() on the row
    // gives it a scoped hover/focus-within trigger; getContentRevealProps() hides
    // the actions at rest and reveals them when the row is hovered or focused.
    const { getContainerProps, getContentRevealProps } = useContainerReveal();
    const showToast = useToast();
    const {name, onDelete} = props;
    return () => (h(Item, {
        label: name,
        description: "Edited 2 hours ago",
        endContent: h(Stack, { direction: "horizontal", gap: 1, ...getContentRevealProps() }, { default: () => [
                h(Button, {
                    label: `Edit ${name}`,
                    variant: "ghost",
                    isIconOnly: true,
                    icon: h(Icon, { icon: EditIcon, size: "sm" }),
                    onClick: () => showToast({ body: `Demo: ${name} would open for editing here` })
                }),
                h(Button, {
                    label: `Delete ${name}`,
                    variant: "ghost",
                    isIconOnly: true,
                    icon: h(Icon, { icon: DeleteIcon, size: "sm" }),
                    onClick: () => onDelete(name)
                })
            ] }),
        ...getContainerProps()
    }));
}});
export default defineComponent({
  name: "useContainerRevealHookUsage",
  setup() {
    const showToast = useToast();
    const confirm = useImperativeAlertDialog();
    const deleteFile = (name: string) => confirm.show({
        title: `Delete ${name}?`,
        description: "This demo won't delete anything.",
        actionLabel: 'Delete',
        onAction: () => {
            confirm.hide();
            // Demo only: replace this toast with the call that performs the action.
            showToast({ body: `Demo: ${name} would be deleted here` });
        },
    });
    return () => (h(Card, { width: 420, maxWidth: "100%", padding: 2 }, { default: () => [
            h(Stack, { gap: 0 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary", style: styles.intro }, { default: () => ["Hover a row \u2014 or Tab into it \u2014 to reveal its actions. Under a coarse primary pointer (a phone or tablet) they stay visible."] }),
                    h(FileRow, { name: "report.pdf", onDelete: deleteFile }),
                    h(FileRow, { name: "budget.xlsx", onDelete: deleteFile }),
                    h(FileRow, { name: "notes.txt", onDelete: deleteFile })
                ] }),
            confirm.element.value
        ] }));
  },
});
</script>
