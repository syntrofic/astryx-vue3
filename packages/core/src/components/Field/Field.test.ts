// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Field.test.ts
 * @output Field 的 SSR 结构（默认/attached/detached/tooltip/horizontal-labels）+
 *   width 动态变量 + aria/id 连线 + attrs 透传 + 样式契约断言 +
 *   PanelSearchInput 回调去重回归
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个条件分支、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Field/Field.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Field from './Field.vue';
import PanelSearchInput from './PanelSearchInput.vue';
import FormLayout from '../FormLayout/FormLayout.vue';
import type {FieldProps} from './Field.types';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Field/Field.vue'),
  'utf8',
);
const INPUT_STYLES_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Field/inputStyles.css'),
  'utf8',
);

async function renderSsr(
  props: FieldProps,
  slotContent: VNodeChild = h('input', {id: props.inputID, type: 'text'}),
): Promise<string> {
  const app = createSSRApp({render: () => h(Field, props, {default: () => slotContent})});
  return renderToString(app);
}

const stripComments = (html: string): string =>
  html.replace(/<!--[\s\S]*?-->/g, '');

describe('Field — SSR 结构与 data 属性', () => {
  it('默认：astryx-field 根 + label + 输入槽 + inputStatusWrapper（attached）', async () => {
    const html = stripComments(await renderSsr({label: 'Email', inputID: 'email'}));
    expect(html).toContain('<div class="astryx-field astryx-field--with-gap"');
    expect(html).toContain('class="astryx-field-label"');
    expect(html).toContain('for="email"');
    expect(html).toContain('astryx-field__input-status');
    expect(html).toContain('<input id="email"');
  });

  it('isLabelHidden → 没有列 gap 类（官方 containerGap 只在可见 label 时）', async () => {
    const html = stripComments(
      await renderSsr({label: 'Email', inputID: 'email', isLabelHidden: true}),
    );
    expect(html).not.toContain('astryx-field--with-gap');
    expect(html).toContain('astryx-field-label--sr-only');
  });

  it('description：descriptionID 显式 / inputID 派生', async () => {
    const explicit = stripComments(
      await renderSsr({
        label: 'Email',
        inputID: 'email',
        description: 'desc',
        descriptionID: 'email-description',
      }),
    );
    expect(explicit).toContain('id="email-description"');

    const derived = stripComments(
      await renderSsr({label: 'Email', inputID: 'email', description: 'desc'}),
    );
    expect(derived).toContain('id="email-desc"');
  });

  it('status attached：FieldStatus 在 inputStatusWrapper 内，带 attached 状态层类', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Email',
        inputID: 'email',
        status: {type: 'error', message: 'Required'},
      }),
    );
    expect(html).toContain('class="astryx-field-status astryx-field__status-layer"');
    expect(html).toContain('data-type="error"');
    expect(html).toContain('data-variant="attached"');
    // 状态消息 id 由 messageID 或 `${inputID}-status` 派生
    expect(html).toContain('id="email-status"');
    // attached 时 FieldStatus 在 inputStatusWrapper 内部
    const wrapperIndex = html.indexOf('astryx-field__input-status');
    const statusIndex = html.indexOf('astryx-field-status');
    expect(wrapperIndex).toBeGreaterThan(-1);
    expect(statusIndex).toBeGreaterThan(wrapperIndex);
  });

  it('status detached：不包 inputStatusWrapper，状态框是根的直接子元素', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Email',
        inputID: 'email',
        status: {type: 'warning', message: 'Careful'},
        statusVariant: 'detached',
      }),
    );
    expect(html).not.toContain('astryx-field__input-status');
    expect(html).toContain('data-variant="detached"');
    expect(html).not.toContain('astryx-field__status-layer');
  });

  it('status tooltip：不渲染消息框（由控件自己的 on-field 图标展示）', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Email',
        inputID: 'email',
        status: {type: 'error', message: 'Required'},
        statusVariant: 'tooltip',
      }),
    );
    expect(html).not.toContain('astryx-field-status');
  });

  it('status 无 message → 不渲染消息框，也不派生 messageID', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Email',
        inputID: 'email',
        status: {type: 'error'},
      }),
    );
    expect(html).not.toContain('astryx-field-status');
  });

  it('width 数字 → 内联 CSS 变量（数值补 px，ADR-4 官方形态）', async () => {
    const html = await renderSsr({label: 'W', inputID: 'w', width: 200});
    expect(html).toContain('--astryx-field-width:200px');
    expect(html).toContain('astryx-field--has-width');
    // 不内联 width 属性（官方是「类 + 变量」形态）
    expect(html).not.toMatch(/style="[^"]*(?:^|;)\s*width\s*:/);
  });

  it('width 字符串原样输出（百分比 / rem）', async () => {
    const percent = await renderSsr({label: 'W', inputID: 'w', width: '100%'});
    expect(percent).toContain('--astryx-field-width:100%');
    const rem = await renderSsr({label: 'W', inputID: 'w', width: '20rem'});
    expect(rem).toContain('--astryx-field-width:20rem');
  });

  it('group label：label 是 span 且输出 labelID，没有 for', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Group',
        inputID: 'group',
        labelID: 'group-label',
        isGroupLabel: true,
      }),
    );
    expect(html).toContain('<span id="group-label" class="astryx-field-label"');
    expect(html).not.toContain('for="group"');
  });

  it('horizontal-labels（FormLayout 上下文）→ data-layout + description 由 Field 渲染', async () => {
    const app = createSSRApp({
      render: () =>
        h(FormLayout, {direction: 'horizontal-labels'}, {
          default: () =>
            h(
              Field,
              {
                label: 'Email',
                inputID: 'email',
                description: 'desc',
                descriptionID: 'email-desc',
              },
              {default: () => h('input', {id: 'email'})},
            ),
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('data-layout="horizontal-labels"');
    expect(html).toContain('astryx-field__label-align');
    // description 在 Field 的输入列里（Text supporting/block），不重复出现在 label 里
    expect(html).toContain('id="email-desc"');
    expect(html.match(/id="email-desc"/g)?.length).toBe(1);
    // 官方 Text 组件承载 description（parity:dom 已验证逐节点一致）
    expect(html).toContain('astryx-text');
  });

  it('horizontal-labels + isLabelHidden → description 用 VisuallyHidden', async () => {
    const app = createSSRApp({
      render: () =>
        h(FormLayout, {direction: 'horizontal-labels'}, {
          default: () =>
            h(
              Field,
              {
                label: 'Email',
                inputID: 'email',
                description: 'hidden desc',
                descriptionID: 'email-desc',
                isLabelHidden: true,
              },
              {default: () => h('input', {id: 'email'})},
            ),
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('astryx-visually-hidden__clip');
    expect(html).toContain('hidden desc');
  });

  it('required/optional 标记由 FieldLabel 渲染（官方文案逐字）', async () => {
    const required = stripComments(
      await renderSsr({label: 'Email', inputID: 'email', isRequired: true}),
    );
    expect(required).toContain('Required');
    const optional = stripComments(
      await renderSsr({label: 'Email', inputID: 'email', isOptional: true}),
    );
    expect(optional).toContain('Optional');
  });
});

describe('Field — attrs 透传与 xstyle', () => {
  it('class / style / id / aria-* / data-* / 原生事件透传到根元素', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Field, {
      props: {label: 'Email', inputID: 'email'},
      attrs: {
        class: 'consumer-field',
        style: 'margin-top: 4px',
        id: 'field-root',
        'aria-label': 'Field',
        'data-testid': 'field',
        onClick,
      },
      slots: {default: () => h('input', {id: 'email'})},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field')).toBe(true);
    expect(root.classList.contains('consumer-field')).toBe(true);
    expect(root.id).toBe('field-root');
    expect(root.getAttribute('aria-label')).toBe('Field');
    expect(root.getAttribute('data-testid')).toBe('field');
    expect(root.style.marginTop).toBe('4px');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式；width 变量同时存在', () => {
    const wrapper = mount(Field, {
      props: {
        label: 'Email',
        inputID: 'email',
        width: 300,
        xstyle: {paddingTop: '8px'},
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.paddingTop).toBe('8px');
    expect(root.style.getPropertyValue('--astryx-field-width')).toBe('300px');
  });
});

describe('Field — 样式契约（SFC <style> 字符串）', () => {
  it('逐条复刻官方声明（container/containerGap/horizontal/inputStatusWrapper/layer/width）', () => {
    for (const declaration of [
      'display: flex;',
      'flex-direction: column;',
      'isolation: isolate;',
      'min-width: 0;',
      'gap: var(--spacing-1);',
      'display: contents;',
      'padding-top: calc(var(--border-width) + var(--spacing-1));',
      'display: flex;',
      'flex-direction: column;',
      'isolation: isolate;',
      '--_field-status-overlap: calc(var(--size-element-md) / 2);',
      'position: relative;',
      'z-index: -1;',
      'width: var(--astryx-field-width);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    expect(SFC_SOURCE).toContain(
      ".astryx-field__input-status:has(> [data-size='sm'])",
    );
    expect(SFC_SOURCE).toContain(
      ".astryx-field__input-status:has(> [data-size='lg'])",
    );
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });

  it('共享 input 家族样式表：base/尺寸/状态/禁用/清除按钮的官方声明齐全', () => {
    for (const declaration of [
      'box-sizing: border-box;',
      'position: relative;',
      'z-index: 1;',
      'gap: var(--spacing-2);',
      'padding-block: var(--spacing-1);',
      'padding-inline: var(--spacing-2);',
      'border-width: var(--border-width);',
      'border-style: solid;',
      '--_field-radius: var(--radius-element);',
      'border-radius: var(--_field-radius);',
      'background-color: var(--color-background-surface);',
      'transition-property: border-color, box-shadow;',
      'transition-duration: var(--duration-fast);',
      'transition-timing-function: var(--ease-standard);',
      'outline: none;',
      'height: 20px;',
      'flex-shrink: 0;',
      'color: Highlight;',
      'var(--shadow-inset-warning)',
    ]) {
      expect(INPUT_STYLES_SOURCE).toContain(declaration);
    }
    expect(INPUT_STYLES_SOURCE).toContain('@layer astryx-base {');
  });

  it('边框和悬停阴影共用表单控件令牌，禁用焦点规则也保留该边框', () => {
    for (const source of [INPUT_STYLES_SOURCE, SFC_SOURCE]) {
      expect(source).toContain('border-color: var(--color-border-control);');
      expect(source).toContain(
        'color-mix(in srgb, var(--color-border-control) 30%, transparent)',
      );
      expect(source).not.toContain('var(--color-border-emphasized)');
    }
  });

  it.each(['sm', 'md', 'lg'])('共享 %s 行高兼顾放大文本、步进器和选择器', size => {
    const line = `max(min(var(--spacing-5), max(var(--size-element-${size}) - 2 * var(--border-width), 1.5em)), 20px, 1rem)`;
    for (const source of [INPUT_STYLES_SOURCE, SFC_SOURCE]) {
      expect(source).toContain(`height: max(var(--size-element-${size}), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)));`);
      expect(source).toContain(`height: max(var(--size-element-${size}), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)), calc(2 * 0.75rem + var(--border-width) + 2 * var(--border-width)));`);
      expect(source).toContain(`line-height: ${line};`);
      expect(source).toContain(`height: max(var(--size-element-${size}), ${line} + 2 * var(--border-width));`);
    }
  });

  it('共享 input 样式同时内联在 Field.vue（L3 只读取组件目录下 .vue 的 <style>）', () => {
    for (const selector of [
      '.astryx-field-input__box',
      '.astryx-field-input__box--disabled',
      '.astryx-field-input__box--text-field',
      '.astryx-field-input__box--size-sm',
      '.astryx-field-input__box--size-md',
      '.astryx-field-input__box--size-lg',
      '.astryx-field-input__box--status-warning',
      '.astryx-field-input__box--status-hover-error',
      '.astryx-field-input__box--status-focus-within-success',
      '.astryx-field-input__box--status-focus-error',
      '.astryx-field-input__ring',
      '.astryx-field-input__ring--nested',
      '.astryx-field-input__ring--self',
      '.astryx-field-input__ring--within',
      '.astryx-field-input__ring--input-focus',
      '.astryx-input-clear-button',
    ]) {
      expect(SFC_SOURCE).toContain(selector);
    }
  });
});

describe('Field — 客户端 className 合并（G31 回归）', () => {
  it('显式 className prop 与稳定类合并', () => {
    const wrapper = mount(Field, {
      props: {label: 'Email', inputID: 'email', className: 'consumer-field'},
      slots: {default: () => h('input', {id: 'email'})},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field')).toBe(true);
    expect(root.classList.contains('consumer-field')).toBe(true);
    wrapper.unmount();
  });

  it('className: undefined 不清空根稳定类（Vue DOM prop alias 不得接管）', () => {
    const wrapper = mount(Field, {
      props: {label: 'Email', inputID: 'email', className: undefined},
      slots: {default: () => h('input', {id: 'email'})},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field')).toBe(true);
    expect(root.className).toContain('astryx-field--with-gap');
    wrapper.unmount();
  });
});

describe('PanelSearchInput — 回调去重回归', () => {
  it('输入时 onValueChange 恰好调用一次', async () => {
    const onValueChange = vi.fn();
    const wrapper = mount(PanelSearchInput, {
      props: {label: 'Search', clearLabel: 'Clear', value: '', onValueChange},
    });
    await wrapper.get('input').setValue('ban');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('ban');
    expect(wrapper.emitted('valueChange')).toEqual([['ban']]);
    wrapper.unmount();
  });
});
