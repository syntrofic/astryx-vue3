<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {useId} from 'vue';
import {Field, inputWrapperStyles} from '@syntrofic/core/Field';
withDefaults(defineProps<{label?: string; value?: string; placeholder?: string; chevron?: boolean}>(), {chevron: true});
defineEmits<{click: [event: MouseEvent]}>();
const id = useId();
</script>

<template>
  <Field :label="label ?? placeholder ?? 'Field'" :is-label-hidden="label == null" :input-i-d="id" width="100%">
    <button :id="id" type="button" :class="[inputWrapperStyles.base, 'prototype-tap-field']" @click="$emit('click', $event)">
      <span v-if="$slots.icon" class="prototype-tap-field__icon"><slot name="icon" /></span>
      <span class="prototype-tap-field__value" :class="{'prototype-tap-field__value--filled': value != null && value !== ''}">{{ value || placeholder }}</span>
      <svg v-if="chevron" class="prototype-tap-field__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  </Field>
</template>

<style scoped>
.prototype-tap-field { width: 100%; min-height: 44px; padding-inline: 12px; cursor: pointer; appearance: none; font: inherit; font-size: 15px; text-align: left; }
.prototype-tap-field__icon { display: inline-flex; color: var(--color-icon-secondary); }
.prototype-tap-field__chevron { color: var(--color-icon-secondary); flex-shrink: 0; }
.prototype-tap-field__value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-secondary); }
.prototype-tap-field__value--filled { color: var(--color-text-primary); }
</style>
