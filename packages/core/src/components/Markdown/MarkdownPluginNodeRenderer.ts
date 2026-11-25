// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/plugin-renderer/MarkdownPluginNodeRenderer.tsx
// （155 行）。React → Vue 映射：
// - 官方函数组件 `MarkdownPluginNodeRenderer({plugins, node})` → Vue `defineComponent`，
//   props 同名同义，渲染结果无自有元素（返回插件 renderer 的输出）；
// - 官方 class error boundary → Vue `onErrorCaptured` 边界（捕获子渲染错误、上报
//   `reportMarkdownPluginFailure`、渲染 fallback，并在 node/renderer 变化时复位）；
// - Vue Suspense provides the pending fallback while returned components resolve.
// 官方 `renderMarkdownPluginNode` / `MarkdownPluginBoundary` 为 @internal 但同文件导出，
// 这里一并导出，供 Markdown 的 semantic fence 渲染路径复用。

/**
 * @file MarkdownPluginNodeRenderer.ts
 * @input 解析该节点时使用的插件列表 + 一个扩展节点
 * @output `MarkdownPluginNodeRenderer` 组件、`renderMarkdownPluginNode`、
 *   `MarkdownPluginBoundary` 与 `MarkdownPluginNodeRendererProps`
 * @position 官方 `@astryxdesign/core/Markdown/plugin-renderer` 子路径的 Vue 等价物；
 *   渲染结果与 `Markdown` 内的插件节点渲染路径完全一致。
 */

import {
  defineComponent,
  Fragment,
  Suspense,
  h,
  isVNode,
  onErrorCaptured,
  ref,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue';
import {
  getMarkdownExtensionRenderer,
  markdownExtensionText,
  prepareMarkdownPlugins,
  reportMarkdownPluginFailure,
  type MarkdownExtensionNode,
  type MarkdownExtensionRenderer,
  type MarkdownPluginEntry,
  type PreparedMarkdownPlugins,
} from './Markdown.pluginProtocol';

/**
 * @internal 官方 `MarkdownPluginBoundary`：包住插件 renderer 的输出，渲染抛错时
 * 显示 fallback 并上报一次 render 失败；`resetKey`（节点）/`resetRenderer`
 * （renderer.render）变化时清除失败状态重试。
 */
export const MarkdownPluginBoundary = defineComponent({
  name: 'MarkdownPluginBoundary',
  props: {
    pluginName: {type: String, required: true},
    resetKey: {
      type: Object as PropType<MarkdownExtensionNode>,
      default: undefined,
    },
    resetRenderer: {
      type: Function as PropType<
        MarkdownExtensionRenderer<MarkdownExtensionNode>['render']
      >,
      default: undefined,
    },
  },
  setup(props, {slots}) {
    const failed = ref(false);
    onErrorCaptured(error => {
      if (!failed.value) {
        failed.value = true;
        reportMarkdownPluginFailure(props.pluginName, 'render', error);
      }
      // 阻止继续向上冒泡：本边界已用 fallback 接管。
      return false;
    });
    watch(
      () => [props.resetKey, props.resetRenderer] as const,
      () => {
        failed.value = false;
      },
    );
    return () =>
      failed.value ? (slots.fallback?.() ?? null) : (slots.default?.() ?? null);
  },
});

/**
 * @internal 按 `Markdown` 的同一路径渲染一个扩展节点：没有 renderer 时返回
 * `fallback`；renderer 调用抛错时上报并返回 `fallback`；否则把输出放进错误边界
 * （失败时以 `fallback` 兜底）。
 */
export function renderMarkdownPluginNode<Fallback>(
  plugins: PreparedMarkdownPlugins | undefined,
  node: MarkdownExtensionNode,
  fallback: Fallback,
  key?: string | number,
  fallbackOnEmpty = false,
): Fallback | VNodeChild {
  const renderer = getMarkdownExtensionRenderer(plugins, node);
  if (renderer == null) {
    return fallback as Fallback;
  }
  let rendered: VNodeChild;
  try {
    rendered = renderer.render({node}) as VNodeChild;
  } catch (error) {
    reportMarkdownPluginFailure(node.plugin, 'render', error);
    return fallback as Fallback;
  }
  if (fallbackOnEmpty && (rendered == null || typeof rendered === 'boolean')) {
    return fallback;
  }
  return h(
    MarkdownPluginBoundary,
    {
      key,
      pluginName: node.plugin,
      resetKey: node,
      resetRenderer: renderer.render,
    },
    {
      default: () => h(Suspense, {timeout: 0}, {
        // A stable Fragment root hides component replacements from Vue Suspense.
        default: () => isVNode(rendered) ? rendered : h(Fragment, null, [rendered]),
        fallback: () => h(Fragment, null, [fallback as VNodeChild]),
      }),
      fallback: () => fallback as VNodeChild,
    },
  ) as VNodeChild;
}

export interface MarkdownPluginNodeRendererProps {
  /** The plugins the node was parsed with, as passed to `Markdown`. */
  readonly plugins: ReadonlyArray<MarkdownPluginEntry>;
  /** One extension node from a parse with those plugins. */
  readonly node: MarkdownExtensionNode;
}

/**
 * Renders one parsed extension node exactly as `Markdown` renders it, with no
 * element of its own. When no plugin renders the node, it shows the node's
 * source, or its plugin's text projection for a node with no source.
 */
export const MarkdownPluginNodeRenderer = defineComponent({
  name: 'MarkdownPluginNodeRenderer',
  inheritAttrs: false,
  props: {
    plugins: {
      type: Array as PropType<ReadonlyArray<MarkdownPluginEntry>>,
      required: true,
    },
    node: {
      type: Object as PropType<MarkdownExtensionNode>,
      required: true,
    },
  },
  setup(props) {
    let preparedFor: ReadonlyArray<MarkdownPluginEntry> | undefined;
    let prepared: PreparedMarkdownPlugins | undefined;
    const prepare = () => {
      if (props.plugins === preparedFor) {
        return prepared;
      }
      preparedFor = props.plugins;
      try {
        prepared = prepareMarkdownPlugins(props.plugins);
      } catch (error) {
        reportMarkdownPluginFailure('configuration', 'transform', error);
        prepared = undefined;
      }
      return prepared;
    };
    return () => {
      const resolved = prepare();
      const node = props.node;
      return renderMarkdownPluginNode(
        resolved,
        node,
        node.source ?? markdownExtensionText(resolved, node),
      ) as VNodeChild;
    };
  },
});

export default MarkdownPluginNodeRenderer;
