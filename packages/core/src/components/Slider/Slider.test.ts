// Copyright (c) Meta Platforms, Inc. and affiliates.
// Slider 测试：SSR 冒烟 + ARIA/DOM 契约 + 键盘 + 受控/非受控 + 指针拖动 + 样式契约。

/**
 * @file Slider.test.ts
 * @input Slider.vue
 * @output Slider 的验收用例（契约 §7）
 * @position `node_modules/.bin/vitest run packages/core/src/components/Slider/Slider.test.ts`
 *
 * 重点锁定（与官方源码逐条对应）：
 * - 单值 / 范围：`role="slider"`（范围双 thumb）、`role="group"`、aria-labelledby、
 *   aria-valuemin/max/now/valuetext（范围边界按 minStepsBetweenThumbs 收紧）；
 * - 受控 / 非受控：value + update:value、defaultValue（Vue 增补）；
 * - 键盘：方向键 / Home / End / PageUp / PageDown、RTL 箭头翻转、changeEnd；
 * - marks / 值 tooltip / 隐藏 input / 禁用 / 必填 / 状态 / 垂直；
 * - 值 tooltip 的无障碍描述与动态样式（内联变量形态）。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {nextTick} from 'vue';

import Slider from './Slider.vue';
import {fixtures} from './Slider.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Slider/Slider.vue'),
  'utf8',
);

/** 去掉 Vue SSR 的插槽/片段注释标记，便于断言。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

function sliderReferences(html: string, key = 'aria-describedby') {
  const root = document.createElement('div');
  root.innerHTML = html;
  const ids = root.querySelector('[role=slider]')!.getAttribute(key)!.split(' ');
  return ids.map(id => {
    const matches = [...root.querySelectorAll('[id]')].filter(el => el.id === id);
    if (id === 'external') return id;
    expect(matches).toHaveLength(1);
    return matches[0]!.textContent!.trim();
  });
}

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(Slider, props as never)});
  return stripComments(await renderToString(app));
}

/** 模拟元素尺寸（jsdom 的 getBoundingClientRect 全 0）。 */
function mockRect(
  element: HTMLElement,
  rect: {left: number; top: number; width: number; height: number},
): void {
  element.getBoundingClientRect = () =>
    ({
      ...rect,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      x: rect.left,
      y: rect.top,
      toJSON: () => ({}),
    }) as unknown as DOMRect;
}

async function keydown(
  wrapper: ReturnType<typeof mount>,
  key: string,
  index = 0,
): Promise<void> {
  const thumbs = wrapper.findAll('[role="slider"]');
  await thumbs[index]?.trigger('keydown', {key});
}

function emittedEvents(
  wrapper: ReturnType<typeof mount>,
  name: string,
): unknown[][] {
  return (wrapper.emitted(name) ?? []) as unknown[][];
}

