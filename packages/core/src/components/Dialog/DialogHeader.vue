<template>
  <div
    ref="rootEl"
    v-bind="rootAttrs"
    :class="rootClass"
    :style="rootStyle"
    :data-container="container"
    :data-divider="hasDivider ? 'true' : undefined">
    <div class="astryx-dialog-header__wrapper">
      <div
        class="astryx-dialog-header"
        :class="{'astryx-dialog-header--end-block-comp': shouldCompensateEndBlock && (hasEndContent || hasOpenChange)}">
        <div
          v-if="hasStartContent"
          class="astryx-dialog-header-start-content astryx-dialog-header__actions astryx-dialog-header__start-slot">
          <slot name="start-content"><RenderContent :value="startContent" /></slot>
        </div>
        <div class="astryx-dialog-header-title-block astryx-dialog-header__title-block">
          <Heading
            :id="titleId"
            :level="2"
            :tabindex="-1"
            :data-autofocus="shouldAutoFocus ? 'dialog-title' : undefined"
            :class="['astryx-dialog-header__title', {'astryx-dialog-header__title--focusable': true}]">
            <slot name="title"><RenderContent :value="title" /></slot>
          </Heading>
          <Text v-if="hasSubtitle" type="body" size="sm" color="secondary">
            <slot name="subtitle"><RenderContent :value="subtitle" /></slot>
          </Text>
        </div>
        <div
          v-if="hasEndContent || hasOpenChange"
          class="astryx-dialog-header-end-content astryx-dialog-header__actions astryx-dialog-header__end-slot"
          :class="{
            'astryx-dialog-header--end-block-comp': shouldCompensateEndBlock,
            'astryx-dialog-header--end-inline-comp': shouldCompensateEndInline,
          }">
          <slot name="end-content"><RenderContent :value="endContent" /></slot>
          <Button
            v-if="hasOpenChange"
            variant="ghost"
            :label="closeLabel"
            :tooltip="closeLabel"
            :is-icon-only="true"
            @click="handleClose">
            <template #icon>
              <Icon
                icon="close"
                color="inherit"
                size="sm"
                class="astryx-dialog-header-close-icon" />
            </template>
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/DialogHeader.tsx（322 行）

/**
 * @file DialogHeader.vue
 * @input title / subtitle / startContent / endContent / onOpenChange /
 *   endContentEdgeCompensation / hasDivider / xstyle / className / style
 * @output Dialog 头部：LayoutHeader 外壳 + `astryx-dialog-header` 行（标题块、
 *   可选 subtitle、start/end 槽、close 图标按钮）。标题是 level-2 Heading
 *   （tabindex=-1、`data-autofocus="dialog-title"`），Dialog 打开后聚焦它并
 *   用它作默认 aria-labelledby。
 * @position Dialog 子组件；同时供 AlertDialog 之外的组合用法（Layout header 槽）。
 *
 * 官方 DOM 复刻说明：官方内部用 `Layout/LayoutHeader`（尚未移植），Vue 版在本
 * 组件内复刻其 SSR 结构（`.astryx-layout-header` > 内部包裹 > 内容），因此
 * parity:dom 的标签层级与官方一致。`data-container="dialog"` 由 Dialog 注入的
 * LayoutContainerContext 提供（独立使用时不出该属性，与官方一致）。
 *
 * i18n：close 按钮 label/tooltip 走共享 translator（`@astryx.dialog.close`，英文兜底
 * 由 `generated-english/Dialog/DialogHeader` 注册），与官方一致。
 * Button 的 `tooltip` 走 Tooltip 子系统（sibling 模式），SSR 的惰性 `<template>`
 * 标记与官方 useTooltip 同形。
 */

import {computed, useTemplateRef, onBeforeUnmount, onMounted, useAttrs, useSlots, type CSSProperties, type FunctionalComponent} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {Button} from '../Button';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {Text} from '../Text';
import {useLayoutContainer} from '../Layout';
import {useDialogContext} from './Dialog.context';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Dialog/DialogHeader.generated';
import type {DialogContent, DialogHeaderProps} from './Dialog.types';

defineOptions({name: 'AstryxDialogHeader', inheritAttrs: false});

const props = withDefaults(defineProps<DialogHeaderProps>(), {
  endContentEdgeCompensation: undefined,
  hasDivider: false,
});

const attrs = useAttrs();
const slots = useSlots();
const RenderContent: FunctionalComponent<{value?: DialogContent}> = ({value}) => value;
registerEnglishFallback(english);
const t = useComponentTranslator();
const closeLabel = computed(() => t('@astryx.dialog.close'));

const dialogContext = useDialogContext();
const container = useLayoutContainer();

const hasOpenChange = computed(() => typeof props.onOpenChange === 'function');
const shouldAutoFocus = computed(() => dialogContext?.isInline !== true);
const titleId = computed(() => dialogContext?.titleId);

