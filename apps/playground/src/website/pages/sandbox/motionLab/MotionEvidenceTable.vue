<script setup lang="ts">
import {Card} from '@syntrofic/core/Card';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
withDefaults(defineProps<{
  columns: readonly string[];
  rows: readonly (readonly (string | number)[])[];
  density?: 'compact' | 'balanced';
  codeColumns?: readonly number[];
}>(), {density: 'compact'});
</script>

<template>
  <Card :padding="0" style="overflow-x: auto">
    <Table :density="density">
      <TableHeader>
        <TableRow><TableHeaderCell v-for="column in columns" :key="column">{{ column }}</TableHeaderCell></TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="(row, rowIndex) in rows" :key="rowIndex">
          <TableCell v-for="(cell, index) in row" :key="index">
            <slot :name="`cell-${index}`" :value="cell" :row-index="rowIndex">
              <code v-if="codeColumns?.includes(index)">{{ cell }}</code>
              <strong v-else-if="index === 0">{{ cell }}</strong>
              <template v-else>{{ cell }}</template>
            </slot>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </Card>
</template>

<style scoped>
code { font: 12px var(--font-family-code); color: var(--color-text-secondary); }
</style>
