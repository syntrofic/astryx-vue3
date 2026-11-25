<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, ChatComposer, ChatComposerDrawer, Icon, ProgressBar, Stack, Token, useToast} from '@syntrofic/core';

import { AttachIcon, MentionIcon } from './blockIcons';
export default defineComponent({
  name: "ChatComposerDrawerWithProgress",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [h(ChatComposer, {
                onSubmit: () => { },
                drawer: h(ChatComposerDrawer, { count: 3, label: "Attachments" }, { default: () => [
                        h(Token, { label: "design-spec.pdf", onRemove: () => { } }),
                        h(Token, { label: "api-schema.json", onRemove: () => { } }),
                        h(Token, { label: "screenshot.png", onRemove: () => { } })
                    ] }),
                headerActions: h(Fragment, null, [
                    h(Button, {
                        label: "Mention",
                        variant: "ghost",
                        size: "sm",
                        icon: h(Icon, { icon: MentionIcon, size: "sm" }),
                        isIconOnly: true,
                        onClick: () => showToast({ body: 'Demo: a mention picker would open here' })
                    }),
                    h(Button, {
                        label: "Attach",
                        variant: "ghost",
                        size: "sm",
                        icon: h(Icon, { icon: AttachIcon, size: "sm" }),
                        isIconOnly: true,
                        onClick: () => showToast({ body: 'Demo: a file picker would open here' })
                    })
                ]),
                headerContext: h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [h(ProgressBar, { value: 42, label: "Context usage", isLabelHidden: true })] })
            })] }));
  },
});
</script>
