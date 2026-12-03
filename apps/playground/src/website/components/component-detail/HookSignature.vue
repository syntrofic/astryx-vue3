<script setup lang="ts">
import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Divider} from '@syntrofic/core/Divider';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import type {HookParamDoc, HookReturnDoc, TypeDefinition} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';
import TypeRefText from './TypeRefText.vue';

const props = defineProps<{
  params?: HookParamDoc[] | null;
  returns?: HookReturnDoc[] | null;
  typeDefs?: readonly TypeDefinition[];
}>();

function formatType(type: string, defaultValue?: string) {
  return defaultValue != null ? `${type} (default: ${defaultValue})` : type;
}

function nameCell(item: Record<string, unknown>) {
  return h(HStack, {gap: 1, vAlign: 'center'}, () => [
    h(Text, {type: 'code', color: 'primary', weight: 'bold'}, () => String(item.name)),
    item.required ? h(Badge, {label: 'required', variant: 'info'}) : null,
  ]);
}

function tableFor(rows: Array<HookParamDoc | HookReturnDoc>, kind: 'param' | 'return') {
  const typeWidth = 240;
  return [
    {
      key: 'name',
      header: kind === 'param' ? 'Param' : 'Field',
      width: pixel(240),
      renderCell: nameCell,
    },
    {
      key: 'formattedType', header: 'Type', width: pixel(typeWidth),
      renderCell: (item: Record<string, unknown>) => h(TypeRefText, {
        text: String(item.formattedType),
        typeRefs: item.typeRefs as string[] | undefined,
        typeDefs: props.typeDefs,
      }),
    },
    {
      key: 'description', header: 'Description',
      renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description ?? '')}),
    },
  ];
}
</script>

<template>
  <!-- Official HookSignature is a 24px stack of padded Sections. Each
       section is heading + table at 8px, and Section's outer bleed cancels
       the parent article padding. The stacked list below 820px is official
       too; only the desktop table is hidden. -->
  <VStack v-if="params?.length || returns?.length" :gap="6" class="cd-hook-signature">
    <Section v-if="params?.length" :padding="6">
      <VStack :gap="2">
        <Heading :level="3">Parameters</Heading>
        <Table
          class="cd-hook-signature__table"
          :data="params.map(row => ({...row, formattedType: formatType(row.type, row.default)})) as Record<string, unknown>[]"
          :columns="tableFor(params, 'param')"
          density="spacious"
          dividers="rows"
          vertical-align="top" />
        <div class="cd-hook-signature__stack">
          <template v-for="(row, index) in params" :key="row.name">
            <Divider v-if="index > 0" variant="subtle" />
            <VStack :gap="1" class="cd-hook-item">
              <HStack :gap="1" vAlign="center">
                <Text type="code" color="primary" weight="bold">{{ row.name }}</Text>
                <Badge v-if="row.required" label="required" variant="info" />
              </HStack>
              <TypeRefText :text="formatType(row.type, row.default)" :type-refs="row.typeRefs" :type-defs="typeDefs" />
              <Text type="body" color="secondary">
                <MarkdownText :children="row.description || ''" />
              </Text>
            </VStack>
          </template>
        </div>
      </VStack>
    </Section>
    <Section v-if="returns?.length" :padding="6">
      <VStack :gap="2">
        <Heading :level="3">Returns</Heading>
        <Table
          class="cd-hook-signature__table"
          :data="returns.map(row => ({...row, formattedType: formatType(row.type, row.default)})) as Record<string, unknown>[]"
          :columns="tableFor(returns, 'return')"
          density="spacious"
          dividers="rows"
          vertical-align="top" />
        <div class="cd-hook-signature__stack">
          <template v-for="(row, index) in returns" :key="row.name">
            <Divider v-if="index > 0" variant="subtle" />
            <VStack :gap="1" class="cd-hook-item">
              <HStack :gap="1" vAlign="center">
                <Text type="code" color="primary" weight="bold">{{ row.name }}</Text>
              </HStack>
              <TypeRefText :text="formatType(row.type, row.default)" :type-refs="row.typeRefs" :type-defs="typeDefs" />
              <Text type="body" color="secondary">
                <MarkdownText :children="row.description || ''" />
              </Text>
            </VStack>
          </template>
        </div>
      </VStack>
    </Section>
  </VStack>
</template>

<style scoped>
.cd-hook-signature {
  width: 100%;
}

.cd-hook-signature__stack {
  display: none;
}
.cd-hook-item {
  padding-block: 8px;
}
@media (max-width: 819px) {
  .cd-hook-signature :deep(.astryx-table) {
    display: none;
  }
  .cd-hook-signature__stack {
    display: block;
    width: 100%;
  }
}
</style>
