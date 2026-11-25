<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, provide, useAttrs, useId, useTemplateRef} from 'vue';
import {Field, themeProps} from '@syntrofic/core';
import {joinAriaIDs, useFieldInputStyling} from '@syntrofic/core/internal/selectable-card';
import {selectableCardGroupKey} from './groupContext';
import type {SelectableCardGroupProps} from './types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<SelectableCardGroupProps>(), {children: undefined});
const attrs = useAttrs();
const labelID = useId();
const inputID = useId();
const descriptionID = useId();
const generatedName = useId();
const el = useTemplateRef<HTMLDivElement>('el');
defineExpose({el});

const isMultiple = computed(() => props.selectionMode === 'multiple');
const submitName = computed(() => props.htmlName ?? generatedName);
const {container} = useFieldInputStyling('SelectableCardGroup', attrs, props);
function groupAttrs() {
  const {style, class: rootClass, className, xstyle, 'aria-labelledby': labelledBy,
    'aria-describedby': describedBy, ...rest} = attrs;
  return {
    ...rest,
    ...themeProps('selectable-card-group', {
      orientation: props.orientation ?? 'horizontal',
      selectionMode: isMultiple.value ? 'multiple' : 'single',
    }),
    'aria-labelledby': joinAriaIDs(labelID, typeof labelledBy === 'string' ? labelledBy : undefined),
    'aria-describedby': joinAriaIDs(
      props.description ? descriptionID : undefined,
      typeof describedBy === 'string' ? describedBy : undefined,
    ),
  };
}

provide(selectableCardGroupKey, {
  get inputType() {return isMultiple.value ? 'checkbox' : 'radio';},
  get groupName() {return isMultiple.value ? submitName.value : generatedName;},
  get submitName() {return submitName.value;},
  get isDisabled() {return props.isDisabled === true;},
  isSelected: value => props.selectionMode === 'multiple' ? props.value.includes(value) : props.value === value,
  change(value, selected) {
    if (props.isDisabled) return;
    if (props.selectionMode === 'multiple') {
      const next = props.value.filter(item => item !== value);
      if (selected) next.push(value);
      props.onChange(next);
    } else if (selected) {
      props.onChange(value);
    }
  },
});
</script>

<template>
  <Field v-bind="container" :label="label" :is-label-hidden="isLabelHidden"
    :description="description" :inputID="inputID" :labelID="labelID" is-group-label
    :descriptionID="description ? descriptionID : undefined" :is-disabled="isDisabled">
    <div ref="el" v-bind="groupAttrs()" :role="isMultiple ? 'group' : 'radiogroup'"
      :aria-disabled="isDisabled || undefined">
      <slot />
    </div>
  </Field>
</template>

<style>
@layer astryx-base {
  .astryx-selectable-card-group { display: flex; flex-wrap: wrap; gap: var(--spacing-3); }
  .astryx-selectable-card-group[data-orientation="vertical"] { flex-direction: column; flex-wrap: nowrap; }
}
</style>
