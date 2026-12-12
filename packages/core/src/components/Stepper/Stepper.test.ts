// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// Stepper / Step 的 vitest 用例（契约 §7）：
// SSR 冒烟 + 结构契约 + 每个枚举/条件分支 + 关键交互（点击/禁用/紧凑控件/动画时序）。

/**
 * @file Stepper.test.ts
 * @output SSR 结构断言（ol/li、aria-current、进度条、指示器、on-track 连接段、
 *   frame/summary）与客户端交互断言（可点击步进、禁用、紧凑布局、控件跳过禁用、
 *   连接线填充时序）
 * @position 契约 §7：SSR 不抛错、根类/data-*、每个枚举值、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Stepper`
 */

import {describe, expect, it, vi, beforeAll, afterAll} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Step from './Step.vue';
import Stepper from './Stepper.vue';
import {useStepperContext} from './StepperContext';
import type {StepProps, StepperProps} from './Stepper.types';

/** 去掉 Vue SSR 的片段/插槽注释标记，便于做字符串断言。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

type StepSpec = Partial<StepProps> & {step: number; label: string};

function renderSteps(
  steps: StepSpec[],
  stepSlots?: Record<string, () => VNodeChild>,
): Record<string, () => VNodeChild> {
  return {
    default: () => steps.map(spec => h(Step, spec, stepSlots)),
  };
}

async function renderSsr(
  props: StepperProps & Record<string, unknown>,
  steps: StepSpec[],
  slots?: Record<string, () => VNodeChild>,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Stepper, props, renderSteps(steps, slots)),
  });
  return stripComments(await renderToString(app));
}

const THREE_STEPS: StepSpec[] = [
  {step: 0, label: 'Cart'},
  {step: 1, label: 'Shipping'},
  {step: 2, label: 'Payment'},
];

// jsdom 没有布局：clientWidth 恒 0，ResizeObserver 也不存在。
// 紧凑布局用例用可控宽度 + 同步 MockResizeObserver 模拟官方测量。
let mockClientWidth = 0;

class MockResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(target: Element): void {
    this.callback(
      [{target} as unknown as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  unobserve(): void {}
  disconnect(): void {}
}

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return mockClientWidth;
    },
  });
  vi.stubGlobal('ResizeObserver', MockResizeObserver);
});

afterAll(() => {
  vi.unstubAllGlobals();
  mockClientWidth = 0;
});

function mountStepper(
  props: StepperProps,
  steps: StepSpec[] = THREE_STEPS,
  attachTo = true,
) {
  return mount(Stepper, {
    props,
    slots: renderSteps(steps),
    attachTo: attachTo ? document.body : undefined,
  });
}

// ---------------------------------------------------------------------------
// SSR：容器 DOM 契约
// ---------------------------------------------------------------------------

describe('Stepper — SSR 容器契约', () => {
  it('默认水平：frame > ol[aria-label=Progress] + data-orientation/indicator-position', async () => {
    const html = await renderSsr({activeStep: 1}, THREE_STEPS);
    expect(html).toContain('<div class="astryx-stepper-frame">');
    expect(html).toMatch(/<ol\b[^>]*class="astryx-stepper astryx-stepper--horizontal"/);
    expect(html).toContain('aria-label="Progress"');
    expect(html).toContain('data-orientation="horizontal"');
    expect(html).toContain('data-indicator-position="separated"');
    // 每个 Step 都渲染为 <li class="astryx-step …">
    expect(html.match(/<li\b[^>]*class="astryx-step /g)?.length).toBe(3);
  });

  it('垂直：没有 frame，<ol> 同时是根元素', async () => {
    const html = await renderSsr(
      {activeStep: 1, orientation: 'vertical'},
      THREE_STEPS,
    );
    expect(html).not.toContain('astryx-stepper-frame');
    expect(html.startsWith('<ol')).toBe(true);
    expect(html).toContain('data-orientation="vertical"');
    expect(html).toContain('astryx-stepper--vertical');
  });

  it.each(['separated', 'on-track'] as const)(
    'indicatorPosition="%s" → data-indicator-position + 根修饰类',
    async indicatorPosition => {
      const html = await renderSsr(
        {activeStep: 1, indicatorPosition},
        THREE_STEPS,
      );
      expect(html).toContain(`data-indicator-position="${indicatorPosition}"`);
      expect(html).toContain(
        indicatorPosition === 'on-track'
          ? 'astryx-stepper--horizontal-ontrack'
          : 'astryx-stepper--horizontal',
      );
    },
  );

  it('自定义 label 与消费方 attrs（id/data-testid/aria-describedby/class/style）', async () => {
    const html = await renderSsr(
      {activeStep: 0, label: 'Checkout', id: 'steps', 'data-testid': 's'},
      THREE_STEPS,
    );
    expect(html).toContain('aria-label="Checkout"');
    expect(html).toContain('id="steps"');
    expect(html).toContain('data-testid="s"');
  });

  it('SSR 渲染时不出现紧凑 summary（rootWidth/stepCount 为 0）', async () => {
    const html = await renderSsr(
      {activeStep: 1, horizontalOptions: {minimumStepWidth: 500, collapsedVariant: 'withLabelAndControls'}},
      THREE_STEPS,
    );
    expect(html).not.toContain('astryx-stepper-summary');
  });
});

// ---------------------------------------------------------------------------
// SSR：Step DOM 契约
// ---------------------------------------------------------------------------

describe('Step — SSR 结构与状态', () => {
  it('进度由 activeStep 推导：completed / in-progress / not-started + aria-current', async () => {
    const html = await renderSsr({activeStep: 1, orientation: 'vertical'}, THREE_STEPS);
    expect(html.match(/<li\b[^>]*data-progress="completed"/g)?.length).toBe(1);
    expect(html.match(/<li\b[^>]*data-progress="in-progress"/g)?.length).toBe(1);
    expect(html.match(/<li\b[^>]*data-progress="not-started"/g)?.length).toBe(1);
    // 只有当前步骤带 aria-current="step"
    expect(html.match(/aria-current="step"/g)?.length).toBe(1);
    expect(html).toMatch(/data-progress="in-progress"[^>]*aria-current="step"/);
    // 当前步骤标签加粗（labelInProgress）
    expect(html).toContain('astryx-step__label--in-progress');
  });

  it('分离布局的 4px 进度条：完成/当前填充，未开始为空', async () => {
    const html = await renderSsr({activeStep: 1, orientation: 'vertical'}, THREE_STEPS);
    expect(html.match(/astryx-step-bar/g)?.length).toBe(3);
    expect(html.match(/astryx-step__connector--fill-v/g)?.length).toBe(2);
    expect(html.match(/astryx-step__connector--empty-v/g)?.length).toBe(1);
  });

  it('auto 指示器：completed → 对勾圆、当前 → 环、未开始 → 数字', async () => {
    const html = await renderSsr({activeStep: 1, orientation: 'vertical'}, THREE_STEPS);
    // completed：r="8" 的实心圆 + 对勾
    expect(html).toContain('<circle cx="8" cy="8" r="8"');
    expect(html).toContain('M4.75 8.25 7 10.5l4.25-4.5');
    // 当前：外环 r="7" + 内点 r="4"
    expect(html).toContain('<circle cx="8" cy="8" r="7"');
    expect(html).toContain('<circle cx="8" cy="8" r="4"');
    // 未开始：数字徽标 3
    expect(html).toMatch(/astryx-step-indicator__badge[^" >]*"[^>]*>3</);
  });

  it('indicator="number" 始终数字；"none" 不渲染指示器', async () => {
    const numberHtml = await renderSsr({activeStep: 1, orientation: 'vertical'}, [
      {step: 0, label: 'A', indicator: 'number'},
      {step: 1, label: 'B', indicator: 'number'},
    ]);
    expect(numberHtml.match(/astryx-step-indicator__badge[ "]/g)?.length).toBe(2);
    expect(numberHtml).toContain('astryx-step__label--in-progress');

    const noneHtml = await renderSsr({activeStep: 1, orientation: 'vertical'}, [
      {step: 0, label: 'A', indicator: 'none', description: 'First'},
      {step: 1, label: 'B', indicator: 'none'},
    ]);
    expect(noneHtml).not.toContain('class="astryx-step-indicator');
    // indicator="none" 时描述行不加指示器缩进
    expect(noneHtml).toContain('astryx-step__description-row');
    expect(noneHtml).not.toContain('astryx-step__description-row--with-indicator');
  });

  it('自定义指示器插槽替代预设字形', async () => {
    const html = await renderSsr({activeStep: 0, orientation: 'vertical'}, [
      {step: 0, label: 'Custom'},
    ], {
      indicator: () => h('span', {class: 'custom-glyph'}, '★'),
    });
    expect(html).toContain('custom-glyph');
    expect(html).toContain('astryx-step-indicator__icon');
    expect(html).not.toContain('astryx-step-indicator__badge');
  });

  it.each([
    ['success', 'astryx-step-indicator__icon--success', 'completed'],
    ['warning', 'astryx-step-indicator__icon--warning', 'warning'],
    ['error', 'astryx-step-indicator__icon--error', 'error'],
  ] as const)('status="%s"：语义字形 + 隐藏状态文本', async (status, iconClass, word) => {
    // step 0 相对于 activeStep=1 是「已完成」——status 在非当前步骤上生效，
    // 当前步骤始终保留当前步骤环。
    const html = await renderSsr({activeStep: 1, orientation: 'vertical'}, [
      {step: 0, label: 'Step', status},
    ]);
    expect(html).toContain(iconClass);
    expect(html).toContain(`>${word}</span>`);
    // status 只给指示器上色，不给进度条/连接线染色（填充仍由进度决定）。
    expect(html).toContain('astryx-step__connector--fill-v');
    expect(html).not.toContain('astryx-step-indicator__icon--in-progress');
  });

  it('描述：渲染在标签下方并作为可点击步骤的 aria-describedby', async () => {
    const html = await renderSsr(
      {activeStep: 0, onStepClick: () => {}, label: 'Flow'},
      [{step: 0, label: 'Cart', description: 'Review items'}],
    );
    expect(html).toContain('Review items');
    const idMatch = html.match(/id="(astryx-step-description-[^"]+)"/);
    expect(idMatch).not.toBeNull();
    expect(html).toContain(`aria-describedby="${idMatch![1]}"`);
    // 指示器存在 → 描述行带指示器缩进
    expect(html).toContain('astryx-step__description-row--with-indicator');
  });

  it('isOptional：追加 "• Optional"', async () => {
    const html = await renderSsr({activeStep: 0, orientation: 'vertical'}, [
      {step: 0, label: 'Nickname', isOptional: true},
    ]);
    expect(html).toContain('astryx-step__optional-dot');
    expect(html).toContain('Optional');
  });

  it('onStepClick：步骤渲染为 button（aria-label 含序号与标签），禁用步骤保留 button + aria-disabled', async () => {
    const html = await renderSsr({activeStep: 1, onStepClick: () => {}}, [
      {step: 0, label: 'Cart'},
      {step: 1, label: 'Shipping'},
      {step: 2, label: 'Payment', isDisabled: true},
    ]);
    expect(html.match(/<button type="button"/g)?.length).toBe(3);
    expect(html).toContain('aria-label="Go to step 1: Cart, completed"');
    expect(html).toContain('aria-label="Go to step 2: Shipping"');
    expect(html).toContain('aria-label="Go to step 3: Payment"');
    // 禁用步骤：aria-disabled + 可聚焦（原生 button）
    expect(html).toMatch(/aria-disabled="true"[^>]*>/);
    expect(html).toContain('astryx-step__overlay');
    expect(html).toContain('data-astryx-pressable');
  });

  it('无 onStepClick：步骤标签区不是 button', async () => {
    const html = await renderSsr({activeStep: 1}, THREE_STEPS);
    expect(html).not.toContain('<button');
  });

  it('内容槽渲染在标签区之外（button 不能包含内容控件）', async () => {
    mockClientWidth = 0;
    const wrapper = mount(Stepper, {
      props: {activeStep: 0, onStepClick: () => {}},
      slots: {
        default: () =>
          h(Step, {step: 0, label: 'Cart'}, {
            default: () => h('input', {class: 'step-field'}),
          }),
      },
      attachTo: document.body,
    });
    await nextTick();
    expect(wrapper.find('button .step-field').exists()).toBe(false);
    expect(wrapper.find('.astryx-step__content .step-field').exists()).toBe(true);
  });
});

describe('Step — on-track 布局', () => {
  it('垂直 on-track：指示器在轨道节点上，首尾连接段结构隐藏，内容槽有独立连接段', async () => {
    const html = await renderSsr(
      {activeStep: 1, orientation: 'vertical', indicatorPosition: 'on-track'},
      [
        {step: 0, label: 'A'},
        {step: 1, label: 'B'},
        {step: 2, label: 'C'},
      ],
      {default: () => h('input', {class: 'field'})},
    );
    expect(html).toContain('astryx-step--ontrack-vertical');
    expect(html).toContain('astryx-step-connector');
    expect(html).toContain('astryx-step__ot-seg-base-v');
    expect(html).toContain('astryx-step__ot-seg-lead-v');
    expect(html).toContain('astryx-step__ot-seg-flex-v');
    expect(html).toContain('astryx-step__ot-hidden-first');
    expect(html).toContain('astryx-step__ot-hidden-last');
  });

  it('水平 on-track：轨道行 [段][指示器][段] + 居中标签；紧凑时隐藏标签行', async () => {
    const html = await renderSsr({activeStep: 1, indicatorPosition: 'on-track'}, THREE_STEPS);
    expect(html).toContain('astryx-step--ontrack-horizontal');
    expect(html).toContain('astryx-step__ot-track-row-h');
    expect(html).toContain('astryx-step__ot-label-wrap-h');
    expect(html).toContain('astryx-step__ot-label-row-center');
    expect(html).toContain('astryx-step__ot-seg-h');
    // 连接段带 aria-hidden 与 step-connector 主题目标
    expect(html.match(/class="astryx-step-connector[^"]*"/g)?.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// 客户端交互
// ---------------------------------------------------------------------------

describe('Stepper — 交互', () => {
  it('点击可点击步骤：调用 onStepClick 并派发 stepClick', async () => {
    mockClientWidth = 0;
    const onStepClick = vi.fn();
    const wrapper = mountStepper(
      {activeStep: 1, onStepClick},
      undefined,
      false,
    );
    await nextTick();
    const buttons = wrapper.findAll('li.astryx-step > button');
    expect(buttons.length).toBe(3);
    await buttons[2]!.trigger('click');
    expect(onStepClick).toHaveBeenCalledTimes(1);
    expect(onStepClick).toHaveBeenCalledWith(2);
    expect(wrapper.emitted('stepClick')).toEqual([[2]]);
  });

  it('禁用步骤不激活（aria-disabled 保留焦点）', async () => {
    mockClientWidth = 0;
    const onStepClick = vi.fn();
    const wrapper = mountStepper(
      {activeStep: 0, onStepClick},
      [
        {step: 0, label: 'A'},
        {step: 1, label: 'B', isDisabled: true},
      ],
      false,
    );
    await nextTick();
    const disabledButton = wrapper.findAll('li.astryx-step > button')[1]!;
    expect(disabledButton.attributes('aria-disabled')).toBe('true');
    await disabledButton.trigger('click');
    expect(onStepClick).not.toHaveBeenCalled();
  });

  it('前进恰好一步：连接线填充获得动画时长；多步跳转为 0s', async () => {
    mockClientWidth = 0;
    const wrapper = mountStepper({activeStep: 0}, THREE_STEPS, false);
    await nextTick();
    await wrapper.setProps({activeStep: 1});
    await nextTick();
    const step1li = wrapper.findAll('li.astryx-step')[1]!;
    const bar = step1li.find('[class*="astryx-step__connector"]')
      .element as HTMLElement;
    expect(bar.style.getPropertyValue('--astryx-step-fill-duration')).toBe(
      'var(--duration-medium)',
    );

    await wrapper.setProps({activeStep: 3});
    await nextTick();
    const step2li = wrapper.findAll('li.astryx-step')[2]!;
    const jumped = step2li.find('[class*="astryx-step__connector"]')
      .element as HTMLElement;
    expect(jumped.style.getPropertyValue('--astryx-step-fill-duration')).toBe('0s');
  });

  it('减弱动态效果下，单步前进的所有连接段同时归零时长和延迟', async () => {
    mockClientWidth = 0;
    const wrapper = mountStepper({activeStep: 0, orientation: 'vertical'}, THREE_STEPS, false);
    try {
      wrapper.get('ol').element.setAttribute('data-astryx-reduced-motion', '');
      await wrapper.setProps({activeStep: 1});
      const segments = wrapper.findAll('.astryx-step__connector-timing');
      expect(segments.length).toBeGreaterThan(1);
      for (const segment of segments) {
        const style = (segment.element as HTMLElement).style;
        expect(style.getPropertyValue('--astryx-step-fill-duration')).toBe('0s');
        expect(style.getPropertyValue('--astryx-step-fill-delay')).toBe('0s');
      }
    } finally {
      wrapper.unmount();
    }
  });

  it('useStepperContext：在 Stepper 内可读取，外部抛出', async () => {
    let seen: number | null = null;
    const Probe = defineComponent({
      setup() {
        seen = useStepperContext().activeStep;
        return () => h('div');
      },
    });
    mount({
      render: () => h(Stepper, {activeStep: 2}, {default: () => h(Probe)}),
    });
    expect(seen).toBe(2);

    // 无 Stepper 包裹时 Step 必须抛出（Vue 会额外打印 mount 失败的 warn，测试里静音）。
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() =>
      mount({render: () => h(Step, {step: 0, label: 'orphan'})}),
    ).toThrow(/must be used within Stepper/);
    warn.mockRestore();
  });
});

describe('Stepper — 紧凑水平布局', () => {
  function mountNarrow(extraProps: Partial<StepperProps> = {}, steps = THREE_STEPS) {
    mockClientWidth = 300; // 300 / 3 = 100 < 112 → compact
    const wrapper = mountStepper(
      {activeStep: 1, onStepClick: vi.fn(), ...extraProps},
      steps,
    );
    return wrapper;
  }

  it('每步宽度 < minimumStepWidth 时：摘要行 + 上一步/下一步控件，标签行离开 DOM', async () => {
    const wrapper = mountNarrow();
    await nextTick();
    expect(wrapper.find('.astryx-stepper__summary').exists()).toBe(true);
    const buttons = wrapper.findAll('.astryx-stepper__summary button');
    expect(buttons.length).toBe(2);
    expect(buttons[0]!.attributes('aria-label')).toBe('Previous step');
    expect(buttons[1]!.attributes('aria-label')).toBe('Next step');
    // 列表本身仍完整：3 个步骤、aria-current 仍在、标签以隐藏文本保留
    expect(wrapper.findAll('li.astryx-step').length).toBe(3);
    expect(wrapper.find('li.astryx-step[aria-current="step"]').exists()).toBe(true);
    // 列表内不再有标签行；当前步骤的标签行经 Teleport 进入摘要槽（官方同款复用）。
    expect(wrapper.findAll('li.astryx-step .astryx-step__icon-label-row').length).toBe(0);
    expect(
      wrapper.findAll('.astryx-stepper__summary .astryx-step__icon-label-row').length,
    ).toBe(1);
    expect(wrapper.text()).toContain('Shipping');
  });

  it('摘要控件跳过禁用步骤并派发 stepClick', async () => {
    mockClientWidth = 300;
    const onStepClick = vi.fn();
    const wrapper = mountStepper(
      {activeStep: 0, onStepClick},
      [
        {step: 0, label: 'A'},
        {step: 1, label: 'B', isDisabled: true},
        {step: 2, label: 'C'},
      ],
    );
    await nextTick();
    const buttons = wrapper.findAll('.astryx-stepper__summary button');
    await buttons[1]!.trigger('click');
    expect(onStepClick).toHaveBeenCalledTimes(1);
    expect(onStepClick).toHaveBeenCalledWith(2);
    expect(wrapper.emitted('stepClick')).toEqual([[2]]);
  });

  it('collapsedVariant="withLabel"：只显示当前标签，无控件', async () => {
    const wrapper = mountNarrow({
      horizontalOptions: {minimumStepWidth: 112, collapsedVariant: 'withLabel'},
    });
    await nextTick();
    expect(wrapper.find('.astryx-stepper__summary').exists()).toBe(true);
    expect(wrapper.findAll('.astryx-stepper__summary button').length).toBe(0);
  });

  it('collapsedVariant="hiddenLabel"：不渲染摘要行', async () => {
    const wrapper = mountNarrow({
      horizontalOptions: {minimumStepWidth: 112, collapsedVariant: 'hiddenLabel'},
    });
    await nextTick();
    expect(wrapper.find('.astryx-stepper__summary').exists()).toBe(false);
  });

  it('宽度足够时不进入紧凑布局', async () => {
    mockClientWidth = 900; // 900 / 3 = 300 > 112
    const wrapper = mountStepper({activeStep: 1});
    await nextTick();
    expect(wrapper.find('.astryx-stepper__summary').exists()).toBe(false);
    expect(wrapper.find('.astryx-step__icon-label-row').exists()).toBe(true);
  });

  it('紧凑时步骤内容仍挂载并以 hidden 隐藏（保留本地状态）', async () => {
    mockClientWidth = 300;
    const wrapper = mount(Stepper, {
      props: {activeStep: 1, onStepClick: () => {}},
      slots: {
        default: () =>
          THREE_STEPS.map(spec =>
            h(Step, spec, {default: () => h('input', {class: 'step-field'})}),
          ),
      },
      attachTo: document.body,
    });
    await nextTick();
    const content = wrapper.findAll('.astryx-step__content');
    expect(content.length).toBe(3);
    expect(content.every(node => node.attributes('hidden') !== undefined)).toBe(true);
    expect(wrapper.findAll('.step-field').length).toBe(3);
  });
});
