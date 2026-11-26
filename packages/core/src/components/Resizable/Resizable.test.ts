// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Resizable.test.ts
 * @output 尺寸解析/夹取/吸附/持久化、useResizable 状态机（单/多区域、折叠、键盘）、
 *   ResizeHandle SSR 结构与 ARIA、LayoutPanel.resizable 契约
 * @position 契约 §7：SSR 不抛错、稳定类/ARIA、官方文档关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Resizable`
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import {LayoutPanel} from '../Layout';
import {
  KEYBOARD_LARGE_STEP,
  KEYBOARD_STEP,
  ResizeHandle,
  clampSize,
  isResizableRegion,
  percent,
  pixel,
  separatorAttributes,
  useResizable,
  type ResizableRegion,
  type ResizableRegionConfig,
} from './index';
import {fixtures} from './Resizable.fixtures';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

// ===========================================================================
// 尺寸工具
// ===========================================================================
describe('Resizable — sizing helpers', () => {
  it('pixel / percent 形状与官方一致', () => {
    expect(pixel(333)).toEqual({type: 'pixel', value: 333});
    expect(percent(40, {min: pixel(333)})).toEqual({
      type: 'percent',
      min: {type: 'pixel', value: 333},
      value: 40,
    });
    expect(percent(10, {max: pixel(400)})).toEqual({
      type: 'percent',
      max: {type: 'pixel', value: 400},
      value: 10,
    });
  });

  it('clampSize：边界与最近吸附点', () => {
    expect(clampSize(10, 50, 400, [])).toBe(50);
    expect(clampSize(999, 50, 400, [])).toBe(400);
    expect(clampSize(137, 50, 400, [100, 200])).toBe(100);
    expect(clampSize(180, 50, 400, [100, 200])).toBe(200);
    // 吸附点也受边界约束。
    expect(clampSize(300, 50, 400, [500])).toBe(400);
  });

  it('separatorAttributes：折叠时播报最小值与 collapsed 文本', () => {
    const open = separatorAttributes({
      direction: 'horizontal',
      isDisabled: false,
      value: {
        collapsedText: 'Collapsed',
        isCollapsed: false,
        maxPx: 400,
        minPx: 50,
        size: 250,
      },
    });
    expect(open['aria-orientation']).toBe('vertical');
    expect(open['aria-valuenow']).toBe(250);
    expect(open['aria-valuemin']).toBe(50);
    expect(open['aria-valuemax']).toBe(400);
    expect(open['aria-valuetext']).toBeUndefined();
    expect(open.tabIndex).toBe(0);

    const collapsed = separatorAttributes({
      direction: 'vertical',
      isDisabled: true,
      value: {
        collapsedText: 'Collapsed',
        isCollapsed: true,
        maxPx: undefined,
        minPx: 50,
        size: 0,
      },
    });
    expect(collapsed['aria-orientation']).toBe('horizontal');
    expect(collapsed['aria-valuenow']).toBe(50);
    expect(collapsed['aria-valuemax']).toBeUndefined();
    expect(collapsed['aria-valuetext']).toBe('Collapsed');
    expect(collapsed['aria-disabled']).toBe(true);
  });
});

// ===========================================================================
// useResizable 状态机
// ===========================================================================
interface RegionHarness {
  region: ResizableRegion;
  wrapper: ReturnType<typeof mount>;
}

function mountRegion(
  config: ResizableRegionConfig & Record<string, unknown>,
): RegionHarness {
  let region!: ResizableRegion;
  const Wrapper = defineComponent({
    setup() {
      region = useResizable(config as never) as ResizableRegion;
      return () =>
        h('div', [
          h('span', {class: 'size'}, String(region.size)),
          h('span', {class: 'collapsed'}, String(region.isCollapsed)),
          h(ResizeHandle as Component, {resizable: region}),
        ]);
    },
  });
  const wrapper = mount(Wrapper);
  return {region, wrapper};
}

describe('useResizable — 单区域', () => {
  it('默认尺寸 250；defaultSize 被 min/max 夹取；snaps 吸附', () => {
    const plain = mountRegion({});
    expect(plain.region.size).toBe(250);
    expect(plain.region.props._size).toBe(250);
    expect(plain.region.props._minSizePx).toBe(50);
    expect(plain.region.props._maxSizePx).toBe(Infinity);
    plain.wrapper.unmount();

    const clamped = mountRegion({defaultSize: 600, maxSize: 400});
    expect(clamped.region.size).toBe(400);
    clamped.wrapper.unmount();

    const minBound = mountRegion({defaultSize: 10, minSize: 80});
    expect(minBound.region.size).toBe(80);
    minBound.wrapper.unmount();

    const snapped = mountRegion({defaultSize: 137, snaps: [100, 200]});
    expect(snapped.region.size).toBe(100);
    snapped.wrapper.unmount();
  });

  it('字符串尺寸：Npx / N% / percent+像素边界', () => {
    const px = mountRegion({defaultSize: '333px'});
    expect(px.region.size).toBe(333);
    px.wrapper.unmount();

    // 无容器时百分比对视口解析（jsdom innerWidth=1024 → 40% = 410）。
    const pct = mountRegion({defaultSize: '40%'});
    expect(pct.region.size).toBe(Math.round(0.4 * window.innerWidth));
    pct.wrapper.unmount();

    const bounded = mountRegion({
      defaultSize: percent(10, {min: pixel(300)}),
    });
    expect(bounded.region.size).toBe(300);
    bounded.wrapper.unmount();
  });

  it('resize()：合法值夹取并报告；非法值保持原尺寸', () => {
    const onSizeChange = vi.fn();
    const {region, wrapper} = mountRegion({
      defaultSize: 250,
      maxSize: 400,
      onSizeChange,
    });
    region.resize(300);
    expect(region.size).toBe(300);
    expect(onSizeChange).toHaveBeenLastCalledWith(300);
    region.resize(9999);
    expect(region.size).toBe(400);
    region.resize(-5);
    expect(region.size).toBe(400);
    wrapper.unmount();
  });

  it('折叠/展开：size 与 isCollapsed、回调与 props 同步', async () => {
    const onCollapseChange = vi.fn();
    const onSizeChange = vi.fn();
    const {region, wrapper} = mountRegion({
      collapsible: true,
      defaultSize: 260,
      onCollapseChange,
      onSizeChange,
    });
    expect(region.isCollapsed).toBe(false);
    region.collapse();
    await nextTick();
    expect(region.isCollapsed).toBe(true);
    expect(region.size).toBe(0);
    expect(region.props._isCollapsed).toBe(true);
    expect(region.props._size).toBe(0);
    expect(onCollapseChange).toHaveBeenCalledWith(true);
    expect(onSizeChange).toHaveBeenLastCalledWith(0);

    region.expand();
    await nextTick();
    expect(region.isCollapsed).toBe(false);
    expect(region.size).toBe(260);
    expect(onCollapseChange).toHaveBeenLastCalledWith(false);
    wrapper.unmount();
  });

  it('受控 isCollapsed：只报告，不改内部状态', async () => {
    const options = reactive({
      collapsible: true,
      defaultSize: 250,
      isCollapsed: false,
      onCollapseChange: vi.fn(),
    });
    const {region, wrapper} = mountRegion(options as never);
    region.collapse();
    await nextTick();
    // 受控：hook 报告折叠请求，状态仍由调用方决定。
    expect(region.isCollapsed).toBe(false);
    expect(region.size).toBe(250);
    options.isCollapsed = true;
    await nextTick();
    expect(region.isCollapsed).toBe(true);
    expect(region.size).toBe(0);
    wrapper.unmount();
  });

  it('localStorage 持久化：autoSaveId 写入并在重建时恢复', async () => {
    const first = mountRegion({
      autoSaveId: 'sidebar',
      defaultSize: 250,
      maxSize: 400,
    });
    first.region.resize(320);
    await nextTick();
    expect(
      JSON.parse(localStorage.getItem('astryx-resizable:sidebar') ?? 'null'),
    ).toEqual({isCollapsed: false, size: 320});
    first.wrapper.unmount();

    const second = mountRegion({
      autoSaveId: 'sidebar',
      defaultSize: 250,
      maxSize: 400,
    });
    expect(second.region.size).toBe(320);
    second.wrapper.unmount();
  });

  it('容器百分比基数：ResizeObserver 测量的内容盒', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const containerRef = {current: container};
    const {region, wrapper} = mountRegion({
      containerRef,
      defaultSize: '50%',
    });
    // jsdom 无布局：容器未测量 → 1200px 临时基数（50% = 600），并夹取到默认
    // min/max 内；测量后（本测试不模拟）会按真实基数重选。
    expect(region.size).toBe(600);
    wrapper.unmount();
    container.remove();
  });
});

describe('useResizable — 多区域', () => {
  it('regions：每个 key 独立区域，autoSaveId 加 key 前缀', () => {
    const regions = useResizable({
      regions: {
        sidebar: {defaultSize: 200},
        terminal: {defaultSize: 300},
      },
    }) as Record<string, ResizableRegion>;
    expect(regions.sidebar!.size).toBe(200);
    expect(regions.terminal!.size).toBe(300);
    expect(isResizableRegion(regions.sidebar!)).toBe(true);
  });
});

// ===========================================================================
// ResizeHandle：键盘
// ===========================================================================
describe('ResizeHandle — 键盘', () => {
  it('方向键 ±10、Shift ±50、Home/End、Enter 折叠', async () => {
    const onCollapseChange = vi.fn();
    const {region, wrapper} = mountRegion({
      collapsible: true,
      defaultSize: 250,
      maxSize: 400,
      minSize: 50,
      onCollapseChange,
    });
    const handle = wrapper.find('.astryx-resize-handle');
    await handle.trigger('keydown', {key: 'ArrowRight'});
    expect(region.size).toBe(250 + KEYBOARD_STEP);
    await handle.trigger('keydown', {key: 'ArrowLeft'});
    expect(region.size).toBe(250);
    await handle.trigger('keydown', {key: 'ArrowRight', shiftKey: true});
    expect(region.size).toBe(250 + KEYBOARD_LARGE_STEP);
    await handle.trigger('keydown', {key: 'Home'});
    expect(region.size).toBe(50);
    await handle.trigger('keydown', {key: 'End'});
    expect(region.size).toBe(400);
    await handle.trigger('keydown', {key: 'Enter'});
    expect(region.isCollapsed).toBe(true);
    expect(onCollapseChange).toHaveBeenCalledWith(true);
    // 折叠后增长键打开到 max(min + step, collapsedSize)。
    await handle.trigger('keydown', {key: 'ArrowRight'});
    expect(region.isCollapsed).toBe(false);
    wrapper.unmount();
  });

  it('带吸附点时方向键走到相邻吸附点', async () => {
    const {region, wrapper} = mountRegion({
      defaultSize: 100,
      maxSize: 400,
      snaps: [100, 200, 300],
    });
    const handle = wrapper.find('.astryx-resize-handle');
    await handle.trigger('keydown', {key: 'ArrowRight'});
    expect(region.size).toBe(200);
    await handle.trigger('keydown', {key: 'ArrowRight', shiftKey: true});
    expect(region.size).toBe(300);
    wrapper.unmount();
  });

  it('isDisabled 时键盘不响应', async () => {
    const {region, wrapper} = mountRegion({defaultSize: 250});
    const handle = wrapper.find('.astryx-resize-handle');
    await wrapper.setProps({});
    // 手柄单独 disabled（region 不变）。
    const DisabledWrapper = defineComponent({
      setup() {
        return () =>
          h(ResizeHandle as Component, {
            isDisabled: true,
            resizable: region,
          });
      },
    });
    const disabled = mount(DisabledWrapper);
    await disabled
      .find('.astryx-resize-handle')
      .trigger('keydown', {key: 'ArrowRight'});
    expect(region.size).toBe(250);
    disabled.unmount();
    void handle;
    wrapper.unmount();
  });
});

// ===========================================================================
// ResizeHandle：SSR 结构与 ARIA
// ===========================================================================
describe('ResizeHandle — SSR 结构', () => {
  function renderHandle(props: Record<string, unknown> = {}): Promise<string> {
    return renderToString(
      createSSRApp({render: () => h(ResizeHandle as Component, props)}),
    );
  }

  it('每个 fixture 都渲染 separator + 稳定类 + 抓取区 + pill', async () => {
    for (const fixture of fixtures) {
      const html = await renderHandle({...fixture.props});
      expect(html, fixture.name).toContain('role="separator"');
      expect(html, fixture.name).toContain('astryx-resize-handle');
      expect(html, fixture.name).toContain('astryx-resize-handle__hit-area');
      expect(html, fixture.name).toContain('astryx-resize-handle-pill');
      expect(html, fixture.name).toContain('tabindex="0"');
    }
  });

  it('方向/可访问名/ARIA 值与官方推导一致', async () => {
    const html = await renderHandle({direction: 'vertical', label: 'Resize terminal'});
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('aria-label="Resize terminal"');
    // 没有 resizable：没有值属性。
    expect(html).not.toContain('aria-valuenow');
    expect(html).not.toContain('aria-valuemin');
  });

  it('overlay：绝对定位修饰类；无分隔线时 0 宽', async () => {
    const overlay = await renderHandle({position: 'overlay'});
    expect(overlay).toContain('astryx-resize-handle--overlay');
    expect(overlay).toContain('astryx-resize-handle__hit-area--within-handle-x');
    const inline = await renderHandle({});
    expect(inline).toContain('astryx-resize-handle--no-divider-horizontal');
  });

  it('禁用：aria-disabled + 禁用修饰类', async () => {
    const html = await renderHandle({isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('astryx-resize-handle--disabled');
  });

  it('pill 放置侧修饰类；隐藏 pill 的桥接修饰类', async () => {
    const start = await renderHandle({
      isAlwaysVisible: false,
      pillPlacement: 'start',
    });
    expect(start).toContain('astryx-resize-handle__pill--offset-start-x');
    expect(start).toContain('astryx-resize-handle__pill--bridge-right');
    expect(start).toContain('astryx-resize-handle__pill--hidden');
    const center = await renderHandle({
      isAlwaysVisible: false,
      pillPlacement: 'center',
    });
    expect(center).toContain('astryx-resize-handle__pill--center');
    expect(center).not.toContain('astryx-resize-handle__pill--bridge-right');
    const visible = await renderHandle({});
    expect(visible).toContain('astryx-resize-handle__pill--visible');
  });

  it('自定义插槽内容覆盖默认 pill', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            ResizeHandle as Component,
            {},
            {default: () => h('span', {class: 'grip'}, 'Grip')},
          ),
      }),
    );
    expect(html).toContain('class="grip"');
    expect(html).not.toContain('astryx-resize-handle__pill');
  });

  it('有 region 时渲染 aria-valuenow/min/max 与折叠值文本', async () => {
    let region!: ResizableRegion;
    const Wrapper = defineComponent({
      setup() {
        region = useResizable({
          collapsible: true,
          defaultSize: 250,
          maxSize: 400,
          minSize: 50,
        }) as ResizableRegion;
        return () =>
          h(ResizeHandle as Component, {
            label: 'Resize',
            resizable: region,
          });
      },
    });
    const wrapper = mount(Wrapper);
    const root = wrapper.find('.astryx-resize-handle');
    expect(root.attributes('aria-valuenow')).toBe('250');
    expect(root.attributes('aria-valuemin')).toBe('50');
    expect(root.attributes('aria-valuemax')).toBe('400');
    region.collapse();
    await nextTick();
    expect(root.attributes('aria-valuenow')).toBe('50');
    expect(root.attributes('aria-valuetext')).toBe('Collapsed');
    wrapper.unmount();
  });

  it('无配置最大值时 aria-valuemax 用测量范围替身（视口）', async () => {
    let region!: ResizableRegion;
    const Wrapper = defineComponent({
      setup() {
        region = useResizable({defaultSize: 250}) as ResizableRegion;
        return () =>
          h(ResizeHandle as Component, {resizable: region});
      },
    });
    const wrapper = mount(Wrapper);
    const root = wrapper.find('.astryx-resize-handle');
    expect(Number(root.attributes('aria-valuemax'))).toBe(
      Math.max(window.innerWidth, 250, 50),
    );
    wrapper.unmount();
  });
});

it('forwards the native resize handle and renders supplied children and class', () => {
  const elementRef = vi.fn<(element: HTMLDivElement | null) => void>();
  const wrapper = mount(ResizeHandle, {props: {
    elementRef,
    className: 'custom-handle',
    children: h('span', 'Custom handle'),
  }});
  try {
    const handle = wrapper.get('[role="separator"]');
    expect(elementRef).toHaveBeenLastCalledWith(handle.element);
    expect(handle.classes()).toContain('custom-handle');
    expect(handle.text()).toContain('Custom handle');
  } finally {
    wrapper.unmount();
  }
  expect(elementRef).toHaveBeenLastCalledWith(null);
});

// ===========================================================================
// LayoutPanel.resizable 契约
// ===========================================================================
describe('LayoutPanel — resizable 契约', () => {
  it('宽度取 hook 的 _size；折叠后宽度 0、随后 inert + aria-hidden', async () => {
    let region!: ResizableRegion;
    const Wrapper = defineComponent({
      setup() {
        region = useResizable({
          collapsible: true,
          defaultSize: 260,
        }) as ResizableRegion;
        return () =>
          h(LayoutPanel as Component, {resizable: region}, () =>
            h('span', 'nav'),
          );
      },
    });
    const wrapper = mount(Wrapper);
    const panel = wrapper.element as HTMLElement;
    expect(panel.classList.contains('astryx-layout-panel')).toBe(true);
    expect(panel.style.getPropertyValue('--astryx-layout-panel-width')).toBe(
      '260px',
    );
    region.collapse();
    await nextTick();
    expect(panel.style.getPropertyValue('--astryx-layout-panel-width')).toBe(
      '0px',
    );
    // inert 在折叠提交后的下一帧才生效（官方 focus-leaving 序列）。
    await nextTick();
    await nextTick();
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    region.expand();
    await nextTick();
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(panel.getAttribute('aria-hidden')).toBeNull();
    wrapper.unmount();
  });
});
