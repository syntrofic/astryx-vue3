<script setup lang="ts">
import {computed} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Popover} from '@syntrofic/core/Popover';
import {Text} from '@syntrofic/core/Text';
import type {TypeDefinition} from '../../data/componentLibrary';
import CodeExampleBlock from './CodeExampleBlock.vue';

const props = defineProps<{
  text: string;
  typeRefs?: readonly string[];
  typeDefs?: readonly TypeDefinition[];
}>();

const defs = computed(() => new Map((props.typeDefs ?? []).map(def => [def.name, def])));
const segments = computed(() => {
  const refs = [...new Set(props.typeRefs ?? [])].filter(name => defs.value.has(name)).sort((a, b) => b.length - a.length);
  const output: Array<{text: string; ref?: TypeDefinition}> = [];
  let rest = props.text;
  while (rest.length > 0) {
    const match = refs.map(name => ({name, index: rest.search(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`))}))
      .filter(item => item.index >= 0)
      .sort((a, b) => a.index - b.index || b.name.length - a.name.length)[0];
    if (!match) {
      output.push({text: rest});
      break;
    }
    if (match.index > 0) output.push({text: rest.slice(0, match.index)});
    output.push({text: match.name, ref: defs.value.get(match.name)});
    rest = rest.slice(match.index + match.name.length);
  }
  return output;
});
</script>

<template>
  <span class="cd-type-ref-text">
    <template v-for="(segment, index) in segments" :key="index">
      <Popover
        v-if="segment.ref"
        :label="segment.ref.name"
        :padding="0"
        width="min(480px, calc(100vw - 32px))"
        placement="below"
        alignment="start">
        <button type="button" class="cd-type-ref-button">
          <Text type="code" color="secondary">{{ segment.text }}</Text>
        </button>
        <template #content>
          <div class="cd-type-popover">
            <Text type="supporting" color="secondary" display="block">{{ segment.ref.sourcePath }}</Text>
            <Card variant="default" :padding="0">
              <CodeExampleBlock :code="segment.ref.definition" language="typescript" size="sm" has-copy-button :max-height="320" />
            </Card>
          </div>
        </template>
      </Popover>
      <Text v-else type="code" color="secondary">{{ segment.text }}</Text>
    </template>
  </span>
</template>

<style scoped>
/* Official type text is 14/20 code; the wrapper must not inherit the
   table's 16/28 body leading or stacked-list rows grow by 8px each. */
.cd-type-ref-text {
  display: inline;
  font-size: var(--text-code-size, 14px);
  line-height: var(--text-code-leading, 20px);
  font-family: var(--font-family-code);
  font-weight: 400;
  color: var(--color-text-secondary);
}
/* Official type-ref control: solid 1px underline in primary, offset 0.16em. */
.cd-type-ref-button {
  appearance: none;
  border: 0;
  padding: 0;
  margin: 0;
  background: none;
  color: var(--color-text-primary);
  font: inherit;
  text-align: start;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-style: solid;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.16em;
  text-decoration-color: var(--color-text-primary);
}
.cd-type-popover {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
}
</style>
