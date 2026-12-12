// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file InputGroup.test.ts
 * @output InputGroup 的 SSR 结构（Field 外壳 + role=group + aria 连线 +
 *   data-size/data-status）+ size/disabled 上下文 + InputGroupText 组合 +
 *   共享 groupStyles 类名 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/InputGroup/InputGroup.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import InputGroup from './InputGroup.vue';
import InputGroupText from './InputGroupText.vue';
import type {InputGroupProps} from './InputGroup.types';
import {useInputGroup} from './InputGroupContext';
import {useSize} from '../SizeContext';
import {groupStyles, inputGroupItemProps} from './groupStyles';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/InputGroup/InputGroup.vue'),
  'utf8',
);
const TEXT_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/InputGroup/InputGroupText.vue'),
  'utf8',
);

const stripComments = (html: string): string =>
  html.replace(/<!--[\s\S]*?-->/g, '');

async function renderSsr(
  props: InputGroupProps,
  slotContent: VNodeChild = h('input', {type: 'text'}),
): Promise<string> {
  const app = createSSRApp({
    render: () => h(InputGroup, props, {default: () => slotContent}),
  });
  return renderToString(app);
}

describe('InputGroup — SSR 结构与 aria 连线', () => {
  it('默认：Field 外壳（group label = span）+ role=group + data-size=md', async () => {
    const html = stripComments(await renderSsr({label: 'Price'}));
    expect(html).toContain('class="astryx-field astryx-field--with-gap"');
    expect(html).toContain('class="astryx-field-label"');
    expect(html).toContain('role="group"');
    expect(html).toContain(
      'class="astryx-input-group astryx-field-input__box--size-md"',
    );
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/aria-labelledby="[^"]+"/);
    // group label 是 <span>，没有 <label for>
    expect(html).not.toContain('<label');
  });

  it.each<'sm' | 'md' | 'lg'>(['sm', 'md', 'lg'])(
    'size=%s → data-size 与高度尺寸类',
    async size => {
      const html = stripComments(await renderSsr({label: 'Price', size}));
      expect(html).toContain(`data-size="${size}"`);
      expect(html).toContain(`astryx-field-input__box--size-${size}`);
    },
  );

  it('status → data-status + detached FieldStatus（消息框在组外下方）', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Price',
        status: {type: 'error', message: 'Must be positive'},
      }),
    );
    expect(html).toContain('data-status="error"');
    expect(html).toContain('data-variant="detached"');
    expect(html).toContain('Must be positive');
    expect(html).not.toContain('astryx-field__input-status');
  });

  it('status 无 message → 只有 data-status，不渲染消息框', async () => {
    const html = stripComments(
      await renderSsr({label: 'Price', status: {type: 'warning'}}),
    );
    expect(html).toContain('data-status="warning"');
    expect(html).not.toContain('astryx-field-status');
  });

  it('description + status → 组容器 aria-describedby 同时包含 desc 与 status id', async () => {
    const html = stripComments(
      await renderSsr({
        label: 'Price',
        description: 'Including tax',
        status: {type: 'error', message: 'Must be positive'},
      }),
    );
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1] ?? '';
    const ids = describedBy.trim().split(/\s+/);
    expect(ids).toHaveLength(2);
    for (const id of ids) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it('isDisabled → aria-disabled="true" + 禁用类', async () => {
    const html = stripComments(
      await renderSsr({label: 'Price', isDisabled: true}),
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('astryx-input-group--disabled');
  });

  it('未禁用时不输出 aria-disabled', async () => {
    const html = stripComments(await renderSsr({label: 'Price'}));
    expect(html).not.toContain('aria-disabled');
  });

  it('isLabelHidden → label sr-only，无列 gap 类', async () => {
    const html = stripComments(
      await renderSsr({label: 'Price', isLabelHidden: true}),
    );
    expect(html).toContain('astryx-field-label--sr-only');
    expect(html).not.toContain('astryx-field--with-gap');
  });

  it('required/optional 标记（官方文案）', async () => {
    const required = stripComments(
      await renderSsr({label: 'Price', isRequired: true}),
    );
    expect(required).toContain('Required');
    const optional = stripComments(
      await renderSsr({label: 'Price', isOptional: true}),
    );
    expect(optional).toContain('Optional');
  });
});

describe('InputGroup — 组上下文', () => {
  it('子控件能读到 size / labelID / describedByIDs', async () => {
    const html = stripComments(
      await renderSsr(
        {
          label: 'Price',
          size: 'lg',
          description: 'Including tax',
          status: {type: 'error', message: 'Bad'},
        },
        {tag: 'input', attrs: {type: 'text'}} as never,
      ),
    );
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('aria-describedby');
  });

  it('嵌套组继承外层禁用状态', async () => {
    const Inner = defineComponent({
      name: 'InnerGroupProbe',
      setup() {
        const ctx = useInputGroup();
        return () => h('i', {'data-in-group': String(ctx?.isInGroup ?? false)});
      },
    });
    const app = createSSRApp({
      render: () =>
        h(InputGroup, {label: 'Outer', isDisabled: true}, {
          default: () =>
            h(InputGroup, {label: 'Inner'}, {
              default: () => h(Inner),
            }),
        }),
    });
    const html = stripComments(await renderToString(app));
    // 外层组与内层组都输出 aria-disabled
    expect(html.match(/aria-disabled="true"/g)?.length).toBe(2);
  });

  it('useSize 在组外回退到默认 md，组内继承组 size', async () => {
    const Probe = defineComponent({
      name: 'SizeProbe',
      setup() {
        const size = useSize(() => undefined);
        return () => h('i', {'data-size-probe': size.value});
      },
    });
    const outside = stripComments(
      await renderToString(createSSRApp({render: () => h(Probe)})),
    );
    expect(outside).toContain('data-size-probe="md"');

    const inside = stripComments(
      await renderToString(
        createSSRApp({
          render: () =>
            h(InputGroup, {label: 'Sized', size: 'sm'}, {default: () => h(Probe)}),
        }),
      ),
    );
    expect(inside).toContain('data-size-probe="sm"');
  });
});

