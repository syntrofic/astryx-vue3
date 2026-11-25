<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, Stack, Token} from '@syntrofic/core';

import { TagIcon } from '../../../../../templates/shared/templateIcons';
export default defineComponent({
  name: "TokenShowcase",
  setup() {
    return () => (h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [
            h(Token, { label: "Default" }),
            h(Token, { label: "Removable", color: "blue", onRemove: () => { } }),
            h(Token, { label: "Design", color: "purple", icon: h(Icon, { icon: TagIcon, size: "sm", color: "inherit" }) })
        ] }));
  },
});
</script>
