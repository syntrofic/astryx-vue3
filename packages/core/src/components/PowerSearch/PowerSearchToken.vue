<template>
  <Token
    v-bind="pickDataAttributes($attrs)"
    :label="tokenLabel"
    :is-disabled="isDisabled"
    :onClick="clickHandler"
    :onRemove="removeHandler">
    <template v-if="valueStr" #end>
      <span class="astryx-power-search__token-value">{{
        valueStr
      }}</span>
    </template>
  </Token>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchToken.tsx（111 行）

/**
 * @file PowerSearchToken.vue
 * @input PowerSearchTokenProps（config / filter / field / operator / maxLength …
 *   + onClick / onRemove / isDisabled / timezoneID）
 * @output 单个过滤器 token 的默认实现（field: operator + 加粗值）
 * @position 公开组件：PowerSearch 内部使用，也供消费者作为自定义
 *   `components.Token` 的基类。
 *
 * Vue 映射：官方 `onClick` / `onRemove` 是普通回调 prop；Vue 版同名 prop
 * 接收函数（无需 emits）。`data-*` 等其余 attr 透传到 Token 根元素。
 */

import {useCalendarSystem} from '../../i18n';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {computed} from 'vue';
import {pickDataAttributes} from '../../utils';
import {Token} from '../Token';
import {formatFilterValue, formatTokenLabel} from './format';
import {usePowerSearchStrings} from './PowerSearch.strings';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import type {PowerSearchTokenProps} from './PowerSearch.types';

defineOptions({name: 'PowerSearchToken', inheritAttrs: false});

const props = withDefaults(defineProps<PowerSearchTokenProps>(), {
  onClick: undefined,
  onRemove: undefined,
  isDisabled: false,
  timezoneID: undefined,
});

if (import.meta.env.DEV && props.config == null) {
  throw new Error('PowerSearchToken: `config` is required: the same config as the PowerSearch it belongs to.');
}

// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();
const isHydrating = useIsHydrating();
const calendar = useCalendarSystem(undefined, 'PowerSearchToken');

const resolvedOperatorLabel = computed(() =>
  resolveOperatorLabel(props.operator, strings.t),
);

const tokenLabel = computed(() =>
  formatTokenLabel(
    strings.format,
    props.field.label,
    resolvedOperatorLabel.value,
  ),
);

const valueStr = computed(() => {
  const adjustedMaxLength = Math.max(
    props.maxLength -
      props.field.label.length -
      resolvedOperatorLabel.value.length,
    10,
  );
  return formatFilterValue(
    props.operator.value,
    props.filter.value,
    adjustedMaxLength,
    strings.format,
    strings.locale,
    props.timezoneID,
    calendar.value,
    !isHydrating.value,
  );
});

const clickHandler = computed<((event: MouseEvent) => void) | undefined>(() =>
  props.onClick == null
    ? undefined
    : (event: MouseEvent) => {
        event.stopPropagation();
        props.onClick?.();
      },
);

const removeHandler = computed<(() => void) | undefined>(() =>
  props.onRemove == null
    ? undefined
    : () => {
        props.onRemove?.();
      },
);
</script>

