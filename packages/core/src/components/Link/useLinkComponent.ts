// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/useLinkComponent.ts

/**
 * @file useLinkComponent.ts
 * @output useLinkComponent —— 解析 as → LinkProvider → 原生 <a>，并在交接前
 *   校验 href/to 目的地（被拒则渲染无目的地的 inert anchor，不调用 router）
 * @position 原生与自定义链接的共享边界。
 */

import {computed, defineComponent, h, unref, type Component, type ComputedRef, type MaybeRef} from 'vue';
import {injectLinkContext} from './LinkContext';
import {isSafeDestination} from './safeUrl';
import type {LinkComponentType} from './Link.types';

/**
 * 包一层 SafeLink：`href` / `to` 任一被拒则整体交接失败（不传 undefined，
 * 也不回退到另一个目的地），与官方 `createSafeLink` 一致。
 * 自定义组件收到 `to = to ?? href`；原生 'a' 不收到 `to`。
 */
function createSafeLink(component: LinkComponentType): Component {
  const name =
    typeof component === 'string'
      ? component
      : (component.name ?? 'Component');
  return defineComponent({
    name: `SafeLink(${name})`,
    inheritAttrs: false,
    props: {
      href: {default: undefined},
      to: {default: undefined},
    },
    setup(props, {attrs, slots}) {
      return () => {
        if (
          !isSafeDestination(props.href) ||
          !isSafeDestination(props.to)
        ) {
          return h('a', {...attrs}, slots.default?.());
        }
        if (component === 'a') {
          return h('a', {...attrs, href: props.href}, slots.default?.());
        }
        const destination = {...attrs, href: props.href, to: props.to ?? props.href};
        if (typeof component === 'string') {
          return h(component, destination, slots.default?.());
        }
        // 组件用函数插槽，避免 Vue 的 non-function slot 警告。
        return h(component, destination, slots.default);
      };
    },
  });
}

/**
 * Resolve `as`, then LinkProvider, then a native anchor. Both destination props
 * are checked before rendering; accepted structured values retain identity.
 * Custom components receive `to={href}` unless an explicit `to` is supplied.
 *
 * Vue 版返回 computed 组件（官方返回 useMemo 缓存的组件）。
 *
 * @example
 * ```ts
 * const LinkComponent = useLinkComponent(as);
 * // <component :is="LinkComponent" href="/docs">Documentation</component>
 * ```
 */
export function useLinkComponent(
  as?: MaybeRef<LinkComponentType | undefined>,
): ComputedRef<LinkComponentType> {
  const ctx = injectLinkContext();
  const resolved = computed<LinkComponentType>(
    () => unref(as) ?? ctx.value?.component ?? 'a',
  );
  return computed(() => createSafeLink(resolved.value));
}