describe('Slider — SSR 契约', () => {
  it('单值默认：稳定类 + data-orientation + role=slider + aria-valuemin/max/now', async () => {
    const html = await renderSsr({label: 'Volume', value: 50});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('Volume');
    expect(html).toContain('class="astryx-slider');
    expect(html).toContain('data-orientation="horizontal"');
    expect(html).toContain('class="astryx-slider-control');
    expect(html).toContain('class="astryx-slider-track');
    expect(html).toContain('class="astryx-slider-thumb');
    expect(html).toContain('role="slider"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('aria-valuenow="50"');
    expect(html).toContain('aria-orientation="horizontal"');
    // 单值 thumb 用 aria-labelledby 引用 Field 标签（标签 id 存在且连线）。
    expect(sliderReferences(html, 'aria-labelledby')).toEqual(['Volume']);
    // 值 tooltip（默认 valueDisplay=tooltip）：锚点 span + 惰性 <template> 哨兵。
    expect(html).toContain('astryx-slider__value-anchor');
    expect(html).toContain('--_slider-progress:0.5');
    expect(html).toContain('<template></template>');
    const root = document.createElement('div');
    root.innerHTML = html;
    const copy = root.querySelector<HTMLElement>('[data-astryx-tooltip-description]')!;
    expect(copy.hidden).toBe(true);
    expect(copy.id).toBe(root.querySelector('[role=slider]')?.getAttribute('aria-describedby'));
    expect(copy.textContent).toBe('50');
    expect(copy.id).toMatch(/-description$/);
  });

  it('单值：value 钳制到 [min, max]（aria-valuenow 与填充一致）', async () => {
    const over = await renderSsr({label: 'V', value: 250});
    expect(over).toContain('aria-valuenow="100"');
    expect(over).toContain('--_slider-progress:1');
    const under = await renderSsr({label: 'V', value: -20});
    expect(under).toContain('aria-valuenow="0"');
    expect(under).toContain('--_slider-progress:0');
  });

  it('范围：role=group + 双 thumb（aria-label Minimum/Maximum）+ 收紧的 ARIA 边界', async () => {
    const html = await renderSsr({label: 'Price', value: [20, 80]});
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Minimum value"');
    expect(html).toContain('aria-label="Maximum value"');
    expect(html).toContain('aria-valuenow="20"');
    expect(html).toContain('aria-valuenow="80"');
    // 低位 thumb 的 max 收到兄弟，高位 thumb 的 min 抬到兄弟。
    expect(html).toContain('aria-valuemax="80"');
    expect(html).toContain('aria-valuemin="20"');
    expect(html).toContain('--_slider-fill-start:0.2');
    expect(html).toContain('--_slider-fill-end:0.8');
    expect(html).toContain('<template></template>');
  });

  it('范围 + minStepsBetweenThumbs：ARIA 边界按步数收紧', async () => {
    const html = await renderSsr({
      label: 'Price',
      value: [20, 80],
      minStepsBetweenThumbs: 2,
    });
    // minGap = 2 * 1 = 2 → 低位 max = 78，高位 min = 22。
    expect(html).toContain('aria-valuemax="78"');
    expect(html).toContain('aria-valuemin="22"');
  });

  it('valueDisplay=none：没有值 tooltip（无锚点/哨兵/悬空 describedby）', async () => {
    const html = await renderSsr({label: 'V', value: 50, valueDisplay: 'none'});
    expect(html).not.toContain('astryx-slider__value-anchor');
    expect(html).not.toContain('<template></template>');
    expect(html).not.toContain('aria-describedby');
  });

  it('valueDisplay=text：文本值 + 无哨兵', async () => {
    const single = await renderSsr({label: 'V', value: 50, valueDisplay: 'text'});
    expect(single).toContain('astryx-slider__text-value');
    expect(single).toContain('>50</span>');
    const range = await renderSsr({
      label: 'P',
      value: [20, 80],
      valueDisplay: 'text',
    });
    expect(range).toContain('>20 – 80</span>');
  });

  it('禁用：data-disabled 三处 + aria-disabled + 不渲染隐藏 input', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      htmlName: 'volume',
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('astryx-slider__control--disabled');
    expect(html).toContain('astryx-slider__thumb--disabled');
    expect(html).not.toContain('type="hidden"');
    // 禁用的 thumb 仍保持 Tab 停靠点。
    expect(html).toContain('tabindex="0"');
  });

  it('disabledMessage：aria-describedby 指向禁用原因 tooltip 层；值 tooltip 被抑制', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      isDisabled: true,
      disabledMessage: 'Locked',
    });
    expect(sliderReferences(html)).toEqual(['Locked']);
    expect(html).not.toContain('astryx-slider__value-anchor');
    expect(html).toContain('<template></template>');
  });

  it('htmlName：隐藏 input 承载每个值（范围两个）', async () => {
    const single = await renderSsr({label: 'V', value: 42, htmlName: 'volume'});
    expect(single).toContain('<input type="hidden" name="volume" value="42">');
    const range = await renderSsr({
      label: 'P',
      value: [20, 80],
      htmlName: 'price',
    });
    expect(range).toMatch(
      /<input type="hidden" name="price" value="20">\s*<input type="hidden" name="price" value="80">/,
    );
  });

  it('formatValue：aria-valuetext 与展示文本都走格式化函数', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      valueDisplay: 'text',
      formatValue: (value: number) => `${value}%`,
    });
    expect(html).toContain('aria-valuetext="50%"');
    expect(html).toContain('>50%</span>');
  });

  it('marks：data-testid + data-mark-value + 内联位置；填充区间内的 mark 用填充色', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      marks: [
        {value: 0, label: 'Mute'},
        {value: 100, label: 'Max'},
      ],
    });
    expect(html).toContain('data-testid="slider-mark"');
    expect(html).toContain('data-mark-value="0"');
    expect(html).toContain('data-mark-value="100"');
    expect(html).toContain('inset-inline-start:calc(0% + 10px)');
    expect(html).toContain('inset-inline-start:calc(100% - 10px)');
    expect(html).toContain('data-testid="slider-mark-label"');
    expect(html).toContain('astryx-slider__mark--filled');
    // 有标签且水平 → 行留出标签空间。
    expect(html).toContain('astryx-slider__row--mark-labels');
  });

  it('垂直：data-orientation=vertical + rtlStyles.centerInline 的内联变量形态', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      orientation: 'vertical',
    });
    expect(html).toContain('data-orientation="vertical"');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('--x-transform:translate(-50%, 0px)');
    expect(html).toContain('astryx-slider__track--vertical');
  });

  it('status.error：aria-invalid + 状态消息 id 进入 describedby', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      status: {type: 'error', message: 'Too loud'},
    });
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('astryx-field-status');
    expect(sliderReferences(html)).toEqual(['Too loud', '50']);
  });

  it('isRequired：VisuallyHidden "Required" + 进入 describedby', async () => {
    const html = await renderSsr({label: 'V', value: 50, isRequired: true});
    expect(html).toContain('>Required</span>');
    expect(sliderReferences(html)).toEqual(['Required', '50']);
  });

  it('description：describedby 顺序为 description → tooltip', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      description: 'Helper',
    });
    expect(html).toContain('>Helper</span>');
    expect(sliderReferences(html)).toEqual(['Helper', '50']);
  });

  it('调用方 aria-labelledby：单值 thumb 上并到 label id 之后', async () => {
    const html = await renderSsr({
      label: 'V',
      value: 50,
      'aria-labelledby': 'external',
    });
    expect(sliderReferences(html, 'aria-labelledby')).toEqual(['V', 'external']);
  });

  it('data-testid / id 透传到单值 thumb（范围模式落到 group 容器）', async () => {
    const single = await renderSsr({
      label: 'V',
      value: 50,
      'data-testid': 'slider',
      id: 'control-id',
    });
    expect(single).toContain('data-testid="slider"');
    expect(single).toContain('id="control-id"');
    const range = await renderSsr({
      label: 'P',
      value: [20, 80],
      'data-testid': 'range-slider',
    });
    expect(range).toMatch(/data-testid="range-slider"[^>]*role="group"/);
  });

  it.each(fixtures.map(fixture => fixture.name))(
    'fixture "%s" 可 SSR 渲染',
    async name => {
      const fixture = fixtures.find(item => item.name === name);
      expect(fixture).toBeDefined();
      const html = await renderSsr(fixture?.props as unknown as Record<string, unknown>);
      expect(html).toContain('astryx-field');
      expect(html.length).toBeGreaterThan(0);
    },
  );
});

