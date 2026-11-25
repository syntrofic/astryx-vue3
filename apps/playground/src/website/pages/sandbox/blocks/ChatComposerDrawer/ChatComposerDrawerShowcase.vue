<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type CSSProperties} from 'vue';
import {Button, ChatComposer, ChatComposerDrawer, Icon, Stack, Token} from '@syntrofic/core';

import { AttachIcon } from './blockIcons';
const drawerBorder: CSSProperties = {
    border: 'var(--border-width) solid var(--color-border)',
    borderTopLeftRadius: 'var(--radius-chat)',
    borderTopRightRadius: 'var(--radius-chat)',
};
export default defineComponent({
  name: "ChatComposerDrawerShowcase",
  setup() {
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [h(ChatComposer, { onSubmit: () => { }, drawer: h(ChatComposerDrawer, { count: 4, label: "Attachments", style: drawerBorder }, { default: () => [
                        h(Token, { label: "design-spec.pdf", onRemove: () => { } }),
                        h(Token, { label: "api-schema.json", onRemove: () => { } }),
                        h(Token, { label: "screenshot.png", onRemove: () => { } }),
                        h(Token, { label: "meeting-notes.md", onRemove: () => { } })
                    ] }), headerActions: h(Button, {
                    label: "Attach",
                    variant: "ghost",
                    size: "sm",
                    icon: h(Icon, { icon: AttachIcon, size: "sm" }),
                    isIconOnly: true,
                    onClick: () => { }
                }) })] }));
  },
});
</script>
