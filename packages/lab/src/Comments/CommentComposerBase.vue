<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, inject, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {createStaticSource} from '@syntrofic/core/Typeahead';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {ChatComposer, ChatComposerInput, ChatSendButton, type ChatComposerInputHandle, type ChatComposerTrigger} from '@syntrofic/core/Chat';
import {isElement, useAnnounce} from '@syntrofic/core/composables';
import {IconButton} from '@syntrofic/core/IconButton';
import {Icon} from '@syntrofic/core/Icon';
import {Popover} from '@syntrofic/core/Popover';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {EmojiPicker} from '../EmojiPicker';
import {commentIcon} from './icons';
import {threadLayerClass} from './threadLayer';
import {appendDraftBlock, appendDraftInline, imagesToMarkdown} from './utils';
import type {CommentAgentCommand, CommentComposerProps, CommentComposerContext, CommentComposerRenderProps} from './types';

const layerClass = inject(threadLayerClass, undefined);
const props = withDefaults(defineProps<CommentComposerProps & {
  context?: CommentComposerContext;
  contextLabel?: string;
  focusKey?: string;
  onCancel?: () => void;
  onActionPendingChange?: (pending: boolean) => void;
  renderComposer?: (props: CommentComposerRenderProps) => import('vue').VNodeChild;
}>(), {highlightColor: 'yellow', hasEmojiPicker: true});
const t = useTranslator();
const announce = useAnnounce();
const el = useTemplateRef<HTMLElement>('el');
const file = useTemplateRef<HTMLInputElement>('file');
const input = useTemplateRef<ChatComposerInputHandle>('input');
const pending = ref(false);
const picker = ref(false);
const error = ref<{message: string; label: string; retry: () => void}>();
const errorBanner = useTemplateRef<InstanceType<typeof Banner>>('errorBanner');
const shownError = computed(() => props.error ?? error.value);
const errorText = computed(() => typeof shownError.value === 'string' ? shownError.value : shownError.value?.message);
const busy = computed(() => props.isSubmitting || pending.value);
const placeholder = computed(() => props.placeholder ?? t('@astryx.commentComposer.placeholder'));
let latest = props.value;
let alive = true;
let reportedError: typeof shownError.value;

watch(() => props.value, value => { latest = value; }, {flush: 'sync'});
watch([input, () => props.focusKey], ([handle, key], previous) => {
  if (handle && key && (handle !== previous[0] || key !== previous[1])) handle.focus();
}, {flush: 'post'});
onBeforeUnmount(() => {
  alive = false;
  if (pending.value) props.onActionPendingChange?.(false);
});
function announceError() {
  const banner = errorBanner.value?.el;
  const message = errorText.value;
  if (!banner || !message) {
    reportedError = undefined;
    return;
  }
  if (reportedError === shownError.value) return;
  reportedError = shownError.value;
  if (!banner.parentElement?.closest('[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]')) {
    announce(message, 'assertive');
  }
}
onMounted(announceError);
watch([shownError, errorBanner], announceError, {flush: 'post'});

const Content = defineComponent({
  props: {kind: String},
  setup(content) { return () => content.kind === 'composer'
    ? props.renderComposer?.({
      value: props.value, onChange: update, onSubmit: submit, placeholder: placeholder.value,
      isSubmitting: props.isSubmitting ?? false, error: props.error, contextLabel: props.contextLabel,
      context: props.context ?? {kind: 'comment', anchor: props.anchor}, onCancel: props.onCancel,
    })
    : props.controls; },
});
function agentAvatar(agent: CommentAgentCommand, size: 'sm' | 'xsm') {
  return h(Avatar, {name: agent.name, src: agent.logoUrl, size, shape: 'rounded', tooltip: false});
}
const triggers = computed(() => {
  const existing = [...(props.triggers ?? [])];
  const items = (props.agentCommands ?? []).map(agent => ({
    id: agent.command, label: '/' + agent.command, auxiliaryData: agent,
  }));
  if (!items.length) return existing;
  const trigger: ChatComposerTrigger = {
    character: '/',
    searchSource: createStaticSource(items, {
      keywords: item => [item.auxiliaryData.command, item.auxiliaryData.name],
    }),
    menuLabel: t('@astryx.commentComposer.agents'),
    emptySearchText: t('@astryx.commentComposer.noAgents'),
    renderItem(item) {
      const agent = item.auxiliaryData as CommentAgentCommand;
      return h(HStack, {gap: 2, align: 'center'}, () => [
        agentAvatar(agent, 'sm'),
        h(VStack, {gap: 0.5}, () => [
          h(Text, {weight: 'semibold'}, () =>
            t('@astryx.commentComposer.agentCommandUsage', {command: agent.command})),
          h(Text, {type: 'supporting', color: 'secondary'}, () =>
            t('@astryx.commentComposer.agentCommandSummary', {name: agent.name, description: agent.description})),
        ]),
      ]);
    },
    onSelect(item) {
      const agent = item.auxiliaryData as CommentAgentCommand;
      return {label: agent.name, value: '/' + agent.command, variant: 'info', icon: agentAvatar(agent, 'xsm')};
    },
  };
  return [...existing, trigger];
});

