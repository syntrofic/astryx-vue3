<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, provide, useAttrs, useId, useTemplateRef, watch} from 'vue';
import {Field} from '../Field';
import {themeProps, toStyle} from '../../utils';
import {joinAriaIDs, useFieldInputStyling} from '../../internal/selectable-card';
import {useRadioTabStop} from './radioTabStop';
import {selectableCardGroupKey} from './groupContext';
import type {SelectableCardGroupProps} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<SelectableCardGroupProps>();
const attrs = useAttrs();
const labelID = useId();
const inputID = useId();
const descriptionID = useId();
const generatedName = useId();
const el = useTemplateRef<HTMLDivElement>('el');
defineExpose({el});

const legacyMode = computed(() => attrs.selectionMode ?? attrs['selection-mode']);
const mode = computed(() => props.type ?? legacyMode.value ?? 'single');
const isMultiple = computed(() => mode.value === 'multiple');
const tabs = useRadioTabStop(el, generatedName);
let clearRequested = false;
watch(() => [mode.value, props.value] as const, ([type, value]) => {
  if (clearRequested && type === 'singleClearable' && value == null) tabs.afterClear();
  clearRequested = false;
}, {flush: 'post'});
const submitName = computed(() => props.htmlName ?? generatedName);
const {container} = useFieldInputStyling('SelectableCardGroup', attrs, props);
function groupAttrs() {
  const {style, class: rootClass, className, xstyle, 'aria-labelledby': labelledBy,
    'aria-describedby': describedBy, selectionMode, 'selection-mode': legacySelectionMode, ...rest} = attrs;
  return {
    ...rest,
    ...themeProps('selectable-card-group', {
      orientation: props.orientation ?? 'horizontal',
      type: mode.value,
      selectionMode: legacyMode.value as string | undefined,
    }),
    style: [toStyle(props.controlXstyle), props.controlStyle],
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
  get isClearable() {return mode.value === 'singleClearable';},
  isSelected: value => Array.isArray(props.value) ? props.value.includes(value) : props.value === value,
  change(value, selected) {
    if (props.isDisabled) return;
    if (props.type == null && legacyMode.value === 'multiple' && Array.isArray(props.value)) {
      const next = (props.value as string[]).filter(item => item !== value);
      if (selected) next.push(value);
      (props.onChange as unknown as (items: string[]) => void)(next);
    } else if (props.type === 'multiple') {
      const next = props.value.filter(item => item !== value);
      if (selected) next.push(value);
      props.onChange(next);
    } else if (selected) {
      props.onChange(value);
    } else if (props.type === 'singleClearable' && props.value === value) {
      clearRequested = true;
      props.onChange(null);
    }
  },
});
</script>

<template>
  <Field v-bind="container" :label="label" :is-label-hidden="isLabelHidden"
    :description="description" :inputID="inputID" :labelID="labelID" is-group-label
    :descriptionID="description ? descriptionID : undefined" :is-disabled="isDisabled">
    <div ref="el" v-bind="groupAttrs()" :class="controlClassName" :role="isMultiple ? 'group' : 'radiogroup'"
      :aria-disabled="isDisabled || undefined"
      @keydown="tabs.onKeydown" @focusout="tabs.restore">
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