describe('Slider — 键盘', () => {
  it('方向键按 step 移动并触发 change / update:value / changeEnd', async () => {
    const wrapper = mount(Slider, {props: {label: 'V', value: 50}});
    await keydown(wrapper, 'ArrowRight');
    expect(emittedEvents(wrapper, 'change')).toEqual([[51]]);
    expect(emittedEvents(wrapper, 'update:value')).toEqual([[51]]);
    expect(emittedEvents(wrapper, 'changeEnd')).toEqual([[51]]);
    // 受控：prop 未变，按键始终从 prop 值出发（官方行为）。
    await keydown(wrapper, 'ArrowLeft');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([49]);
  });

  it('ArrowUp / ArrowDown / PageUp / PageDown', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50, step: 2},
    });
    await keydown(wrapper, 'ArrowUp');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([52]);
    await keydown(wrapper, 'ArrowDown');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([48]);
    await keydown(wrapper, 'PageUp');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([70]);
    await keydown(wrapper, 'PageDown');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([30]);
  });

  it('Home / End 直接到边界（不吸附 step）并触发 changeEnd', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50, min: 0, max: 100, step: 3},
    });
    await keydown(wrapper, 'Home');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([0]);
    expect(emittedEvents(wrapper, 'changeEnd')?.at(-1)).toEqual([0]);
    await keydown(wrapper, 'End');
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([100]);
    expect(emittedEvents(wrapper, 'changeEnd')?.at(-1)).toEqual([100]);
  });

  it('键盘事件 preventDefault（避免页面滚动）', async () => {
    const wrapper = mount(Slider, {props: {label: 'V', value: 50}});
    const thumb = wrapper.find('[role="slider"]');
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    thumb.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('范围：低位 thumb 不能越过高位（minStepsBetweenThumbs）', async () => {
    const wrapper = mount(Slider, {
      props: {
        label: 'P',
        value: [20, 80],
        minStepsBetweenThumbs: 2,
      },
    });
    await keydown(wrapper, 'PageUp', 0);
    // 20 + 10 步 → 30，未越界（30 <= 80 - 2）。
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([[30, 80]]);
    // 受控：高位 thumb 仍从 prop 值 80 出发 PageDown 10 步 → 70（不越界）。
    await keydown(wrapper, 'PageDown', 1);
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([[20, 70]]);
    // 反向：低位 PageUp 越过高位边界时被 minStepsBetweenThumbs 收紧。
    const clamped = mount(Slider, {
      props: {label: 'P', value: [78, 80], minStepsBetweenThumbs: 2},
    });
    await keydown(clamped, 'PageUp', 0);
    expect(emittedEvents(clamped, 'change')?.at(-1)).toEqual([[78, 80]]);
  });

  it('RTL：水平轨道 ArrowLeft 增大、ArrowRight 减小', async () => {
    const wrapper = mount(Slider, {props: {label: 'V', value: 50}});
    // jsdom 的 getComputedStyle 不解析 direction，这里按官方 isRtlElement 的读取面打桩。
    const spy = vi
      .spyOn(window, 'getComputedStyle')
      .mockReturnValue({direction: 'rtl'} as unknown as CSSStyleDeclaration);
    try {
      await keydown(wrapper, 'ArrowLeft');
      expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([51]);
      await keydown(wrapper, 'ArrowRight');
      expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([49]);
    } finally {
      spy.mockRestore();
    }
  });

  it('禁用：键盘不产生值变更', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50, isDisabled: true},
    });
    await keydown(wrapper, 'ArrowRight');
    expect(wrapper.emitted('change')).toBeUndefined();
    expect(wrapper.emitted('changeEnd')).toBeUndefined();
  });
});