function update(next: string) { latest = next; props.onChange(next); }
function submit(value = latest) {
  if (busy.value || !value.trim()) return;
  input.value?.focus();
  props.onSubmit(value);
}
function focusInputFromBlankSpace(event: MouseEvent) {
  // A reply or edit press must not toggle the surrounding thread.
  if (props.context && props.context.kind !== 'comment') event.stopPropagation();
  const target = event.target;
  if (!isElement(target) || target.closest(
    'a[href], button, input, label, select, textarea, [contenteditable]:not([contenteditable="false"]), ' +
    '[role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="textbox"], [popover], [role="dialog"]',
  )) return;
  input.value?.focus();
}
function chooseImages() {
  if (!busy.value) file.value?.click();
}
async function upload(files: readonly File[]) {
  if (!props.onUploadImages || busy.value || files.length === 0) return;
  if (files.some(file => !file.type.startsWith('image/'))) {
    error.value = {message: t('@astryx.commentComposer.imagesOnly'), label: t('@astryx.commentComposer.chooseImages'),
      retry: chooseImages};
    return;
  }
  error.value = undefined;
  pending.value = true;
  props.onActionPendingChange?.(true);
  try {
    const block = imagesToMarkdown(await props.onUploadImages(files), t('@astryx.commentComposer.imageAlt'));
    if (alive && block) update(appendDraftBlock(latest, block));
  } catch {
    if (alive) error.value = {message: t('@astryx.commentComposer.uploadFailed'), label: t('@astryx.comments.retry'),
      retry: () => void upload(files)};
  } finally {
    if (alive) {
      pending.value = false;
      props.onActionPendingChange?.(false);
    }
  }
}
function chooseFile(event: Event) {
  const node = event.currentTarget as HTMLInputElement;
  const files = Array.from(node.files ?? []);
  node.value = '';
  void upload(files);
}
function pickEmoji(emoji: string) {
  if (busy.value) return;
  update(appendDraftInline(latest, emoji));
  picker.value = false;
  input.value?.focus();
}
defineExpose({el, focus: () => input.value?.focus(), getEditableElement: () => input.value?.getEditableElement?.()});
</script>

<template>
  <div ref="el" v-bind="themeProps('comment-composer')" :class="className" :style="[xstyle, style]"
    :aria-busy="busy || undefined" @click="focusInputFromBlankSpace">
    <div v-if="context?.kind === 'edit' && contextLabel" class="astryx-comment-composer__controls">
      {{ contextLabel }}
      <Button v-if="onCancel" :label="t('@astryx.commentComposer.cancel')" variant="ghost" size="sm"
        :is-disabled="busy" :onClick="onCancel" />
    </div>
    <Content v-if="renderComposer" kind="composer" />
    <template v-else>
      <Banner v-if="errorText" ref="errorBanner" status="error" container="card"
        :title="errorText" data-composer-error="banner">
        <template v-if="props.error != null ? onRetry : error?.retry" #end-content>
          <Button variant="ghost" size="sm"
            :label="props.error != null ? t('@astryx.comments.retry') : error?.label ?? ''"
            :onClick="() => { input?.focus(); (props.error != null ? onRetry : error?.retry)?.(); }" />
        </template>
      </Banner>
      <ChatComposer :value="value" :onChange="update" :onSubmit="submit" :placeholder="placeholder" density="compact" elevation="none">
        <template #input>
          <blockquote v-if="anchor" class="astryx-comment-composer__quote" data-composer-anchor="quote"
            :style="{borderInlineStartColor: `var(--color-border-${highlightColor})`}">
            {{ anchor.quote }}
            <IconButton v-if="onAnchorDismiss" :label="t('@astryx.commentComposer.removeQuote')" variant="ghost"
              size="sm" :icon="h(Icon, {icon: 'close'})" :onClick="onAnchorDismiss" />
          </blockquote>
          <ChatComposerInput ref="input" :value="value" :onChange="update" :onSubmit="submit" :label="label ?? placeholder"
            :placeholder="placeholder" :triggers="triggers" :max-rows="6" :has-history="false" :paste-as-token="false"
            :onFiles="onUploadImages ? upload : undefined" />
        </template>
        <template #footer-actions>
          <div class="astryx-comment-composer__controls">
            <template v-if="onUploadImages">
              <input ref="file" type="file" accept="image/*" multiple hidden @change="chooseFile" />
              <IconButton :label="t('@astryx.commentComposer.attachImages')" :tooltip="t('@astryx.commentComposer.attachImages')"
                variant="ghost" size="sm" :icon="commentIcon('attach')" :is-disabled="busy" :onClick="chooseImages" />
            </template>
            <Popover v-if="hasEmojiPicker" :is-open="picker" :class-name="layerClass" @open-change="open => { picker = open; }" placement="above" alignment="start"
              :label="t('@astryx.commentComposer.addEmoji')" :width="350" :padding="0">
              <IconButton :label="t('@astryx.commentComposer.addEmoji')" :tooltip="t('@astryx.commentComposer.addEmoji')"
                variant="ghost" size="sm" :icon="commentIcon('emoji')" :is-disabled="busy" />
              <template #content><EmojiPicker v-if="picker" :onSelect="pickEmoji" /></template>
            </Popover>
            <Content kind="controls" />
          </div>
        </template>
        <template #send-button>
          <ChatSendButton size="sm" :is-disabled="value.trim() === ''" :onSend="() => submit()" />
        </template>
      </ChatComposer>
    </template>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-comment-composer { display: flex; flex-direction: column; gap: var(--spacing-2); width: 100%; }
  .astryx-comment-composer__controls { display: flex; align-items: center; gap: var(--spacing-1); min-width: 0; }
  .astryx-comment-composer__quote { display: flex; align-items: center; justify-content: space-between; overflow-wrap: anywhere;
    margin: 0; padding: var(--spacing-2); border-inline-start: 2px solid; background: var(--color-background-muted); }
}
</style>
