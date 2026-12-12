<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core v0.7.23 (MIT).
import {computed, defineComponent, useAttrs, useTemplateRef, watch, type StyleValue} from 'vue';
import {Avatar} from '../Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '../AvatarGroup';
import {Icon} from '../Icon';
import {StatusDot} from '../StatusDot';
import {useTooltip} from '../Tooltip';
import {focusOutlineProps, interactionOverlayStyles, themeProps, toStyle} from '../../utils';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {useDevWarning, usePressFeedback} from '../../composables';
import type {CommentPinParticipant, CommentPinProps} from './CommentPin.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<CommentPinProps>(), {
  size: 'sm',
  isHighlighted: undefined,
  threadCount: 1,
  unreadCount: 0,
});

const focus = focusOutlineProps.focusVisible(interactionOverlayStyles.backgroundImage);
const press = usePressFeedback();
const attrs = useAttrs();
const el = useTemplateRef<HTMLButtonElement>('el');
defineExpose({el, focus: () => el.value?.focus()});

const size = computed(() => props.size === 'md' || props.size === 'lg' ? props.size : 'sm');
const faceSize = {sm: 20, md: 24, lg: 28} as const;
const validThreadCount = computed(() => Number.isInteger(props.threadCount) && props.threadCount >= 1);
const validUnreadCount = computed(() => Number.isInteger(props.unreadCount) && props.unreadCount >= 0);
const total = computed(() => validThreadCount.value ? props.threadCount : 1);
const hasUnread = computed(() => validUnreadCount.value && Math.min(props.unreadCount, total.value) > 0);
const grouped = computed(() => total.value > 1);
const faces = computed(() => {
  const unique = new Map<string, CommentPinParticipant>();
  for (const participant of props.participants) {
    if (!unique.has(participant.id)) unique.set(participant.id, participant);
    if (!grouped.value) break;
  }
  const distinct = [...unique.values()];
  return {
    visible: distinct.length > 3 ? distinct.slice(0, 2) : distinct.length ? distinct : [{id: '__anonymous__', name: '', src: undefined, avatarSrc: undefined}],
    overflowCount: distinct.length > 3 ? distinct.length - 2 : 0,
  };
});
// The pre-promotion Lab entry shares this implementation. Keep its optional
// selection attributes away from the native button and the Core record.
const selected = computed(() => legacyBoolean('isSelected', 'is-selected'));
function legacyBoolean(name: string, kebab: string) {
  const value = attrs[name] ?? attrs[kebab];
  return value === undefined ? undefined : value === true || value === '' || value === kebab;
}
const highlighted = computed(() => props.isHighlighted ?? selected.value ?? false);
const shown = computed(() => !legacyBoolean('isResolved', 'is-resolved') || selected.value);
const hasTooltip = computed(() => !props.isDisabled && props.label.trim() !== '');
const tooltip = useTooltip({placement: 'above', get isEnabled() {return hasTooltip.value;}});
watch([el, hasTooltip], ([button, enabled], _, cleanup) => {
  if (!button || !enabled) return;
  const release = tooltip.ref(button);
  if (release) cleanup(release);
}, {flush: 'post'});
const PinTooltip = defineComponent({
  setup: () => () => tooltip.renderTooltip(props.label),
});

useDevWarning('CommentPin', '`participants` should contain at least one participant. Pass the lead participant for a single thread or every distinct participant for a group.',
  () => props.participants.length === 0);
useDevWarning('CommentPin', '`threadCount` must be a finite positive integer. Invalid values fall back to 1.',
  () => !validThreadCount.value);
useDevWarning('CommentPin', '`unreadCount` must be a finite non-negative integer no greater than `threadCount`. Invalid values are ignored and larger values are capped.',
  () => !validUnreadCount.value || props.unreadCount > total.value);
useDevWarning('CommentPin', '`label` must be a non-empty accessible action name.',
  () => props.label.trim() === '');

function click(event: MouseEvent) {
  if (props.isDisabled) {
    event.preventDefault();
    event.stopPropagation();
  } else {
    props.onClick?.(event);
  }
}

function keydown(event: KeyboardEvent) {
  if (props.isDisabled) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
  } else {
    props.onKeyDown?.(event);
  }
}

const themed = computed(() => themeProps('comment-pin', {
  size: size.value,
  grouped: grouped.value ? 'grouped' : null,
  unread: hasUnread.value ? 'unread' : null,
  highlighted: highlighted.value ? 'highlighted' : null,
  selected: selected.value ? 'selected' : null,
  dimmed: legacyBoolean('isDimmed', 'is-dimmed') ? 'dimmed' : null,
  resolved: legacyBoolean('isResolved', 'is-resolved') ? 'resolved' : null,
  disabled: props.isDisabled ? 'disabled' : null,
}));

function buttonAttrs() {
  const {
    class: callerClass, style, isDimmed, isResolved, isSelected,
    'is-dimmed': dimmed, 'is-resolved': resolved, 'is-selected': active, ...rest
  } = attrs;
  return {
    ...withholdCallerHandlers(rest, !!props.isDisabled),
    ...(selected.value === undefined ? {} : {'aria-pressed': selected.value}),
    ...press,
    ...themed.value,
    class: [themed.value.class, focus.class, callerClass, props.className],
    style: [toStyle(props.xstyle), style as StyleValue, props.style],
  };
}
</script>

<template>
  <template v-if="shown">
    <button ref="el" v-bind="buttonAttrs()"
      type="button" :aria-label="label"
      :aria-disabled="isDisabled || undefined" @click="click" @keydown="keydown">
      <span class="astryx-comment-pin__avatar-rail" aria-hidden="true">
        <AvatarGroup v-if="grouped" :size="faceSize[size]">
          <Avatar v-for="participant in faces.visible" :key="participant.id" :name="participant.name" :src="participant.src ?? participant.avatarSrc" :tooltip="false" />
          <AvatarGroupOverflow v-if="faces.overflowCount > 0" :count="faces.overflowCount" class="astryx-comment-pin__overflow">
            <Icon icon="moreHorizontal" :size="size === 'lg' ? 'sm' : 'xsm'" />
          </AvatarGroupOverflow>
        </AvatarGroup>
        <Avatar v-else v-for="participant in faces.visible" :key="participant.id" :name="participant.name"
          :src="participant.src ?? participant.avatarSrc" :size="faceSize[size]" :tooltip="false" />
      </span>
      <span v-if="grouped || hasUnread" class="astryx-comment-pin__trailing" aria-hidden="true">
        <span v-if="grouped" class="astryx-comment-pin__count">{{ total }}</span>
        <StatusDot v-if="hasUnread" class="astryx-comment-pin__unread-dot" variant="accent" label="" />
      </span>
    </button>
    <PinTooltip v-if="hasTooltip" />
  </template>
</template>

<style src="./commentPin.css"></style>
