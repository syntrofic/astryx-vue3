<template>
  <Dialog
    ref="dialog"
    :element-ref="elementRef"
    v-bind="forwardedAttrs"
    :is-open="isPresented"
    :is-inline="isInline"
    :width="resolvedWidth"
    purpose="form"
    :role="isInline ? 'group' : 'alertdialog'"
    :aria-labelledby="titleId"
    :aria-describedby="descriptionId"
    :class="dialogClass"
    :xstyle="xstyle"
    :style="style"
    @open-change="handleOpenChange"
    :data-testid="testId">
    <Layout>
      <template #content>
        <!-- data-container：官方 LayoutContent 从 Dialog 的 container context 输出该属性；
             我们的 LayoutContent 尚未输出 → 在消费点显式补上（DOM 契约）。 -->
        <LayoutContent data-container="dialog">
          <h2 :id="titleId" class="astryx-alert-dialog-title">
            <slot name="title">{{ title }}</slot>
          </h2>
          <span :id="descriptionId" class="astryx-alert-dialog-description">
            <slot name="description">{{ description }}</slot>
          </span>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter data-container="dialog">
          <Stack
            ref="actions"
            :direction="isSmallScreen ? 'vertical' : 'horizontal'"
            :gap="2"
            :h-align="isSmallScreen ? 'stretch' : 'end'"
            :wrap="isSmallScreen ? 'nowrap' : 'wrap'"
            :class="isTracking ? 'astryx-alert-dialog__tracking-row' : undefined">
            <ActionPressScope>
              <template v-if="isSmallScreen">
                <Button
                  key="action"
                  :variant="actionVariant"
                  :label="actionLabel"
                  :is-loading="isActionLoading"
                  class="astryx-alert-dialog__action astryx-alert-dialog__action--stacked"
                  @click="handleAction" />
                <Button
                  key="cancel"
                  variant="ghost"
                  :label="cancelLabel"
                  data-autofocus="true"
                  class="astryx-alert-dialog__action astryx-alert-dialog__action--stacked"
                  @click="handleCancel" />
              </template>
              <template v-else>
                <Button
                  key="cancel"
                  variant="ghost"
                  :label="cancelLabel"
                  data-autofocus="true"
                  class="astryx-alert-dialog__action"
                  @click="handleCancel" />
                <Button
                  key="action"
                  :variant="actionVariant"
                  :label="actionLabel"
                  :is-loading="isActionLoading"
                  class="astryx-alert-dialog__action"
                  @click="handleAction" />
              </template>
            </ActionPressScope>
          </Stack>
        </LayoutFooter>
      </template>
    </Layout>
  </Dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AlertDialog/AlertDialog.tsx（364 行）

/**
 * @file AlertDialog.vue
 * @input isOpen / isInline / title / description / cancelLabel / actionLabel /
 *   actionVariant / isActionLoading / onAction / width / xstyle / className /
 *   style + title/description 插槽
 * @output 组合 Dialog 的告警确认框：role=alertdialog（内联路径 role=group）、
 *   aria-labelledby/aria-describedby 内部连线、ghost Cancel + 动作按钮、
 *   初始焦点钉在 Cancel（`data-autofocus`）、Escape=cancel、遮罩点击不关闭。
 * @position Tier 4 遮罩层；官方内部用 Dialog + Layout + Stack + Button。
 *
 * 触摸呈现下，动作由共享按压跟踪器绘制，弹窗完成退出动画后再释放模态。
 */

import {computed, defineComponent, provide, useAttrs, useTemplateRef} from 'vue';
import {useMediaQuery} from '../../composables';
import {useActionGroupTracking} from '../../composables/useActionGroupTracking';
import {GROUP_PRESS_POINTERS} from '../../composables/useGroupPressTracking';
import {PressGroupContext} from '../../composables/pressGroupContext';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/AlertDialog/AlertDialog.generated';
import {alertController} from '../../motion/uikit/alert';
import {useLayerId} from '../Layer';
import {Button} from '../Button';
import {Stack} from '../Stack';
import Dialog from '../Dialog/Dialog.vue';
import {Layout, LayoutContent, LayoutFooter} from '../Layout';
import type {AlertDialogProps} from './AlertDialog.types';
import {useAlertMotion} from './useAlertMotion';

registerEnglishFallback(english);

defineOptions({name: 'AstryxAlertDialog', inheritAttrs: false});

