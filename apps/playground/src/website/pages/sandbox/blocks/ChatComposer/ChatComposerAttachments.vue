<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, ChatComposerDrawer, Stack, Token} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerAttachments",
  setup() {
    return () => (h(Stack, { direction: "vertical", width: 450, maxWidth: "100%" }, { default: () => [h(ChatComposer, { onSubmit: (submitted: string) => {
                    console.log('Sent:', submitted);
                }, drawer: h(ChatComposerDrawer, { count: 6 }, { default: () => [
                        h(Token, { label: "feature-prd.docx", onRemove: () => { } }),
                        h(Token, { label: "2026-roadmap.pdf", onRemove: () => { } }),
                        h(Token, { label: "user-flow.fig", onRemove: () => { } }),
                        h(Token, { label: "launch-plan.docx", onRemove: () => { } }),
                        h(Token, { label: "user-feedback.csv", onRemove: () => { } }),
                        h(Token, { label: "analytics-kpis.csv", onRemove: () => { } })
                    ] }) })] }));
  },
});
</script>
