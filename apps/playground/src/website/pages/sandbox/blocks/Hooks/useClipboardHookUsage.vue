<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, HStack, StackItem, Text, TextInput, VStack, useClipboard} from '@syntrofic/core';

const INVITE_LINK = 'https://example.com/invite/q7x2k9';
export default defineComponent({
  name: "useClipboardHookUsage",
  setup() {
    const { copy, isCopied } = useClipboard({ announce: 'Link copied' });
    return () => (h(Card, { width: 420, maxWidth: "100%", padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Share"] }),
                    h(HStack, { gap: 2, vAlign: "end" }, { default: () => [
                            h(StackItem, { size: "fill" }, { default: () => [h(TextInput, { label: "Invite link", value: INVITE_LINK, isReadOnly: true })] }),
                            h(Button, { label: isCopied.value ? 'Copied' : 'Copy', onClick: () => void copy(INVITE_LINK) })
                        ] })
                ] })] }));
  },
});
</script>