function isRenderable(value: unknown): boolean {
  return value != null && value !== false && value !== '' && typeof value !== 'boolean';
}

const hasSubtitle = computed(() => slots.subtitle != null || isRenderable(props.subtitle));
const hasStartContent = computed(
  () => slots['start-content'] != null || isRenderable(props.startContent),
);
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);

const shouldCompensateEndBlock = computed(() =>
  props.endContentEdgeCompensation == null
    ? hasOpenChange.value
    : props.endContentEdgeCompensation === 'block' ||
      props.endContentEdgeCompensation === 'all',
);
const shouldCompensateEndInline = computed(() =>
  props.endContentEdgeCompensation == null
    ? hasOpenChange.value
    : props.endContentEdgeCompensation === 'inline' ||
      props.endContentEdgeCompensation === 'all',
);

// 标题挂载/卸载时把自己的 id 报给 Dialog（官方 callback ref + syncDefaultName）。
onMounted(() => {
  if (titleId.value == null) return;
  dialogContext?.syncDefaultName?.(true);
});
onBeforeUnmount(() => {
  if (titleId.value == null) return;
  dialogContext?.syncDefaultName?.(false);
});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

const rootClass = computed(() =>
  // Layout flush rules key off this marker (same as LayoutHeader). Without
  // it, content keeps inner-y top padding and the dialog is 16px too tall.
  cx(
    'astryx-layout__header-marker',
    themeProps('layout-header', {container: container.value ?? undefined}).class,
    props.className,
    callerClass.value,
  ),
);

/**
 * `style` / attrs style 在 Vue 里可以是字符串。对象经 `toStyle` 合并，字符串
 * 保持原样并入数组（Vue 的 style 绑定按数组顺序应用，后者覆盖前者）。
 */
function mergeStyleValues(
  ...inputs: (XStyle | string | undefined)[]
): string | CSSProperties | (string | CSSProperties)[] | undefined {
  const out: (string | CSSProperties)[] = [];
  let buffer: Record<string, unknown> | null = null;
  const flush = (): void => {
    if (buffer != null && Object.keys(buffer).length > 0) {
      out.push(buffer as CSSProperties);
    }
    buffer = null;
  };
  for (const input of inputs) {
    if (input == null) continue;
    if (typeof input === 'string') {
      flush();
      out.push(input);
      continue;
    }
    const merged = toStyle(input);
    if (merged != null) {
      buffer = {...(buffer ?? {}), ...merged};
    }
  }
  flush();
  if (out.length === 0) return undefined;
  if (out.length === 1) return out[0];
  return out;
}

const rootStyle = computed(() =>
  mergeStyleValues(props.xstyle as XStyle, props.style, callerStyle.value as string | CSSProperties | undefined),
);

const rootAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

function handleClose(): void {
  props.onOpenChange?.(false);
}
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 LayoutHeader 外壳（styles.header / styles.inner / divider） */
  .astryx-layout-header {
    flex-shrink: 0;
  }

  .astryx-layout-header[data-divider='true'] {
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }

  .astryx-dialog-header__wrapper {
    box-sizing: border-box;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-top: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    padding-bottom: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
  }

  /* 官方 DialogHeader styles.container */
  .astryx-dialog-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--spacing-3);
    --_dialog-header-title-offset: calc(var(--size-element-md) / 2 - var(--spacing-2) - var(--text-heading-2-size) * var(--text-heading-2-leading) / 2);
    --_dialog-header-end-offset: 0px;
    margin-block: min(var(--_dialog-header-title-offset), var(--_dialog-header-end-offset), 0px);
  }

  .astryx-dialog-header--end-block-comp {
    --_dialog-header-end-offset: calc(-1 * var(--spacing-2));
  }

  .astryx-dialog-header--end-inline-comp {
    margin-inline-end: calc(-1 * var(--spacing-2));
  }

  /* 官方 titleWrapper / titleFocusable / actions / startSlot / endSlot */
  .astryx-dialog-header-title-block {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0);
    flex: 1;
    min-width: 0;
    margin-block: calc(var(--_dialog-header-title-offset) - min(var(--_dialog-header-title-offset), var(--_dialog-header-end-offset), 0px));
  }

  .astryx-dialog-header__title--focusable {
    outline: none;
  }

  .astryx-dialog-header__actions {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex-shrink: 0;
  }

  .astryx-dialog-header__start-slot {
    margin-block: calc(0px - min(var(--_dialog-header-title-offset), var(--_dialog-header-end-offset), 0px));
  }

  .astryx-dialog-header__end-slot {
    margin-block: calc(var(--_dialog-header-end-offset) - min(var(--_dialog-header-title-offset), var(--_dialog-header-end-offset), 0px));
  }
}
</style>
