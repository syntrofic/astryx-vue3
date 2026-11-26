<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref, useSlots, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {useTranslator} from '@syntrofic/core/i18n';
import {useDialogContext} from '@syntrofic/core/internal/dialog-context';
import {LayoutHeader} from '@syntrofic/core/Layout';
import {Heading} from '@syntrofic/core/Text';
import {MediaTheme} from '@syntrofic/core/theme';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import type {DialogHeroHeaderProps} from './DialogHeroHeader.types';

const props = withDefaults(defineProps<DialogHeroHeaderProps>(), {
  hasDivider: undefined,
  startContent: undefined,
});
const slots = useSlots();
const dialog = useDialogContext();
const t = useTranslator();
const layout = ref<InstanceType<typeof LayoutHeader> | null>(null);
const shouldFocus = computed(() => dialog?.isInline === false && !props.isTitleHidden);
const closeLabel = computed(() => t('@astryx.dialog.close'));
const closeIcon = () => h(Icon, {icon: 'close', color: 'inherit'});
const Media = () => props.media;

const headingSelector = 'h1, h2, h3, h4, h5, h6, [role="heading"]';
let customSlot: HTMLElement | null = null;
let heading: HTMLElement | null = null;
let observer: MutationObserver | undefined;
const owned = new Map<string, string>();

function releaseHeading() {
  for (const [name, value] of owned) {
    if (heading?.getAttribute(name) === value) heading.removeAttribute(name);
  }
  owned.clear();
  heading = null;
}

function syncHeading() {
  const next = customSlot?.querySelector<HTMLElement>(headingSelector) ??
    (customSlot?.firstElementChild as HTMLElement | null | undefined) ?? null;
  const changed = heading !== next;
  if (changed) {
    releaseHeading();
    heading = next;
  }
  if (heading) {
    const attrs = {
      id: dialog?.titleId,
      tabindex: shouldFocus.value ? '-1' : undefined,
      'data-autofocus': shouldFocus.value ? 'dialog-title' : undefined,
    };
    for (const [name, value] of Object.entries(attrs)) {
      const previous = owned.get(name);
      const current = heading.getAttribute(name);
      if (previous !== undefined && current !== previous) owned.delete(name);
      if (previous === current && value === undefined) {
        heading.removeAttribute(name);
        owned.delete(name);
      } else if (value !== undefined && (current === null || previous === current && current !== value)) {
        heading.setAttribute(name, value);
        owned.set(name, value);
      }
    }
  }
  if (changed) dialog?.syncDefaultName?.();
}

function attachTitle(value: unknown) {
  const next = value as HTMLElement | null;
  if (customSlot === next) return;
  observer?.disconnect();
  customSlot = next;
  syncHeading();
  const Observer = next?.ownerDocument.defaultView?.MutationObserver;
  if (next && Observer) {
    observer = new Observer(syncHeading);
    observer.observe(next, {childList: true, subtree: true});
  }
}
onMounted(() => dialog?.syncDefaultName?.());
onUpdated(() => {
  syncHeading();
  dialog?.syncDefaultName?.();
});
watch(shouldFocus, syncHeading, {flush: 'post'});
onBeforeUnmount(() => {
  observer?.disconnect();
  releaseHeading();
  dialog?.syncDefaultName?.(false);
});

const TitleRow = defineComponent({
  setup() {
    return () => h('div', {class: 'astryx-dialog-hero-header__title-row'}, [
      slots.start || props.startContent != null && typeof props.startContent !== 'boolean'
        ? h('div', {class: 'astryx-dialog-hero-header__start'}, slots.start?.() ?? [props.startContent])
        : null,
      !slots.title && typeof props.title === 'string'
        ? h(Heading, {id: dialog?.titleId, tabindex: shouldFocus.value ? -1 : undefined,
          'data-autofocus': shouldFocus.value ? 'dialog-title' : undefined, level: 2,
          maxLines: props.maxLines, class: 'astryx-dialog-hero-header__heading'},
        {default: () => props.title as string})
        : h('div', {ref: attachTitle, class: 'astryx-dialog-hero-header__custom-title'}, slots.title?.() ?? [props.title]),
    ]);
  },
});

defineExpose({el: computed(() => layout.value?.el ?? null)});
</script>

<template>
  <LayoutHeader ref="layout" :has-divider="hasDivider" :xstyle="xstyle" :class="className" :style="style">
    <div class="astryx-dialog-hero-header__media">
      <slot name="media"><Media /></slot>
      <MediaTheme v-if="onOpenChange" :mode="mediaMode ?? 'off'">
        <Button variant="ghost" :label="closeLabel" :tooltip="closeLabel" :icon="closeIcon()" is-icon-only
          class="astryx-dialog-hero-header__close" @click="onOpenChange?.(false)" />
      </MediaTheme>
    </div>
    <VisuallyHidden v-if="isTitleHidden" as="div"><TitleRow /></VisuallyHidden>
    <TitleRow v-else />
  </LayoutHeader>
</template>

<style>
@layer astryx-base {
  .astryx-dialog-hero-header__media {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    margin-block-start: calc(-1 * var(--container-padding-block-start, 0px));
  }
  .astryx-button.astryx-dialog-hero-header__close {
    position: absolute;
    inset-block-start: var(--spacing-2);
    inset-inline-end: var(--spacing-2);
    z-index: 1;
  }
  .astryx-dialog-hero-header__title-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-3);
    margin-block-start: var(--spacing-4);
  }
  .astryx-dialog-hero-header__start { display: flex; align-items: center; flex-shrink: 0; }
  .astryx-dialog-hero-header__heading { min-width: 0; outline: none; }
  .astryx-dialog-hero-header__custom-title { min-width: 0; }
}
</style>
