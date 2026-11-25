// Copyright (c) Meta Platforms, Inc. and affiliates.
// SizeContext 测试：Provider 级联 / fallback / 嵌套覆盖 / 显式覆盖 / SSR 安全 / 响应式。

import {describe, expect, it} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  inject,
  nextTick,
  ref,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {
  SizeContext,
  SizeProvider,
  provideSize,
  useSize,
  type ElementSize,
} from './SizeContext';

/** 探针：把解析结果渲染成 `data-resolved`，便于断言与检查无额外 DOM。 */
function makeProbe(size?: () => ElementSize | undefined, defaultSize?: ElementSize) {
  return defineComponent({
    name: 'SizeProbe',
    setup() {
      const resolved = useSize(size, defaultSize);
      return () =>
        h('span', {'data-resolved': resolved.value}, [
          h('i', {class: 'probe-child'}, 'x'),
        ]);
    },
  });
}

async function renderSsr(node: unknown): Promise<string> {
  const app = createSSRApp({render: () => node as never});
  return renderToString(app);
}

function resolvedOf(html: string): string | null {
  const match = /data-resolved="([^"]*)"/.exec(html);
  return match?.[1] ?? null;
}

describe('SizeContext / useSize', () => {
  it('无 Provider 且无显式 size 时回退到组件默认值（官方默认 md）', async () => {
    const html = await renderSsr(h(makeProbe()));
    expect(resolvedOf(html)).toBe('md');
  });

  it('显式 size 优先于上下文与默认值', async () => {
    const html = await renderSsr(
      h(SizeProvider, {value: 'lg'}, {
        default: () => h(makeProbe(() => 'sm')),
      }),
    );
    expect(resolvedOf(html)).toBe('sm');
  });

  it('Provider 把默认尺寸级联给后代（无显式 size）', async () => {
    const html = await renderSsr(
      h(SizeProvider, {value: 'lg'}, {default: () => h(makeProbe())}),
    );
    expect(resolvedOf(html)).toBe('lg');
  });

  it('嵌套 Provider 取最近的一层（内层覆盖外层）', async () => {
    const html = await renderSsr(
      h(SizeProvider, {value: 'lg'}, {
        default: () =>
          h(SizeProvider, {value: 'sm'}, {default: () => h(makeProbe())}),
      }),
    );
    expect(resolvedOf(html)).toBe('sm');
  });

  it('内层 Provider 传 null 时覆盖外层，回退到默认值', async () => {
    // 官方 value=null 表示「没有容器提供尺寸」：最近一层是 null → 用默认值。
    const html = await renderSsr(
      h(SizeProvider, {value: 'lg'}, {
        default: () =>
          h(SizeProvider, {value: null}, {default: () => h(makeProbe())}),
      }),
    );
    expect(resolvedOf(html)).toBe('md');
  });

  it('自定义 defaultSize 作为兜底（官方第二参数）', async () => {
    const html = await renderSsr(h(makeProbe(undefined, 'sm')));
    expect(resolvedOf(html)).toBe('sm');
  });

  it('Provider 不产出 DOM：SSR 输出与子内容一致', async () => {
    const withProvider = await renderSsr(
      h(SizeProvider, {value: 'md'}, {default: () => h(makeProbe())}),
    );
    // 只有探针本身（+ 其子元素），没有额外包裹元素。
    // SSR 会为官方 Provider 的插槽补 fragment 注释标记（不是 DOM 元素）。
    expect(withProvider.replace(/<!--[^>]*-->/g, '')).toBe(
      '<span data-resolved="md"><i class="probe-child">x</i></span>',
    );
  });
});

describe('SizeContext / provideSize（Vue 增补形态）', () => {
  it('setup 内 provideSize(ref) 级联，并随 ref 变化响应', async () => {
    const size = ref<ElementSize | null>('sm');
    const Parent = defineComponent({
      setup() {
        provideSize(size);
        return () => h(makeProbe());
      },
    });
    const wrapper = mount(Parent as Component);
    expect(wrapper.get('span').attributes('data-resolved')).toBe('sm');

    size.value = 'lg';
    await nextTick();
    expect(wrapper.get('span').attributes('data-resolved')).toBe('lg');
  });

  it('SizeProvider 的 value prop 变化时后代立即更新', async () => {
    const Probe = makeProbe();
    const Host = defineComponent({
      props: {value: {type: String, default: 'sm'}},
      setup(props) {
        return () =>
          h(SizeProvider, {value: props.value as ElementSize}, {
            default: () => h(Probe),
          });
      },
    });
    const wrapper = mount(Host as Component, {props: {value: 'sm'}});
    expect(wrapper.get('span').attributes('data-resolved')).toBe('sm');

    await wrapper.setProps({value: 'lg'});
    expect(wrapper.get('span').attributes('data-resolved')).toBe('lg');
  });

  it('未提供 Provider 时注入默认值为 null；提供的值可被直接 inject 读取', () => {
    let seen: unknown = 'unset';
    const InjectProbe = defineComponent({
      setup() {
        seen = inject(SizeContext, null);
        return () => h('span');
      },
    });
    mount(InjectProbe as Component);
    expect(seen).toBeNull();

    const Provided = defineComponent({
      setup() {
        provideSize(ref<ElementSize | null>('lg'));
        return () => h(InjectProbe);
      },
    });
    mount(Provided as Component);
    expect((seen as {value?: unknown}).value ?? seen).toBe('lg');
  });
});
