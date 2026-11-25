<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatToolCalls, CodeBlock} from '@syntrofic/core';

const editDiff = `--- a/src/utils/formatDate.ts
+++ b/src/utils/formatDate.ts
@@ -8,7 +8,11 @@
-export function formatDate(date: Date): string {
-  return date.toLocaleDateString();
-}
+export function formatDate(
+  date: Date,
+  locale = 'en-US',
+  options?: Intl.DateTimeFormatOptions,
+): string {
+  return new Intl.DateTimeFormat(locale, options).format(date);
+}`;
const testOutput = `$ yarn test
 PASS  src/utils/formatDate.test.ts
 PASS  src/components/DatePicker.test.tsx

Test Suites: 2 passed, 2 total
Tests:       14 passed, 14 total
Time:        1.8s`;
export default defineComponent({
  name: "ChatToolCallsInteractiveToolCalls",
  setup() {
    return () => (h(ChatToolCalls, { defaultIsExpanded: true, calls: [
            {
                name: 'edit',
                target: 'src/utils/formatDate.ts',
                status: 'complete',
                duration: '85ms',
                node: 'cli:remote-server',
                additions: 6,
                deletions: 3,
                resultDetail: (h(CodeBlock, { code: editDiff, language: "typescript", maxHeight: "50vh" })),
            },
            {
                name: 'bash',
                target: 'yarn test',
                status: 'complete',
                duration: '1.8s',
                node: 'cli:remote-server',
                resultDetail: (h(CodeBlock, { code: testOutput, language: "bash", maxHeight: "50vh" })),
            },
            {
                name: 'web_search',
                target: 'Intl.DateTimeFormat locale options',
                status: 'complete',
                duration: '1.2s',
            },
        ] }));
  },
});
</script>
