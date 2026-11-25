<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatToolCalls, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "ChatToolCallsToolCallsWithNodes",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(ChatToolCalls, { calls: [
                    {
                        name: 'bash',
                        target: 'git status',
                        status: 'complete',
                        duration: '1.2s',
                    },
                ] }),
            h(ChatToolCalls, { defaultIsExpanded: true, calls: [
                    {
                        name: 'read',
                        target: 'src/components/DataGrid.tsx',
                        status: 'complete',
                        duration: '30ms',
                    },
                    {
                        name: 'edit',
                        target: 'src/components/DataGrid.tsx',
                        status: 'complete',
                        duration: '85ms',
                        additions: 24,
                        deletions: 8,
                    },
                    {
                        name: 'edit',
                        target: 'src/components/DataGrid.test.tsx',
                        status: 'complete',
                        duration: '60ms',
                        additions: 45,
                    },
                ] })
        ] }));
  },
});
</script>
