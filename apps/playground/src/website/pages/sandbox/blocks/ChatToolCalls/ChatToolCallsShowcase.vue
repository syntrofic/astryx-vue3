<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatToolCalls} from '@syntrofic/core';

export default defineComponent({
  name: "ChatToolCallsShowcase",
  setup() {
    return () => (h(ChatToolCalls, { defaultIsExpanded: true, calls: [
            {
                name: 'bash',
                target: 'git diff --stat',
                status: 'complete',
                duration: '340ms',
            },
            {
                name: 'read',
                target: 'src/utils/formatDate.ts',
                status: 'complete',
                duration: '45ms',
            },
            {
                name: 'edit',
                target: 'src/utils/formatDate.ts',
                status: 'complete',
                duration: '120ms',
                additions: 12,
                deletions: 3,
            },
        ] }));
  },
});
</script>
