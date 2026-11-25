<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, inject, provide, useTemplateRef} from 'vue';
import {SelectableCard} from '@syntrofic/core';
import {SelectableCardInputContext} from '@syntrofic/core/internal/selectable-card';
import {selectableCardGroupKey} from './groupContext';
import type {SelectableCardGroupItemProps} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<SelectableCardGroupItemProps>();
const group = inject(selectableCardGroupKey);
if (group == null) throw new Error('SelectableCardGroupItem must be rendered inside a SelectableCardGroup.');
provide(SelectableCardInputContext, {
  get type() {return group.inputType;},
  get name() {return group.groupName;},
  get value() {return props.value;},
});

const cardProps = computed(() => {
  const {value, ...rest} = props;
  return rest;
});
const selected = computed(() => group.isSelected(props.value));
const disabled = computed(() => group.isDisabled || props.isDisabled === true);
const card = useTemplateRef<{el: HTMLElement | null}>('card');
const el = computed(() => card.value?.el ?? null);
defineExpose({el});
</script>

<template>
  <SelectableCard ref="card" v-bind="{...$attrs, ...cardProps}"
    :is-selected="selected" :is-disabled="disabled" @change="group.change(value, $event)">
    <slot />
  </SelectableCard>
  <input v-if="group.inputType === 'radio' && selected && !disabled"
    type="hidden" :name="group.submitName" :value="value" />
</template>
