// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file SelectableCard.test.ts
 * @output SelectableCard 的 SSR 冒烟 + 选中状态/事件 + 键盘 + 组内 radio + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、官方文档关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/SelectableCard`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import SelectableCard from './SelectableCard.vue';
import type {SelectableCardProps} from './SelectableCard.types';
import {provideSelectableCardInput} from './selectableCardInput';

const SFC_SOURCE = readFileSync(
  join(
    process.cwd(),
    'packages/core/src/components/SelectableCard/SelectableCard.vue',
  ),
  'utf8',
);
const PRESS_CSS = readFileSync(
  join(
    process.cwd(),
    'packages/core/src/components/SelectableCard/pressOverlay.css',
  ),
  'utf8',
);

async function renderSsr(
  props: SelectableCardProps,
  slotContent: VNodeChild = 'content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(SelectableCard, props, {
        default: () => slotContent,
      }),
  });
  return renderToString(app);
}

function mountCard(
  props: SelectableCardProps,
  slotContent: VNodeChild = 'content',
) {
  return mount(SelectableCard, {props, slots: {default: () => slotContent}});
}

function rootElement(wrapper: ReturnType<typeof mountCard>): HTMLElement {
  return wrapper.element as HTMLElement;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SelectableCard — SSR 结构与状态反射', () => {
  it('未选中：data-selected="false"，隐藏 checkbox 在内容之前，根元素带 pressable 标记', async () => {
    const html = await renderSsr({label: 'Option', isSelected: false});
    expect(html).toContain('astryx-card');
    expect(html).toContain('astryx-selectable-card');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('data-elevation="none"');
    expect(html).toContain('data-selected="false"');
    expect(html).toContain('data-astryx-pressable');
    const input = html.match(/<input[^>]*>/)?.[0] ?? '';
    expect(input).toContain('type="checkbox"');
    expect(input).toContain('aria-label="Option"');
    expect(input).toContain('class="astryx-selectable-card__sr-only"');
    expect(input).not.toContain('checked');
    const inputIndex = html.indexOf('<input');
    const contentIndex = html.indexOf('content');
    expect(inputIndex).toBeGreaterThan(-1);
    expect(inputIndex).toBeLessThan(contentIndex);
  });

  it('选中：data-selected="true" + input checked（官方受控 checked 属性）', async () => {
    const html = await renderSsr({label: 'Option', isSelected: true});
    expect(html).toContain('data-selected="true"');
    expect(html.match(/<input[^>]*>/)?.[0] ?? '').toContain('checked');
  });

  it('禁用：input aria-disabled="true"，根元素不再展开 pressable 标记', async () => {
    const html = await renderSsr({
      label: 'Option',
      isSelected: false,
      isDisabled: true,
    });
    expect(html).not.toContain('data-astryx-pressable');
    expect(html).toContain('astryx-selectable-card--disabled');
    const input = html.match(/<input[^>]*>/)?.[0] ?? '';
    expect(input).toContain('aria-disabled="true"');
  });
});

describe('SelectableCard — 选中切换与事件', () => {
  it('点击未选中的卡片 → change(true) + update:isSelected(true)', async () => {
    const wrapper = mountCard({label: 'Option', isSelected: false});
    await wrapper.trigger('click');
    expect(wrapper.emitted('change')).toEqual([[true]]);
    expect(wrapper.emitted('update:isSelected')).toEqual([[true]]);
  });

  it('点击已选中的卡片 → change(false)', async () => {
    const wrapper = mountCard({label: 'Option', isSelected: true});
    await wrapper.trigger('click');
    expect(wrapper.emitted('change')).toEqual([[false]]);
  });

  it('点击嵌套 button 不切换', async () => {
    const wrapper = mountCard(
      {label: 'Option', isSelected: false},
      h('button', {class: 'nested'}, 'Inner'),
    );
    await wrapper.find('button.nested').trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
  });

  it('禁用时点击卡片不切换', async () => {
    const wrapper = mountCard({
      label: 'Option',
      isSelected: false,
      isDisabled: true,
    });
    await wrapper.trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
  });

  it('原生的 input change 事件也走同一 requestChange（Space 切换路径）', async () => {
    const wrapper = mountCard({label: 'Option', isSelected: false});
    await wrapper.find('input').trigger('change');
    expect(wrapper.emitted('change')).toEqual([[true]]);
  });

  it('Enter 在隐藏 input 上切换（Space 由原生处理，不重复接线）', async () => {
    const wrapper = mountCard({label: 'Option', isSelected: false});
    await wrapper.find('input').trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('change')).toEqual([[true]]);
  });

  it('禁用时 Enter 被 preventDefault 且不切换', async () => {
    const wrapper = mountCard({
      label: 'Option',
      isSelected: false,
      isDisabled: true,
    });
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    wrapper.find('input').element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted('change')).toBeUndefined();
  });

  it('onClick / onMouseUp / onPointerDown 由组件消费后仍调用调用方处理器', async () => {
    const onClick = vi.fn();
    const onMouseUp = vi.fn();
    const onPointerDown = vi.fn();
    const wrapper = mountCard({
      label: 'Option',
      isSelected: false,
      onClick,
      onMouseUp,
      onPointerDown,
    });
    await wrapper.trigger('click');
    await wrapper.trigger('mouseup');
    await wrapper.trigger('pointerdown');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onMouseUp).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
  });

  it('挂载后把 data-pressable-container 写到根元素', () => {
    const wrapper = mountCard({label: 'Option', isSelected: false});
    expect(rootElement(wrapper).getAttribute('data-pressable-container')).toBe(
      'true',
    );
  });

  it('组内 radio：input 变 radio，已选中时点击不再触发 change（只选中不取消）', () => {
    const Host = defineComponent({
      setup() {
        provideSelectableCardInput({
          type: 'radio',
          name: 'choice',
          value: 'a',
        });
        return () =>
          h(SelectableCard, {label: 'Choice A', isSelected: true}, {
            default: () => 'A',
          });
      },
    });
    const wrapper = mount(Host);
    const input = wrapper.find('input');
    expect(input.attributes('type')).toBe('radio');
    expect(input.attributes('name')).toBe('choice');
    expect(input.attributes('value')).toBe('a');
  });

  it('组内 radio 已选中时点击不再触发 change（只选中不取消）', async () => {
    const Host = defineComponent({
      setup() {
        provideSelectableCardInput({
          type: 'radio',
          name: 'choice',
          value: 'a',
        });
        return () =>
          h(SelectableCard, {label: 'Choice A', isSelected: true}, {
            default: () => 'A',
          });
      },
    });
    const wrapper = mount(Host);
    await wrapper.findComponent(SelectableCard).trigger('click');
    expect(
      wrapper.findComponent(SelectableCard).emitted('change'),
    ).toBeUndefined();
  });
});

describe('SelectableCard — 捕获阶段兼容路径（浮层内点击）', () => {
  it('卡片内浮层（data-astryx-layer-root）里的点击在捕获阶段交给 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mountCard(
      {label: 'Option', isSelected: false, onClick},
      h(
        'div',
        {
          'data-astryx-layer-root': '',
          // 真实 Layer 的点击边界会在冒泡阶段前 stopPropagation
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        [h('button', {class: 'in-layer'}, 'In layer')],
      ),
    );
    await wrapper.find('button.in-layer').trigger('click');
    // 浮层内的点击不切换，但消费方 onClick 在捕获阶段被调用一次
    expect(wrapper.emitted('change')).toBeUndefined();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('消费方 onClickCapture 仍在内部处理器之后被调用', async () => {
    const order: string[] = [];
    const wrapper = mountCard(
      {
        label: 'Option',
        isSelected: false,
        onClick: () => order.push('onClick'),
        onClickCapture: () => order.push('capture'),
      },
      h(
        'div',
        {
          'data-astryx-layer-root': '',
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        [h('button', {class: 'in-layer'}, 'In layer')],
      ),
    );
    await wrapper.find('button.in-layer').trigger('click');
    expect(order).toEqual(['onClick', 'capture']);
  });
});

describe('SelectableCard — attrs / sizing / xstyle', () => {
  it('调用方 class / id / data-* / 其它原生监听透传到根元素', async () => {
    const onKeyDown = vi.fn();
    const wrapper = mount(SelectableCard, {
      props: {label: 'Option', isSelected: false},
      attrs: {
        class: 'consumer-class',
        id: 'selectable',
        'data-testid': 'selectable-card',
        onKeydown: onKeyDown,
      },
    });
    const root = rootElement(wrapper);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.id).toBe('selectable');
    expect(root.getAttribute('data-testid')).toBe('selectable-card');
    root.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true}));
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('sizing 变量写在根元素内联样式', () => {
    const wrapper = mountCard({
      label: 'Option',
      isSelected: false,
      width: 300,
    });
    expect(
      rootElement(wrapper).style.getPropertyValue('--astryx-card-width'),
    ).toBe('300px');
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mountCard({
      label: 'Option',
      isSelected: false,
      xstyle: {marginTop: '4px'},
    });
    expect(rootElement(wrapper).style.getPropertyValue('margin-top')).toBe(
      '4px',
    );
  });

  it('ref 暴露根元素（el）', () => {
    const wrapper = mountCard({label: 'Option', isSelected: false});
    const exposed = wrapper.vm as unknown as {el: HTMLElement};
    expect(exposed.el).toBe(rootElement(wrapper));
  });
});

describe('SelectableCard — 样式契约', () => {
  it('样式包在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
    expect(PRESS_CSS).toContain('@layer astryx-base {');
    expect(PRESS_CSS).not.toContain('!important');
  });

  it('逐条复刻官方 stylex.create 声明（interactive/overlay/disabled/srOnly/selected*）', () => {
    for (const declaration of [
      '--selectable-card-ring-color: var(--color-accent);',
      'position: relative;',
      'cursor: pointer;',
      'transition-property: box-shadow, border-color;',
      'transition-duration: var(--duration-fast);',
      'transition-timing-function: var(--ease-standard);',
      "content: '';",
      'border-radius: inherit;',
      'background-color: var(--_press-overlay);',
      'background-image: var(--_press-paint-image);',
      'cursor: default;',
      'opacity: 0.5;',
      'clip: rect(0, 0, 0, 0);',
      'border-color: var(--color-accent);',
      'border-color: var(--color-border-blue);',
      'border-color: var(--color-border-teal);',
      '--_card-ring: inset 0 0 0 2px var(--selectable-card-ring-color);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    for (const colour of [
      'blue',
      'cyan',
      'gray',
      'green',
      'orange',
      'pink',
      'purple',
      'red',
      'teal',
      'yellow',
    ]) {
      expect(SFC_SOURCE).toContain(
        `--_card-ring: inset 0 0 0 2px var(--color-border-${colour});`,
      );
    }
    // 选中环必须能压过 Card 的 border-color 规则（双类选择器）
    expect(SFC_SOURCE).toContain(
      ".astryx-card.astryx-selectable-card[data-selected='true'][data-variant='blue']",
    );
    // focusOutlineStyles.focusWithin
    expect(SFC_SOURCE).toContain('outline-width: var(--focus-outline-width);');
  });

  it('pressOverlay.css 复刻 interactionOverlayStyles.pressedAlpha', () => {
    expect(PRESS_CSS).toContain('--astryx-press-alpha: 1;');
    expect(PRESS_CSS).toContain('@keyframes astryx-selectable-card-press-release');
  });

  it('无硬编码颜色 / 无 CSS nesting 的 & 选择器', () => {
    expect(SFC_SOURCE).not.toMatch(
      /(?:^|\s)(?:color|background-color|border-color)\s*:\s*#[0-9a-fA-F]{3,8}/m,
    );
    expect(SFC_SOURCE).not.toMatch(/^\s*&/m);
  });
});
