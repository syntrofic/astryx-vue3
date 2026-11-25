<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, ChatComposerDrawer, Stack, Token} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerDrawerCollapsible",
  setup() {
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [h(ChatComposer, { onSubmit: () => { }, drawer: h(ChatComposerDrawer, { count: 6, label: "Files" }, { default: () => [
                        h(Token, { label: "design-spec.pdf", onRemove: () => { } }),
                        h(Token, { label: "api-schema.json", onRemove: () => { } }),
                        h(Token, { label: "screenshot.png", onRemove: () => { } }),
                        h(Token, { label: "meeting-notes.md", onRemove: () => { } }),
                        h(Token, { label: "test-results.csv", onRemove: () => { } }),
                        h(Token, { label: "deploy-log.txt", onRemove: () => { } })
                    ] }) })] }));
  },
});
</script>
