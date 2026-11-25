<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Text, Theme, VStack, defineTheme, useIcon, useTheme} from '@syntrofic/core';

import { VerifiedIcon, AlertIcon, BlockIcon } from './blockIcons';
const statusIconTheme = defineTheme({
    name: 'status-icons-docs',
    icons: {
        success: h(VerifiedIcon, {width: '1em', height: '1em'}),
        warning: h(AlertIcon, {width: '1em', height: '1em'}),
        error: h(BlockIcon, {width: '1em', height: '1em'}),
    },
});
const StatusRow = defineComponent({ setup() {
    const success = useIcon('success');
    const warning = useIcon('warning');
    const error = useIcon('error');
    return () => (h(HStack, { gap: 4 }, { default: () => [
            h(HStack, { gap: 1, vAlign: "center" }, { default: () => [
                    success.value,
                    h(Text, { type: "body" }, { default: () => ["Passed"] })
                ] }),
            h(HStack, { gap: 1, vAlign: "center" }, { default: () => [
                    warning.value,
                    h(Text, { type: "body" }, { default: () => ["Flaky"] })
                ] }),
            h(HStack, { gap: 1, vAlign: "center" }, { default: () => [
                    error.value,
                    h(Text, { type: "body" }, { default: () => ["Failed"] })
                ] })
        ] }));
}});
export default defineComponent({
  name: "useIconHookUsage",
  setup() {
    const theme = useTheme();
    return () => (h(VStack, { gap: 4 }, { default: () => [
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Current theme"] }),
                    h(StatusRow, null)
                ] }),
            h(Theme, { theme: statusIconTheme, mode: theme.mode }, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Theme with its own status icons"] }),
                            h(StatusRow, null)
                        ] })] })
        ] }));
  },
});
</script>
