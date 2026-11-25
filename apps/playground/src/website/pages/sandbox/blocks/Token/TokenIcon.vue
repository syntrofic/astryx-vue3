<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, Stack, Text, Token} from '@syntrofic/core';

import { TagIcon, UserIcon, ShieldIcon, } from '../../../../../templates/shared/templateIcons';
import StarIcon from './TokenBlockStarIcon.vue';
export default defineComponent({
  name: "TokenIcon",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Icons identify the token category"] }),
            h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                    h(Token, { label: "Sarah Chen", color: "blue", icon: h(Icon, { icon: UserIcon, size: "sm", color: "inherit" }) }),
                    h(Token, { label: "Featured", color: "yellow", icon: h(Icon, { icon: StarIcon, size: "sm", color: "inherit" }) }),
                    h(Token, { label: "Design", color: "purple", icon: h(Icon, { icon: TagIcon, size: "sm", color: "inherit" }) }),
                    h(Token, { label: "Verified", color: "green", icon: h(Icon, { icon: ShieldIcon, size: "sm", color: "inherit" }) })
                ] })
        ] }));
  },
});
</script>
