<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, IconButton, Stack, Text, useImperativeAlertDialog, useToast} from '@syntrofic/core';

import { AddIcon } from './blockIcons';
const VARIANTS = [
    { variant: 'primary' as const, label: 'Primary' },
    { variant: 'secondary' as const, label: 'Secondary' },
    { variant: 'ghost' as const, label: 'Ghost' },
    { variant: 'destructive' as const, label: 'Destructive' },
];
export default defineComponent({
  name: "IconButtonFloating",
  setup() {
    const showToast = useToast();
    const confirm = useImperativeAlertDialog();
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["FABs are usually icon-only \u2014 raise one with `elevation=\"high\"`"] }),
            h(Stack, { direction: "horizontal", gap: 3, vAlign: "center" }, { default: () => [VARIANTS.map(({ variant, label }) => (h(IconButton, {
                        key: variant,
                        label: label,
                        variant: variant,
                        icon: h(Icon, { icon: AddIcon }),
                        elevation: "high",
                        onClick: () => variant === 'destructive'
                            ? confirm.show({
                                title: 'Run the destructive action?',
                                description: "This demo won't change anything.",
                                actionLabel: 'Continue',
                                onAction: () => {
                                    confirm.hide();
                                    // Demo only: replace this toast with the call that performs the action.
                                    showToast({
                                        body: 'Demo: the destructive action would run here',
                                    });
                                },
                            })
                            : showToast({
                                body: `Demo: the ${label.toLowerCase()} action would run here`,
                            })
                    })))] }),
            confirm.element
        ] }));
  },
});
</script>