describe('Slider — 受控 / 非受控 / v-model', () => {
  it('非受控 defaultValue：内部更新 + update:value', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', defaultValue: 50},
    });
    await keydown(wrapper, 'ArrowRight');
    expect(emittedEvents(wrapper, 'update:value')?.at(-1)).toEqual([51]);
    expect(
      wrapper.find('[role="slider"]').attributes('aria-valuenow'),
    ).toBe('51');
  });

  it('受控 value：只发事件，展示值仍由 prop 决定', async () => {
    const wrapper = mount(Slider, {props: {label: 'V', value: 50}});
    await keydown(wrapper, 'ArrowRight');
    expect(emittedEvents(wrapper, 'update:value')?.at(-1)).toEqual([51]);
    expect(
      wrapper.find('[role="slider"]').attributes('aria-valuenow'),
    ).toBe('50');
  });

  it('v-model:value 双向绑定', async () => {
    const wrapper = mount({
      components: {Slider},
      data: () => ({volume: 50}),
      template:
        '<Slider label="V" v-model:value="volume" /><span class="value">{{ volume }}</span>',
    });
    await keydown(wrapper as never, 'ArrowDown');
    expect(wrapper.find('.value').text()).toBe('49');
  });
});

describe('Slider — 指针拖动（最小等价实现）', () => {
  it('鼠标按下轨道 → 移到位置 → 抬起触发 changeEnd', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const control = wrapper.find('.astryx-slider-control')
      .element as HTMLElement;
    mockRect(control, {left: 0, top: 0, width: 200, height: 20});
    await control.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: 20,
        clientY: 10,
        bubbles: true,
        cancelable: true,
      }),
    );
    // 行程 = 200 - 20 = 180；x=20 → offset 20 - 10 = 10 → 10/180 ≈ 0.0556 → 6。
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([6]);
    await control.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 110,
        clientY: 10,
        bubbles: true,
      }),
    );
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([56]);
    await control.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 110,
        clientY: 10,
        bubbles: true,
      }),
    );
    expect(emittedEvents(wrapper, 'changeEnd')?.at(-1)).toEqual([50]);
    wrapper.unmount();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('点击 mark 吸附到该 mark 的值', async () => {
    const wrapper = mount(Slider, {
      props: {
        label: 'V',
        value: 50,
        marks: [{value: 25, label: 'Quarter'}],
      },
      attachTo: document.body,
    });
    const control = wrapper.find('.astryx-slider-control')
      .element as HTMLElement;
    mockRect(control, {left: 0, top: 0, width: 200, height: 20});
    const mark = wrapper.find('[data-mark-value="25"]').element;
    mark.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        pointerType: 'mouse',
        button: 0,
        clientX: 60,
        clientY: 10,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(emittedEvents(wrapper, 'change')?.at(-1)).toEqual([25]);
    wrapper.unmount();
  });
});

