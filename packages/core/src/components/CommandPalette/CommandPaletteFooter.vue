<template>
  <div ref="rootEl" v-bind="rootAttrs">
    <slot>
      <template v-if="hasPropChildren"><FooterPropContent /></template>
      <template v-else>
        <span class="astryx-command-palette-footer__hint">
          <Kbd keys="up" /><Kbd keys="down" />{{ t('@astryx.commandPalette.footer.navigate') }}
        </span>
        <span class="astryx-command-palette-footer__hint">
          <Kbd keys="enter" />{{ t('@astryx.commandPalette.footer.select') }}
        </span>
        <span class="astryx-command-palette-footer__hint">
          <Kbd keys="escape" />{{ t('@astryx.commandPalette.footer.close') }}
        </span>
      </template>
    </slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteFooter.tsx（132 行）

/**
 * @file CommandPaletteFooter.vue
 * @input children（默认插槽 / prop）、xstyle、className、style + 透传 attrs
 * @output 命令面板底部：稳定类 `.astryx-command-palette-footer`；无 children
 *   时渲染 Kbd 键盘提示（Navigate / Select / Close）
 * @position 子组件；传给 CommandPalette 的 `footer` 槽。
 *
 * DOM（与官方逐字符一致）：默认提示是三个 `<span class=hint>`，每个内含
 * Kbd 键帽 + 文案；自定义 children 直接替换默认提示（继承 footer 字体）。
 */

import {computed, ref, useAttrs, useSlots, type CSSProperties,
  defineComponent,
  type VNodeChild,
} from 'vue';
import {Kbd} from '../Kbd';
import {cx, themeProps, toStyle} from '../../utils';
import {isRenderableValue} from '../../utils/isRenderable';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CommandPalette/CommandPaletteFooter.generated';
import type {CommandPaletteFooterProps} from './CommandPalette.types';

registerEnglishFallback(english);

defineOptions({name: 'CommandPaletteFooter', inheritAttrs: false});

const t = useComponentTranslator();
const props = defineProps<CommandPaletteFooterProps>();
const attrs = useAttrs();
const slots = useSlots();

const rootEl = ref<HTMLDivElement | null>(null);
defineExpose({el: rootEl});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const rootAttrs = computed<Record<string, unknown>>(() => {
  const theme = themeProps('command-palette-footer');
  return {
    ...theme,
    ...restAttrs.value,
    class: cx(theme.class, props.className, callerClass.value),
    style: toStyle(props.xstyle, props.style, callerStyle.value),
  };
});

/**
 * 自定义 footer 内容优先：`children` prop 回退（插槽在前）。
 * 官方 `{children ?? <hints/>}`：prop 非 nullish 即替换默认快捷键提示。
 */
const FooterPropContent = defineComponent({
  setup: () => () => props.children as VNodeChild,
});
const hasSlot = computed(() => slots.default != null);
const hasPropChildren = computed(
  () => !hasSlot.value && isRenderableValue(props.children),
);
</script>

<style>
@layer astryx-base {
  /* 官方 styles.footer（逐条翻译；font 继承给自定义 children） */
  .astryx-command-palette-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-4);
    padding-inline: var(--spacing-4);
    padding-block: var(--spacing-2);
    flex-shrink: 0;
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  /* 官方 styles.hint（逐条翻译；内部类仅 `__` 形式，不参与 L2 契约） */
  .astryx-command-palette-footer__hint {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }
}
</style>
