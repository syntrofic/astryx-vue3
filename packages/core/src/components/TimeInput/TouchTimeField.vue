<template>
  <BottomSheet
    :is-open="isOpen"
    :label="label"
    :final-focus-ref="finalFocusRef"
    height="hug"
    :padding="0"
    @open-change="emit('update:isOpen', $event)">
    <div ref="bodyEl" class="astryx-time-input__sheet-body">
      <div class="astryx-time-input__wheels">
        <TimeWheels
          :time="wheelTime"
          :hour-format="hourFormat"
          :has-seconds="hasSeconds"
          :min="min"
          :max="max"
          :is-active="isOpen && !isDisabled"
          :on-commit="commitTime" />
      </div>
      <div class="astryx-time-input__sheet-footer">
        <Button
          variant="primary"
          size="md"
          width="100%"
          :label="t('@astryx.dateInput.savePicking')"
          @click="emit('update:isOpen', false)" />
      </div>
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from @astryxdesign/core@0.7.17 TimeInput/TouchTimeField.tsx.
import {computed, ref} from 'vue';
import {BottomSheet} from '../BottomSheet';
import {Button} from '../Button';
import {clampTime, formatISOTime, isTimeInRange, parseISOTime, type ISOTimeString, type ParsedTime} from '../../utils/timeParser';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TimeInput/TouchTimeField.generated';
import TimeWheels from './TimeWheels.vue';

registerEnglishFallback(english);
const t = useComponentTranslator();
const props = defineProps<{
  isOpen: boolean;
  isDisabled: boolean;
  label: string;
  value?: ISOTimeString;
  min?: ISOTimeString;
  max?: ISOTimeString;
  hourFormat: '12h' | '24h';
  hasSeconds: boolean;
  finalFocusRef: {current: HTMLElement | null};
}>();
const emit = defineEmits<{
  'update:isOpen': [open: boolean];
  commit: [time: ISOTimeString];
}>();

const bodyEl = ref<HTMLDivElement | null>(null);
defineExpose({bodyEl});

function currentTime(): ParsedTime {
  const now = new Date();
  return {hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds()};
}

const fallback = computed(() => formatISOTime(currentTime(), props.hasSeconds));
const wheelTime = computed(() => {
  return parseISOTime(props.value ?? fallback.value) ?? {hour: 0, minute: 0, second: 0};
});

function commitTime(parts: ParsedTime): void {
  if (!props.isOpen || props.isDisabled) return;
  const time = clampTime(formatISOTime(parts, props.hasSeconds), props.min, props.max, props.hasSeconds);
  if (time !== props.value && isTimeInRange(time, props.min, props.max)) emit('commit', time);
}
</script>