const props = withDefaults(defineProps<AlertDialogProps>(), {
  isInline: false,
  actionVariant: 'destructive',
  isActionLoading: false,
  width: undefined,
});

const attrs = useAttrs();
const testId = computed(() => (props as typeof props & {dataTestid?: string}).dataTestid);
const forwardedAttrs = computed<Record<string, unknown>>(() => {
  const {
    class: _class,
    style: _style,
    xstyle: _xstyle,
    role: _role,
    'aria-labelledby': _labelledby,
    'aria-describedby': _describedby,
    'aria-modal': _modal,
    ...rest
  } = attrs as Record<string, unknown>;
  return rest;
});

const titleId = useLayerId();
const descriptionId = useLayerId();
const t = useComponentTranslator();
const cancelLabel = computed(() => props.cancelLabel ?? t('@astryx.alertDialog.cancel'));

// 官方 SMALL_SCREEN_QUERY = '(max-width: 640px)'；isSmallScreen 决定按钮堆叠与顺序。
const isSmallScreen = useMediaQuery('(max-width: 640px)');
const touch = useTouchPresentation();

const resolvedWidth = computed(() => {
  if (props.width != null) return props.width;
  return touch.value.isTouch && touch.value.isCompact ? 320 : 400;
});

const dialog = useTemplateRef<InstanceType<typeof Dialog>>('dialog');
const actions = useTemplateRef<{el: HTMLElement | null}>('actions');
const isDriving = computed(() => !props.isInline && touch.value.isTouch);
const {isPresented, isLeaving} = useAlertMotion(
  () => props.isOpen,
  () => isDriving.value,
  () => dialog.value?.isOpen() ? dialog.value.el : null,
);

const isTracking = computed(() => props.isOpen && isDriving.value);
const pointers = computed(() => isTracking.value ? GROUP_PRESS_POINTERS : null);
useActionGroupTracking(() => actions.value?.el ?? null, () => ({
  itemSelector: 'button',
  highlightOnsetMs: alertController.actions.highlightOnsetMs,
  highlightExpansion: alertController.actions.highlightExpansion,
  pointerTypes: GROUP_PRESS_POINTERS,
  isEnabled: isTracking.value,
}));

const ActionPressScope = defineComponent({
  setup(_props, {slots}) {
    provide(PressGroupContext, pointers);
    return () => slots.default?.();
  },
});

const dialogClass = computed(() =>
  [
    'astryx-alert-dialog',
    props.className,
    attrs.class as string | undefined,
    isDriving.value && 'astryx-alert-dialog--touch-motion',
  ]
    .filter(Boolean)
    .join(' '),
);

function handleOpenChange(next: boolean): void {
  if (!isLeaving.value) props.onOpenChange?.(next);
}

function handleCancel(): void {
  props.onOpenChange?.(false);
}

function handleAction(): void {
  props.onAction?.();
}
defineExpose({el: computed(() => dialog.value?.el ?? null)});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.trackingRow：动作行允许双指缩放、不接收平移 */
  .astryx-alert-dialog__tracking-row {
    touch-action: pinch-zoom;
  }

  /* 官方 styles.touchMotion：触摸运动由动画器驱动，主题入场 keyframes 不播 */
  .astryx-dialog.astryx-dialog--open.astryx-alert-dialog--touch-motion {
    animation-name: none;
  }

  .astryx-alert-dialog--touch-motion::backdrop {
    will-change: var(--astryx-motion-will-change-backdrop, auto);
  }

  /* 官方 styles.action / stackedAction（通过内部类落在 Button 根上） */
  .astryx-alert-dialog__action {
    max-width: 100%;
    min-width: 0;
  }

  .astryx-alert-dialog__action--stacked {
    width: 100%;
  }

  /* 官方标题/描述：只带自己的主题目标 + Text 的排版声明（不借用 Heading/Text 组件） */
  .astryx-alert-dialog-title {
    color: var(--color-text-primary);
    font-size: var(--text-heading-2-size);
    line-height: var(--text-heading-2-leading);
    font-weight: var(--text-heading-2-weight);
    display: block;
    overflow-wrap: var(--_astryx-text-overflow-wrap, break-word);
  }

  .astryx-alert-dialog-description {
    color: var(--color-text-secondary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--text-body-weight);
    display: inline;
    overflow-wrap: var(--_astryx-text-overflow-wrap, break-word);
  }
}
</style>
