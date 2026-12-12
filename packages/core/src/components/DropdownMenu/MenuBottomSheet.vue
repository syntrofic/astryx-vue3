<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, nextTick, onBeforeUnmount, shallowRef, watch, type FunctionalComponent} from 'vue';
import {BottomSheet} from '../BottomSheet';
import {Button} from '../Button';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {resolveAnchor} from '../Layer';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/DropdownMenu/DropdownMenu.generated';
import type {DropdownMenuItemData, DropdownMenuOption} from './DropdownMenu.types';
import {MenuBottomSheetActionList} from './lazyMenuBottomSheet';

registerEnglishFallback(english);
defineOptions({inheritAttrs: false});
const props = defineProps<{
  open: boolean;
  label: string;
  items?: DropdownMenuOption[];
  finalFocusRef?: {current: HTMLElement | null};
  focusFirst?: boolean;
  headingClasses?: {header: string; root: string; view: string};
}>();
const emit = defineEmits<{openChange: [open: boolean]}>();

const t = useComponentTranslator();
const rendered = shallowRef(props.open);
const sheet = shallowRef<InstanceType<typeof BottomSheet> | null>(null);
const content = shallowRef<HTMLElement | null>(null);
const heading = shallowRef<HTMLElement | null>(null);
const path = shallowRef<{item: DropdownMenuItemData; title?: string}[]>([]);
const current = computed(() => path.value.at(-1)?.item);
const title = computed(() => path.value.at(-1)?.title ?? props.label);
const HeadingContent: FunctionalComponent = () => current.value?.label ?? title.value;
const items = computed(() => current.value?.items ?? props.items);
let cancelFocus: (() => void) | undefined;

function setHeading(value: unknown): void {
  heading.value = resolveAnchor(value);
}

function focusAfterRender(target: 'heading' | 'first'): void {
  cancelFocus?.();
  let cancelled = false;
  let cancelFrame: (() => void) | undefined;
  let observer: MutationObserver | undefined;
  const cancel = () => {
    cancelled = true;
    cancelFrame?.();
    observer?.disconnect();
    if (cancelFocus === cancel) cancelFocus = undefined;
  };
  cancelFocus = cancel;
  void nextTick(() => {
    const box = content.value;
    const view = box?.ownerDocument.defaultView;
    if (cancelled || !props.open || !view || !box) {
      cancel();
      return;
    }
    const findTarget = () => target === 'heading'
        ? heading.value
        : box.querySelector<HTMLElement>('button:not(:disabled), a[href]');
    const focus = () => {
      cancelFrame = undefined;
      if (cancelled || !props.open || content.value !== box) {
        cancel();
        return;
      }
      const element = findTarget();
      if (element) {
        element.focus({preventScroll: true});
        cancel();
      } else if (!observer && target === 'first' && view.MutationObserver) {
        observer = new view.MutationObserver(() => {
          if (!cancelFrame && findTarget()) schedule();
        });
        observer.observe(box, {childList: true, subtree: true});
      }
    };
    const schedule = () => {
      if (typeof view.requestAnimationFrame === 'function') {
        const frame = view.requestAnimationFrame(focus);
        cancelFrame = () => view.cancelAnimationFrame(frame);
      } else {
        const timer = view.setTimeout(focus, 0);
        cancelFrame = () => view.clearTimeout(timer);
      }
    };
    schedule();
  });
}

function setPath(next: typeof path.value): void {
  path.value = next;
  focusAfterRender('heading');
}

function openSubmenu(item: DropdownMenuItemData, name: string | undefined): void {
  setPath([...path.value, {item, title: name}]);
}

function handleSelect(item: DropdownMenuItemData, event: MouseEvent): void {
  if (item.isDisabled) return;
  item.onClick?.(event);
  if (item.hasCloseOnSelect !== false) emit('openChange', false);
}

watch(() => props.open, open => {
  if (open) {
    rendered.value = true;
  } else {
    path.value = [];
    cancelFocus?.();
  }
}, {flush: 'sync', immediate: true});

watch([() => props.open, content], ([open, element]) => {
  if (open && element && props.focusFirst) focusAfterRender('first');
}, {flush: 'post'});

watch(() => props.open, (open, _previous, onCleanup) => {
  if (open || !rendered.value) return;
  const dialog = sheet.value?.dialogEl;
  const unmount = () => {
    if (!props.open) rendered.value = false;
  };
  if (dialog?.open) {
    dialog.addEventListener('close', unmount, {once: true});
    onCleanup(() => dialog.removeEventListener('close', unmount));
  } else {
    unmount();
  }
}, {flush: 'post'});

onBeforeUnmount(() => {
  cancelFocus?.();
});
</script>

<template>
  <BottomSheet
    v-if="rendered"
    ref="sheet"
    :is-open="open"
    :label="title"
    :final-focus-ref="finalFocusRef"
    height="hug"
    :padding="0"
    purpose="info"
    @open-change="emit('openChange', $event)">
    <div v-if="items !== undefined" ref="content" v-bind="$attrs">
      <div v-if="current" :class="headingClasses?.header ?? 'astryx-dropdown-menu__sheet-header'">
        <Button
          :label="t('@astryx.dropdownMenu.back')"
          variant="ghost"
          size="sm"
          is-icon-only
          @click="setPath(path.slice(0, -1))">
          <template #icon><Icon icon="chevronLeft" size="sm" class="astryx-dropdown-menu__sheet-chevron" /></template>
        </Button>
        <Heading :ref="setHeading" :level="3" :tabindex="-1" :class="headingClasses?.view ?? 'astryx-dropdown-menu__sheet-view-heading'">
          <HeadingContent />
        </Heading>
      </div>
      <Heading
        v-else
        :ref="setHeading"
        :level="3"
        :tabindex="-1"
        :class="[
          headingClasses?.view ?? 'astryx-dropdown-menu__sheet-view-heading',
          headingClasses?.root ?? 'astryx-dropdown-menu__sheet-root-heading',
          'astryx-dropdown-menu__sheet-heading-alone',
        ]">
        {{ title }}
      </Heading>
      <slot name="header" />
      <MenuBottomSheetActionList
        :items="items"
        @select="handleSelect"
        @open-submenu="openSubmenu" />
      <slot name="footer" />
    </div>
    <slot v-else />
  </BottomSheet>
</template>

<style>
@layer astryx-base {
  .astryx-dropdown-menu__sheet-chevron:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
}
</style>
