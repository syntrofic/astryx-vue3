<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Stack, Text, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "StackAlignment",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, {
        direction: "vertical",
        gap: 3,
        width: "100%",
        style: { maxWidth: "500px" }
    }, { default: () => [
            h(Card, { padding: 4 }, { default: () => [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Start (left)"] }),
                            h(Stack, { direction: "horizontal", gap: 1, hAlign: "start" }, { default: () => [
                                    h(Button, {
                                        label: "Cancel",
                                        variant: "secondary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your edits would be discarded here' })
                                    }),
                                    h(Button, {
                                        label: "Save",
                                        variant: "primary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your changes would be saved here' })
                                    })
                                ] })
                        ] })] }),
            h(Card, { padding: 4 }, { default: () => [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Center"] }),
                            h(Stack, { direction: "horizontal", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Button, {
                                        label: "Cancel",
                                        variant: "secondary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your edits would be discarded here' })
                                    }),
                                    h(Button, {
                                        label: "Save",
                                        variant: "primary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your changes would be saved here' })
                                    })
                                ] })
                        ] })] }),
            h(Card, { padding: 4 }, { default: () => [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["End (right)"] }),
                            h(Stack, { direction: "horizontal", gap: 1, hAlign: "end" }, { default: () => [
                                    h(Button, {
                                        label: "Cancel",
                                        variant: "secondary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your edits would be discarded here' })
                                    }),
                                    h(Button, {
                                        label: "Save",
                                        variant: "primary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: your changes would be saved here' })
                                    })
                                ] })
                        ] })] })
        ] }));
  },
});
</script>