describe('Slider — 值 tooltip（Layer 浮层）', () => {
  it('focus 打开值 tooltip：描述 ID 从隐藏副本移到浮层内容', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('focus');
    await nextTick();
    await nextTick();
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).not.toBeNull();
    const descriptionId = thumb.attributes('aria-describedby')!;
    expect(tooltip?.querySelector('.astryx-tooltip__content')?.id).toBe(descriptionId);
    expect(document.getElementById(descriptionId)?.textContent).toBe('50');
    expect(tooltip?.className).toContain('astryx-tooltip');
    expect(tooltip?.textContent?.trim()).toBe('50');
    wrapper.unmount();
  });

  it('disabledMessage：hover 显示禁用原因 tooltip（值 tooltip 被抑制）', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50, isDisabled: true, disabledMessage: 'Locked'},
      attachTo: document.body,
    });
    const control = wrapper.find('.astryx-slider-control');
    await control.trigger('mouseenter');
    await nextTick();
    await nextTick();
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).not.toBeNull();
    expect(tooltip?.textContent?.trim()).toBe('Locked');
    wrapper.unmount();
  });
});

/**
 * 值 tooltip 状态机（官方 SliderValueTooltip 的 useTooltip + 拖拽 isOpen）：
 * - hover：delay=0 立即显示；离开后 100ms hover 桥接再隐藏（hideDelay=0）；
 * - focus：立即显示；blur 后按 hideDelay 隐藏；
 * - 拖拽：强制显示（另一个 thumb 强制关闭），指针移出 thumb 仍保持；
 * - 释放：悬停中保持，未悬停按 hideDelay 延迟隐藏；
 * - 外部按下 / Escape：立即关闭。
 */
