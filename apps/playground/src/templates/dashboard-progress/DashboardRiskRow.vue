<script setup lang="ts">
import {h} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {useHoverCard} from '@syntrofic/core/HoverCard';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {PHASE_LABEL, RAG_BADGE, RAG_LABEL} from './data';
import type {Risk} from './data';

const props = defineProps<{risk: Risk}>();
const card = useHoverCard({placement: 'below', alignment: 'start', focusTrigger: 'always'});
const describedBy = card.describedBy;
const setRow = (element: unknown) => card.ref(element instanceof HTMLElement ? element : null);
const renderDetails = () => card.renderHoverCard(() =>
  h(VStack, {gap: 2, style: {maxInlineSize: '300px'}}, () => [
    h(Text, {type: 'body', weight: 'semibold'}, () => props.risk.title),
    h(Text, {type: 'supporting', color: 'secondary'}, () => props.risk.detail),
    h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(Avatar, {name: props.risk.owner, size: 'sm'}),
      h(Text, {type: 'supporting', color: 'secondary'}, () => props.risk.owner),
    ]),
  ]));
</script>

<template>
  <li :ref="setRow" tabindex="0" :aria-describedby="describedBy" class="tpl-progress-risk-row">
    <HStack :gap="2" v-align="center" h-align="between">
      <VStack :gap="1">
        <Text type="body">{{ risk.title }}</Text>
        <Text type="supporting" color="secondary">{{ risk.workstream }} · {{ PHASE_LABEL[risk.phase] }} · {{ risk.owner }}</Text>
      </VStack>
      <Badge :variant="RAG_BADGE[risk.severity]" :label="RAG_LABEL[risk.severity]" />
    </HStack>
    <component :is="renderDetails()" />
  </li>
</template>

<style scoped>
.tpl-progress-risk-row {padding: 8px; border-block-end: 1px solid var(--color-border);}
</style>
