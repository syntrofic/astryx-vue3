<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { defineComponent, h, ref } from 'vue'
import { STable, STooltip, useTruncationState } from '../../../src'

const columns = [{ key: 'asset', value: row => row.asset, label: 'Asset' }, { key: 'path', value: row => row.path, label: 'Path' }]
const rows = [
  { id: 'build', asset: 'build', path: 'artifacts/release/build-20261103-120344/index.html' },
  { id: 'bundle', asset: 'bundle', path: 'reports/coverage/packages/core/src/components/Calendar/index.html', wrap: true },
  { id: 'readme', asset: 'readme', path: 'README.md' },
]
const PathCell = defineComponent({
  props: { text: String, wrap: Boolean },
  setup(props) {
    const target = ref<HTMLElement>()
    const { isTruncated, fullText } = useTruncationState(target)
    return () => h(STooltip, { text: fullText.value, disabled: !isTruncated.value }, {
      trigger: () => h('span', {
        ref: target, tabindex: isTruncated.value ? 0 : undefined,
        class: props.wrap ? 'astryx-path-clamp' : 'astryx-path-ellipsis',
      }, props.text),
    })
  },
})
</script>

<template>
  <STable :columns="columns" :rows="rows" :row-key="row => row.id" label="File assets">
    <template #cell="{ row, column, value }">
      <PathCell v-if="column.key === 'path'" :text="row.path" :wrap="row.wrap" />
      <template v-else>{{ value }}</template>
    </template>
  </STable>
</template>

<style>
.astryx-path-clamp,
.astryx-path-ellipsis {
  display: block;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.astryx-path-clamp {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