describe('Slider — 值 tooltip 状态机（delay / hold / 关闭）', () => {
  // 官方 useTooltip 不传 lazyMount：层常驻 DOM（keepsMounted），开/关由
  // Popover API（jsdom 无 API，由 display 回退）承担。状态机断言关心的是
  // 「可见的值 tooltip」，因此这里只数可见层——隐藏层仍在 DOM 但 display:none。
  function valueTooltipLayers(): HTMLElement[] {
    return Array.from(
      document.querySelectorAll<HTMLElement>('[role="tooltip"]'),
    ).filter(el =>
      typeof el.showPopover === 'function'
        ? el.matches(':popover-open')
        : el.style.display !== 'none',
    );
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('hover 立即打开（官方 delay=0），离开后 100ms hover 桥接隐藏', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('mouseenter');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);
    expect(valueTooltipLayers()[0]?.textContent?.trim()).toBe('50');

    await thumb.trigger('mouseleave');
    await vi.advanceTimersByTimeAsync(99);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('focus 立即打开，blur 后 100ms 隐藏（focus 移出关闭）', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('focus');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    await thumb.trigger('blur');
    await vi.advanceTimersByTimeAsync(99);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('拖拽期间保持显示（指针离开 thumb 也不关），释放后延迟隐藏', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const control = wrapper.find('.astryx-slider-control');
    const thumb = wrapper.find('[role="slider"]');
    mockRect(control.element as HTMLElement, {left: 0, top: 0, width: 200, height: 20});
    mockRect(thumb.element as HTMLElement, {left: 90, top: 0, width: 20, height: 20});
    await thumb.trigger('mouseenter');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    // 按下并移动超过识别器的阈值后，拖拽接管 tooltip。
    thumb.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        buttons: 1,
        isPrimary: true,
        clientX: 100,
        clientY: 10,
        bubbles: true,
        cancelable: true,
      }),
    );
    await vi.advanceTimersByTimeAsync(16);
    thumb.element.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 1,
      pointerType: 'mouse',
      buttons: 1,
      isPrimary: true,
      clientX: 125,
      clientY: 10,
      bubbles: true,
    }));
    await nextTick();
    // 指针离开 thumb + 空闲 300ms：拖拽期间仍保持显示。
    await thumb.trigger('mouseleave');
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    // 释放后不再悬停 → hideDelay（100ms）后隐藏。
    control.element.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 125,
        clientY: 10,
        bubbles: true,
      }),
    );
    await vi.advanceTimersByTimeAsync(99);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('释放后仍悬停时保持显示，离开后按 hideDelay 隐藏', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const control = wrapper.find('.astryx-slider-control');
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('mouseenter');
    await nextTick();
    await nextTick();
    thumb.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        pointerType: 'mouse',
        button: 0,
        clientX: 20,
        clientY: 10,
        bubbles: true,
        cancelable: true,
      }),
    );
    control.element.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 2,
        pointerType: 'mouse',
        clientX: 20,
        clientY: 10,
        bubbles: true,
      }),
    );
    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    await thumb.trigger('mouseleave');
    await vi.advanceTimersByTimeAsync(101);
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('外部按下立即关闭（Tooltip Layer 关闭栈之外的 state 收口）', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('focus');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    document.body.dispatchEvent(
      new MouseEvent('pointerdown', {bubbles: true}) as unknown as PointerEvent,
    );
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('Escape 关闭', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'V', value: 50},
      attachTo: document.body,
    });
    const thumb = wrapper.find('[role="slider"]');
    await thumb.trigger('focus');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(1);

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(0);
    wrapper.unmount();
  });

  it('范围：拖拽一个 thumb 时另一个 thumb 的值 tooltip 强制关闭', async () => {
    const wrapper = mount(Slider, {
      props: {label: 'Range', value: [20, 80]},
      attachTo: document.body,
    });
    const thumbs = wrapper.findAll('[role="slider"]');
    await thumbs[0]?.trigger('mouseenter');
    await thumbs[1]?.trigger('mouseenter');
    await nextTick();
    await nextTick();
    expect(valueTooltipLayers()).toHaveLength(2);

    thumbs[1]?.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 3,
        pointerType: 'mouse',
        button: 0,
        clientX: 160,
        clientY: 10,
        bubbles: true,
        cancelable: true,
      }),
    );
    await nextTick();
    const layers = valueTooltipLayers();
    expect(layers).toHaveLength(1);
    expect(layers[0]?.textContent?.trim()).toBe('80');
    wrapper.unmount();
  });

  it('对齐官方 useTooltip 参数：delay 0 / hideDelay 0 / focusTrigger always', () => {
    expect(SFC_SOURCE).toContain('const VALUE_TOOLTIP_DELAY = 0');
    expect(SFC_SOURCE).toContain('const VALUE_TOOLTIP_HIDE_DELAY = 100');
    expect(SFC_SOURCE).toMatch(/:delay="0"[\s\S]*?:hide-delay="0"[\s\S]*?focus-trigger="always"/);
  });
});

