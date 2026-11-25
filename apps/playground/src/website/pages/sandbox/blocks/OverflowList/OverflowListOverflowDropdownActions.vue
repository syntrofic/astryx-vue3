<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, DropdownMenu, OverflowList, useImperativeAlertDialog, useToast, type OverflowItem} from '@syntrofic/core';

// Archive and Delete ask first, as a real destructive action would.
const destructive: Record<string, {
    verb: string;
    done: string;
}> = {
    Archive: { verb: 'archive', done: 'archived' },
    Delete: { verb: 'delete', done: 'deleted' },
};
const actions = ['Save', 'Edit', 'Duplicate', 'Share', 'Archive', 'Delete'];
export default defineComponent({
  name: "OverflowListOverflowDropdownActions",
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
    return () => (h(Card, { padding: 2, style: {
            resize: 'horizontal',
            overflow: 'hidden',
            minWidth: "100px",
            width: "350px",
            maxWidth: '100%',
        } }, { default: () => [
            h(OverflowList, { gap: 2, overflowRenderer: (overflowItems: OverflowItem[]) => (h(DropdownMenu, { button: {
                        label: `+${overflowItems.length}`,
                        variant: 'ghost',
                        size: 'sm',
                    }, items: overflowItems.map(({ index }) => ({
                        label: actions[index]!,
                        onClick: () => runAction(actions[index]!),
                    })) })) }, { default: () => [actions.map(action => (h(Button, {
                        key: action,
                        label: action,
                        size: "sm",
                        variant: action === 'Save'
                            ? 'primary'
                            : action === 'Delete'
                                ? 'destructive'
                                : undefined,
                        onClick: () => runAction(action)
                    })))] }),
            confirm.element.value
        ] }));
  },
});
</script>
