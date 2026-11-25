<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, defineComponent, useAttrs, useSlots, type StyleValue} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {useTranslator} from '@syntrofic/core/i18n';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {cx, rtlStyles, toStyle, type ClassInput} from '@syntrofic/core/utils';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {badgedName, hasBadge, isDisabledItem, overflowItems, readItems} from '../TabBar/items';
import type {TabBarMoreListProps} from './TabBarMoreList.types';

defineOptions({inheritAttrs: false});
const props = defineProps<TabBarMoreListProps>();
const slots = useSlots();
const attrs = useAttrs();
const t = useTranslator();

const NodeOut = defineComponent({
  props: {node: {type: null, required: false}},
  setup: nodeProps => () => nodeProps.node as never,
});

const given = computed(() => {
  const slot = slots.default?.();
  if (slot != null) return slot;
  const children = props.children;
  if (children == null) return undefined;
  return Array.isArray(children) ? children : [children];
});
const rows = computed(() => overflowItems(readItems(given.value as never)).map(item => ({
  item, name: badgedName(item, t),
})));

function rootAttrs() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  return {
    ...rest,
    class: cx(callerClass as ClassInput, props.className),
    style: [toStyle(props.xstyle), callerStyle, props.style] as StyleValue,
    'aria-label': t('@astryx.tabBar.more'),
  };
}
</script>

<template>
  <List v-bind="rootAttrs()" has-dividers>
    <ListItem v-for="row in rows" :key="row.item.value" :label="row.item.label"
      :is-selected="row.item.value === value" :is-disabled="isDisabledItem(row.item)"
      @click="props.onChange(row.item.value)">
      <template v-if="row.name" #label>
        <span aria-hidden="true">{{ row.item.label }}</span><VisuallyHidden>{{ row.name }}</VisuallyHidden>
      </template>
      <template #start><NodeOut :node="row.item.icon" /></template>
      <template #end>
        <Badge v-if="hasBadge(row.item.badge)" variant="error" :label="row.item.badge" aria-hidden="true" />
        <Icon icon="chevronRight" :class="rtlStyles.mirror" />
      </template>
    </ListItem>
  </List>
</template>
