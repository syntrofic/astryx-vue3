<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Code, Text} from '@syntrofic/core';

export default defineComponent({
  name: "CodeInlineInParagraph",
  setup() {
    return () => (h(Text, { type: "body", style: { maxWidth: "400px" } }, { default: () => [
            "Use ",
            h(Code, null, { default: () => ["useState"] }),
            "for local state and ",
            h(Code, null, { default: () => ["useEffect"] }),
            "for side effects. If you need shared state across components, consider",
            ' ',
            h(Code, null, { default: () => ["useContext"] }),
            "or a state management library."
        ] }));
  },
});
</script>
