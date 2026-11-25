<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Button, Stack, StackItem, Text, useToast} from '@syntrofic/core';

const USERS = [
    { name: 'Olivia Chen', role: 'Engineering Lead' },
    { name: 'Marcus Rivera', role: 'Product Designer' },
    { name: 'Aisha Patel', role: 'Marketing Manager' },
];
export default defineComponent({
  name: "StackFillItem",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, {
        direction: "vertical",
        gap: 3,
        width: "100%",
        style: { maxWidth: "300px" }
    }, { default: () => [USERS.map(user => (h(Stack, {
                key: user.name,
                direction: "horizontal",
                gap: 3,
                vAlign: "center"
            }, { default: () => [
                    h(StackItem, { size: "static" }, { default: () => [h(Avatar, { name: user.name, size: "md" })] }),
                    h(StackItem, { size: "fill" }, { default: () => [h(Stack, { direction: "vertical", gap: 0 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => [user.name] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [user.role] })
                                ] })] }),
                    h(StackItem, { size: "static" }, { default: () => [h(Button, {
                                label: "View",
                                variant: "secondary",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: this profile would open here' })
                            })] })
                ] })))] }));
  },
});
</script>
