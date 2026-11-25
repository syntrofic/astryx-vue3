<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, OverflowList, useImperativeAlertDialog, useToast, type OverflowItem} from '@syntrofic/core';

// Archive and Delete ask first, as a real destructive action would.
const destructive: Record<string, {
    verb: string;
    done: string;
}> = {
    Archive: { verb: 'archive', done: 'archived' },
    Delete: { verb: 'delete', done: 'deleted' },
};
const actions = ['Edit', 'Duplicate', 'Share', 'Archive', 'Delete'];
export default defineComponent({
  name: "OverflowListShowcase",
  setup() {
    const showToast = useToast();
    const confirm = useImperativeAlertDialog();
    const runAction = (action: string) => {
        const destructiveAction = destructive[action];
        if (destructiveAction == null) {
            showToast({ body: `Demo: ${action} would run here` });
            return;
        }
        confirm.show({
            title: `${action} this item?`,
            description: `This demo won't ${destructiveAction.verb} anything.`,
            actionLabel: action,
            onAction: () => {
                confirm.hide();
                // Demo only: replace this toast with the call that performs the action.
                showToast({
                    body: `Demo: the item would be ${destructiveAction.done} here`,
                });
            },
        });
    };
    return () => (h("div", { style: {
            maxWidth: "400px",
            border: '1px dashed var(--color-border)',
            padding: "8px",
        } }, [
        h(OverflowList, { gap: 2, overflowRenderer: (overflowItems: OverflowItem[]) => (h(Button, {
                label: `+${overflowItems.length} more`,
                variant: "ghost",
                size: "sm",
                onClick: () => showToast({
                    body: `Demo: the ${overflowItems.length} hidden ${overflowItems.length === 1 ? 'action' : 'actions'} would show here`,
                })
            })) }, { default: () => [actions.map(action => (h(Button, {
                    key: action,
                    label: action,
                    size: "sm",
                    onClick: () => runAction(action)
                })))] }),
        confirm.element.value
    ]));
  },
});
</script>