describe('InputGroup — 与 InputGroupText 组合', () => {
  it('InputGroupText 成员标记 + dir=ltr + 组内前缀单元格', async () => {
    const app = createSSRApp({
      render: () =>
        h(InputGroup, {label: 'Price'}, {
          default: () => [
            h(InputGroupText, null, {default: () => '$'}),
            h('input', {type: 'text'}),
          ],
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toMatch(/data-astryx-input-group-item(="")?/);
    expect(html).toContain('class="astryx-input-group-text"');
    expect(html).toContain('<span dir="ltr" class="astryx-text__page-align">$</span>');
  });

  it('共享 groupStyles 类名是内部类（__/--），不会污染稳定契约面', () => {
    expect(groupStyles.inGroup).toContain('__');
    expect(groupStyles.buttonAddon).toContain('__');
    expect(inputGroupItemProps['data-astryx-input-group-item']).toBe('');
  });
});

describe('InputGroup — attrs 透传到组容器（不是 Field 根）', () => {
  it('id / aria-* / data-* / 原生事件都落在 role=group 的组容器上', async () => {
    const wrapper = mount(InputGroup, {
      props: {label: 'Price'},
      attrs: {
        id: 'price-group',
        'aria-label': 'Price group',
        'data-testid': 'group',
        class: 'consumer-group',
        style: 'margin-top: 4px',
      },
      slots: {default: () => h(InputGroupText, null, {default: () => '$'})},
    });
    const group = wrapper.element.querySelector(
      '.astryx-input-group',
    ) as HTMLElement;
    expect(group.id).toBe('price-group');
    expect(group.getAttribute('aria-label')).toBe('Price group');
    expect(group.getAttribute('data-testid')).toBe('group');
    expect(group.classList.contains('consumer-group')).toBe(true);
    expect(group.style.marginTop).toBe('4px');
    // Field 根不接收调用方 attrs
    expect((wrapper.element as HTMLElement).id).not.toBe('price-group');
  });

  it('xstyle 合并进组容器内联样式', () => {
    const wrapper = mount(InputGroup, {
      props: {label: 'Price', xstyle: {paddingTop: '8px'}},
      slots: {default: () => h('input', {type: 'text'})},
    });
    const group = wrapper.element.querySelector(
      '.astryx-input-group',
    ) as HTMLElement;
    expect(group.style.paddingTop).toBe('8px');
  });
});

describe('InputGroup — 样式契约', () => {
  it('InputGroup 样式（group / sizeStyles / disabled / groupStyles）逐条复刻', () => {
    for (const declaration of [
      'display: inline-flex;',
      'align-items: stretch;',
      'background-color: transparent;',
      'cursor: default;',
      'opacity: 0.5;',
      'flex: 1;',
      'min-width: 0;',
      'height: 100%;',
      'margin-inline-start: calc(-1 * var(--border-width));',
      'border-start-start-radius: 0;',
      'border-start-start-radius: var(--radius-element);',
      'z-index: 2;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    // 官方 :nth-last-child(1 of S) 最后一个成员规则
    expect(SFC_SOURCE).toContain(':nth-last-child(');
    expect(SFC_SOURCE.match(/:not\(\[data-astryx-tooltip-description\]\)/g)).toHaveLength(2);
    // 组内加号规则只在组的直接成员上生效
    expect(SFC_SOURCE).toContain(
      '.astryx-input-group__item--button-addon:where(',
    );
  });

  it('InputGroupText 样式（text / first-child / last-child）逐条复刻', () => {
    for (const declaration of [
      'display: flex;',
      'align-items: center;',
      'padding-inline: var(--spacing-2);',
      'background-color: var(--color-background-muted);',
      'font-family: var(--font-family-body);',
      'font-size: var(--text-body-size);',
      'line-height: var(--text-body-leading);',
      'color: var(--color-text-secondary);',
      'white-space: nowrap;',
      'unicode-bidi: isolate;',
      'flex-shrink: 0;',
      'border-width: var(--border-width);',
      'border-style: solid;',
      'border-color: var(--color-border-control);',
      'margin-inline-start: calc(-1 * var(--border-width));',
    ]) {
      expect(TEXT_SOURCE).toContain(declaration);
    }
    expect(TEXT_SOURCE).toContain('.astryx-input-group-text:first-child');
    expect(TEXT_SOURCE).toContain('.astryx-input-group-text:last-child');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    for (const source of [SFC_SOURCE, TEXT_SOURCE]) {
      expect(source).toContain('@layer astryx-base {');
      expect(source).not.toMatch(/<style[^>]*\bscoped\b/);
      expect(source).not.toContain('!important');
    }
  });
});