describe('Slider — 样式契约', () => {
  it('@layer astryx-base + 官方令牌变量（不硬编码颜色）', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('var(--color-accent)');
    expect(SFC_SOURCE).toContain('var(--color-track)');
    expect(SFC_SOURCE).toContain('var(--radius-full)');
    expect(SFC_SOURCE).toContain('var(--duration-fast)');
    expect(SFC_SOURCE).not.toContain('!important');
    expect(SFC_SOURCE).not.toMatch(/#[0-9a-fA-F]{3,8}\s*;/);
  });

  it('关键声明形态：container-type size + cqi/cqb 行程 + 触摸目标 + 焦点环', () => {
    expect(SFC_SOURCE).toContain('container-type: size');
    expect(SFC_SOURCE).toContain('100cqi - 20px');
    expect(SFC_SOURCE).toContain('100cqb - 20px');
    expect(SFC_SOURCE).toContain('--_slider-progress');
    expect(SFC_SOURCE).toContain('--_slider-fill-start');
    expect(SFC_SOURCE).toContain('--_slider-hit-top');
    expect(SFC_SOURCE).toContain('outline-width: var(--focus-outline-width)');
    expect(SFC_SOURCE).toContain('color-mix(');
    expect(SFC_SOURCE).toContain('prefers-reduced-motion: reduce');
  });
});

// ===== P4 接线：labelTooltip（FieldLabel → InfoTip → 共享 Tooltip，sibling 模式） =====
describe('Slider labelTooltip 接线（W10-A01）', () => {
  it('labelTooltip 渲染 FieldLabel 的 InfoTip 按钮，aria-describedby 指向 tooltip 层', () => {
    const wrapper = mount(Slider, {
      props: {label: 'Volume', value: 50, labelTooltip: 'The output level in percent'},
    });
    const tip = wrapper.find('button.astryx-info-tip__trigger');
    expect(tip.exists()).toBe(true);
    expect(tip.attributes('aria-label')).toContain('Volume');
    expect(tip.attributes('aria-describedby')).toBeTruthy();
    wrapper.unmount();
  });

  it('无 labelTooltip 时不渲染 InfoTip', () => {
    const wrapper = mount(Slider, {props: {label: 'Volume', value: 50}});
    expect(wrapper.find('button.astryx-info-tip__trigger').exists()).toBe(false);
    wrapper.unmount();
  });
});
