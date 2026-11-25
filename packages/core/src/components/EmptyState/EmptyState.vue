<template>
  <RenderContent v-slot="content">
    <div ref="rootEl" v-bind="mergeProps(rootProps, $attrs)">
      <div v-if="content.icon !== undefined" aria-hidden="true">
        <EmptyStateContent :value="content.icon" />
      </div>
      <div ref="textGroupEl" class="astryx-empty-state__text-group">
        <component :is="headingTag" v-bind="titleProps">
          {{ props.title }}
        </component>
        <div v-if="hasDescription" v-bind="descriptionProps">
          {{ props.description }}
        </div>
      </div>
      <div v-if="content.actions !== undefined" class="astryx-empty-state__actions">
        <EmptyStateContent :value="content.actions" />
      </div>
    </div>
  </RenderContent>
</template>

<script setup lang="ts">
import {computed, defineComponent, mergeProps, useSlots, useTemplateRef} from 'vue';
import type {CSSProperties, VNodeChild} from 'vue';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import {resolveRenderableSlot} from '../../utils/renderableSlot';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import type {EmptyStateProps} from './EmptyState.types';

/**
 * EmptyState — 内容区域的空状态占位（图标/插图 + 标题 + 可选描述 + 可选操作）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/EmptyState/EmptyState.tsx`（214 行）。
 *
 * DOM 契约（与官方逐字符一致）：
 * ```html
 * <div class="astryx-empty-state" [data-variant="compact"]>
 *   <div aria-hidden="true"><slot name="icon" /></div>                       <!-- 仅当提供 icon 槽 -->
 *   <div class="…text-group（内部类）">
 *     <h3 class="astryx-empty-state-title" [data-variant="compact"]>标题</h3>
 *     <div class="astryx-empty-state-description" [data-variant]>描述</div>   <!-- 仅当有 description -->
 *   </div>
 *   <div class="…actions（内部类）"><slot name="actions" /></div>              <!-- 仅当提供 actions 槽 -->
 * </div>
 * ```
 * - 根元素 `themeProps('empty-state', {variant})`：`data-variant` 只在 compact 时输出；
 * - 标题/描述是主题目标（稳定类 `astryx-empty-state-title` / `-description`），
 *   同样只在 compact 时输出 `data-variant`；
 * - 官方 `AnnounceRenderedText`（客户端岛）在服务端只渲染那个 `div`；Vue 版用
 *   `useAnnounce` 等价实现「内容出现/变化时礼貌播报一次，首屏渲染不播报
 *   （spec:AST-086）」。
 */
defineOptions({name: 'EmptyState', inheritAttrs: false});

const props = withDefaults(defineProps<EmptyStateProps>(), {
  description: undefined,
  headingLevel: 3,
  isCompact: false,
  xstyle: undefined,
});

const slots = useSlots();
const textGroupEl = useTemplateRef<HTMLElement>('textGroupEl');

const EmptyStateContent = defineComponent({
  props: ['value'],
  setup: props => () => props.value as VNodeChild,
});

function resolveContent() {
  return {
    icon: resolveRenderableSlot(slots.icon) ?? (isRenderable(props.icon) ? props.icon : undefined),
    actions: resolveRenderableSlot(slots.actions) ?? (isRenderable(props.actions) ? props.actions : undefined),
  };
}

const RenderContent = defineComponent({
  setup: (_, {slots}) => () => slots.default?.(resolveContent())[0],
});

/**
 * 官方 `isRenderable(description)`：null / undefined / boolean / `''` 都视为空。
 * `description` 类型是 string，因此只需要再排除空串。
 */
const hasDescription = computed(() => isRenderable(props.description));

/** 官方 `HeadingTag = \`h${headingLevel}\``。 */
const headingTag = computed(() => `h${props.headingLevel}`);

/** 官方 `themeProps('empty-state', {variant: isCompact ? 'compact' : null})`。 */
const compactVariant = computed(() => (props.isCompact ? 'compact' : null));

/** `xstyle` 合并进根元素内联样式（ADR-5）；无 xstyle 时不输出 style 属性。 */
const rootStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.xstyle),
);

const rootProps = computed(() => {
  const {class: themeClass, ...theme} = themeProps('empty-state', {variant: compactVariant.value});
  const className = cx(themeClass, props.className);
  const style = rootStyle.value;
  return style ? {...theme, class: className, style} : {...theme, class: className};
});

const titleProps = computed(() =>
  themeProps('empty-state-title', {variant: compactVariant.value}),
);

const descriptionProps = computed(() =>
  themeProps('empty-state-description', {variant: compactVariant.value}),
);

// ---------------------------------------------------------------------------
// AnnounceRenderedText 等价物（官方 hooks/AnnounceRenderedText.tsx +
// hooks/useAnnounceRenderedText.ts 的 skipFirstRender 分支）
// ---------------------------------------------------------------------------

useAnnounceRenderedText(textGroupEl, true, '', {skipFirstRender: true});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 stylex.create({container, containerCompact, title, titleCompact,
   * description, descriptionCompact, textGroup, actions, actionsCompact})。
   */
  .astryx-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: var(--spacing-4);
    padding-block: var(--spacing-8);
    padding-inline: var(--spacing-6);
  }

  .astryx-empty-state[data-variant='compact'] {
    gap: var(--spacing-2);
    padding-block: var(--spacing-4);
    padding-inline: var(--spacing-4);
  }

  .astryx-empty-state-title {
    margin: 0;
    font-family: inherit;
    font-size: var(--text-large-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-large-leading);
    color: var(--color-text-primary);
  }

  .astryx-empty-state-title[data-variant='compact'] {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
  }

  .astryx-empty-state-description {
    margin: 0;
    font-family: inherit;
    font-size: var(--text-body-size);
    font-weight: var(--font-weight-normal);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
  }

  .astryx-empty-state-description[data-variant='compact'] {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* 官方 textGroup（AnnounceRenderedText 的 div；无稳定类，用内部类）。 */
  .astryx-empty-state__text-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 360px;
  }

  /* 官方 actions（无稳定类，用内部类）。 */
  .astryx-empty-state__actions {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-2);
    margin-top: var(--spacing-1);
  }

  /* 官方 actionsCompact：紧凑变体纵向排列。 */
  .astryx-empty-state[data-variant='compact'] .astryx-empty-state__actions {
    flex-direction: column;
  }
}
</style>
