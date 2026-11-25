<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {defineComponent, h, ref, useAttrs, type PropType, type StyleValue} from 'vue';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {cx, themeProps, toStyle, type ClassInput} from '@syntrofic/core/utils';
import {ChatEmojiPicker} from '../ChatEmojiPicker';
import type {ChatReaction, ChatReactionBarProps} from './ChatReactionBar.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChatReactionBarProps>(), {addLabel: 'Add reaction', label: 'Reactions'});
const root = ref<HTMLDivElement | null>(null);
const attrs = useAttrs();
function rootAttrs() {
  const {class: callerClass, ...rest} = attrs;
  const theme = themeProps('chat-reaction-bar');
  return {
    ...rest,
    ...theme,
    class: cx(theme.class, callerClass as ClassInput, props.className),
    style: [toStyle(props.xstyle), props.style] as StyleValue,
    role: 'group',
    'aria-label': props.label,
    'data-testid': getTestId(props),
  };
}

const ReactionPill = defineComponent({
  props: {reaction: {type: Object as PropType<ChatReaction>, required: true}},
  setup(pill) {
    return () => {
      const reaction = pill.reaction;
      return h('button', {
        type: 'button',
        'aria-pressed': reaction.isSelected === true,
        'aria-label': reaction.label ?? `${reaction.count} ${reaction.count === 1 ? 'reaction' : 'reactions'} with ${reaction.emoji}`,
        class: 'astryx-chat-reaction-bar__pill',
        onClick: () => props.onToggle?.(reaction.emoji),
      }, [
        h('span', {class: 'astryx-chat-reaction-bar__emoji', 'aria-hidden': 'true'}, reaction.emoji),
        h('span', {class: 'astryx-chat-reaction-bar__count'}, reaction.count),
      ]);
    };
  },
});
defineExpose({el: root});
</script>

<template>
  <div ref="root" v-bind="rootAttrs()">
    <template v-for="reaction in reactions" :key="reaction.emoji">
      <Tooltip v-if="reaction.label != null" :content="reaction.label">
        <ReactionPill :reaction="reaction" />
      </Tooltip>
      <ReactionPill v-else :reaction="reaction" />
    </template>
    <ChatEmojiPicker v-if="onAdd" :label="addLabel" :emojis="emojis" :on-select="onAdd">
      <Tooltip :content="addLabel">
        <button type="button" class="astryx-chat-reaction-bar__add" :aria-label="addLabel">+</button>
      </Tooltip>
    </ChatEmojiPicker>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-chat-reaction-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-1);
  }
  .astryx-chat-reaction-bar__pill,
  .astryx-chat-reaction-bar__add {
    display: inline-flex;
    align-items: center;
    height: 24px;
    border-radius: var(--radius-full);
    border: 1px solid transparent;
    background-color: var(--color-background-muted);
    cursor: pointer;
    box-sizing: border-box;
  }
  .astryx-chat-reaction-bar__pill {
    gap: var(--spacing-1);
    padding-inline: var(--spacing-2);
    font-family: var(--font-family-body);
    transition: border-color var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard);
  }
  .astryx-chat-reaction-bar__pill:is(:disabled, [aria-disabled='true']),
  .astryx-chat-reaction-bar__add:is(:disabled, [aria-disabled='true']) { cursor: default; }
  .astryx-chat-reaction-bar__pill[aria-pressed='true'] {
    background-color: var(--color-accent-muted);
    border-color: var(--color-accent);
  }
  .astryx-chat-reaction-bar__emoji {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }
  .astryx-chat-reaction-bar__count {
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;
    line-height: var(--text-supporting-leading);
  }
  .astryx-chat-reaction-bar__pill[aria-pressed='true'] .astryx-chat-reaction-bar__count {
    color: var(--color-text-accent);
    font-weight: var(--font-weight-semibold);
  }
  .astryx-chat-reaction-bar__add {
    justify-content: center;
    width: 32px;
    color: var(--color-icon-secondary);
    font-size: 15px;
    line-height: var(--text-supporting-leading);
    padding: 0;
  }
  @media (hover: hover) {
    .astryx-chat-reaction-bar__add:hover:where(:not(:disabled, [aria-disabled='true'])),
    .astryx-chat-reaction-bar__pill[aria-pressed='false']:hover:where(:not(:disabled, [aria-disabled='true'])) {
      border-color: var(--color-border-emphasized);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-reaction-bar__pill { transition-duration: 0s; }
  }
}
</style>
