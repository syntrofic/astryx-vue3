<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17.
import {computed, defineComponent, Fragment, h, onMounted, ref, useTemplateRef, watch, type PropType, type VNodeChild} from 'vue';
import {focusOutlineProps, themeProps, toStyle} from '@syntrofic/core';
import type {LogStreamProps} from './LogStream.types';

const props = withDefaults(defineProps<LogStreamProps>(), {
  variant: 'default',
  isFollowing: undefined,
  hasTimestamps: true,
  label: 'Log stream',
});

const el = useTemplateRef<HTMLDivElement>('el');
const scroller = useTemplateRef<HTMLDivElement>('scroller');
defineExpose({el});

const internalFollowing = ref(props.isFollowing ?? false);
const following = computed(() => props.isFollowing ?? internalFollowing.value);
const isAtBottom = ref(true);
const expandedIds = ref(new Set<string>());
const hasSource = computed(() => props.entries.some(entry => entry.source != null));
const columnStyle = computed(() => ({
  gridTemplateColumns: [
    ...(props.hasTimestamps ? ['96px'] : []),
    '52px',
    ...(hasSource.value ? ['128px'] : []),
    'minmax(0, 1fr)',
  ].join(' '),
}));
const viewportHeight = computed(() =>
  typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
);
const focusAttrs = focusOutlineProps.focusVisible();
const Content = defineComponent({
  props: {node: null as unknown as PropType<VNodeChild>},
  setup: content => () => h(Fragment, null, [content.node]),
});

function setFollowing(next: boolean) {
  if (next === following.value) return;
  if (props.isFollowing == null) internalFollowing.value = next;
  props.onFollowChange?.(next);
}

function pinToBottom() {
  const viewport = scroller.value;
  if (!viewport) return;
  viewport.scrollTop = viewport.scrollHeight;
  isAtBottom.value = true;
}

function pinWhileFollowing() {
  if (following.value) pinToBottom();
}

onMounted(pinWhileFollowing);
watch([following, () => props.entries.length], pinWhileFollowing, {flush: 'post'});

function handleScroll() {
  const viewport = scroller.value;
  if (!viewport) return;
  const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
  isAtBottom.value = distance <= 24;
  if (following.value && !isAtBottom.value) setFollowing(false);
}

function jumpToLatest() {
  setFollowing(true);
  pinToBottom();
}

function toggleExpanded(id: string) {
  if (expandedIds.value.has(id)) expandedIds.value.delete(id);
  else expandedIds.value.add(id);
}
</script>

<template>
  <div ref="el" v-bind="themeProps('log-stream', {variant})" :class="className" :style="[toStyle(xstyle), style]">
    <div ref="scroller" class="astryx-log-stream__scroller" :style="{maxHeight: viewportHeight}"
      role="log" :aria-label="label" :aria-live="following ? 'polite' : 'off'" @scroll="handleScroll">
      <template v-for="entry in entries" :key="entry.id">
        <Content v-if="renderEntry" :node="renderEntry(entry)" />
        <template v-else>
          <component :is="entry.detail != null ? 'button' : 'div'"
            class="astryx-log-stream__row" :style="columnStyle" :data-level="entry.level"
            :type="entry.detail != null ? 'button' : undefined"
            :aria-expanded="entry.detail != null ? expandedIds.has(entry.id) : undefined"
            @click="entry.detail != null && toggleExpanded(entry.id)">
            <span v-if="hasTimestamps" class="astryx-log-stream__timestamp">{{ entry.timestamp }}</span>
            <span class="astryx-log-stream__level">{{ entry.level }}</span>
            <span v-if="hasSource" class="astryx-log-stream__source" :title="entry.source">{{ entry.source }}</span>
            <span class="astryx-log-stream__message">{{ entry.message }}</span>
          </component>
          <div v-if="entry.detail != null && expandedIds.has(entry.id)" class="astryx-log-stream__detail">
            <Content :node="entry.detail" />
          </div>
        </template>
      </template>
    </div>
    <button v-if="!following && !isAtBottom && entries.length" v-bind="focusAttrs"
      type="button" class="astryx-log-stream__jump" @click="jumpToLatest">Jump to latest ↓</button>
  </div>
</template>

<style src="./logStream.css"></style>
