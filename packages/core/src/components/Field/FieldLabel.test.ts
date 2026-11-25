// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FieldLabel.test.ts
 * @output FieldLabel 的 SSR 结构（label / group label / description / hidden /
 *   required-optional 标记）+ description 点击转发 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、关键 DOM 形状、官方文案逐字、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Field/FieldLabel.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import FieldLabel from './FieldLabel.vue';
import type {FieldLabelProps} from './FieldLabel.types';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Field/FieldLabel.vue'),
  'utf8',
);
const ELEMENT_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Field/FieldLabelElement.vue'),
  'utf8',
);

async function renderSsr(props: FieldLabelProps): Promise<string> {
  const app = createSSRApp({render: () => h(FieldLabel, props)});
  return renderToString(app);
}

describe('FieldLabel — SSR 结构', () => {
  it('默认：<label class="astryx-field-label" for=…> + 文本', async () => {
    const html = await renderSsr({label: 'Email', inputID: 'email'});
    expect(html).toContain('<label');
    expect(html).toContain('class="astryx-field-label"');
    expect(html).toContain('for="email"');
    expect(html).toContain('Email');
  });

  it('isGroupLabel → <span>（不是 <label>），无 for，输出 labelID', async () => {
    const html = await renderSsr({
      label: 'Notifications',
      inputID: 'notifications',
      labelID: 'notifications-label',
      isGroupLabel: true,
    });
    expect(html.replace(/<!--[\s\S]*?-->/g, '').startsWith('<span')).toBe(true);
    expect(html).not.toContain('<label');
    expect(html).not.toContain('for=');
    expect(html).toContain('id="notifications-label"');
  });

  it('isRequired → 「 ∙ Required」标记（aria-hidden 分隔符 + 英文文案）', async () => {
    const html = await renderSsr({label: 'Email', inputID: 'email', isRequired: true});
    expect(html).toContain('<span aria-hidden="true"> ∙ </span>Required');
  });

  it('isOptional → 「 ∙ Optional」标记', async () => {
    const html = await renderSsr({label: 'Email', inputID: 'email', isOptional: true});
    expect(html).toContain('<span aria-hidden="true"> ∙ </span>Optional');
  });

  it('isOptional 优先于 isRequired（官方语义）', async () => {
    const html = await renderSsr({
      label: 'Email',
      inputID: 'email',
      isOptional: true,
      isRequired: true,
    });
    expect(html).toContain('Optional');
    expect(html).not.toContain('Required');
  });

  it('description → 组包裹 div + label + 独立 span（description 在 label 外）', async () => {
    const html = await renderSsr({
      label: 'Email',
      inputID: 'email',
      description: 'We will never share your email',
      descriptionID: 'email-desc',
    });
    expect(html).toContain('astryx-field-label__group');
    expect(html).toContain('<span id="email-desc"');
    expect(html).toContain('We will never share your email');
  });

  it('isLabelHidden → label 与 description 都 sr-only，且组包裹 display:contents', async () => {
    const html = await renderSsr({
      label: 'Email',
      inputID: 'email',
      description: 'Hidden description',
      descriptionID: 'email-desc',
      isLabelHidden: true,
    });
    expect(html).toContain('astryx-field-label--sr-only');
    expect(html).toContain('astryx-field-label__group--hidden');
  });

  it('labelIcon 语义名 → Icon（aria-hidden，data-size=sm，data-color=inherit）', async () => {
    const html = await renderSsr({label: 'Search', inputID: 'search', labelIcon: 'search'});
    expect(html).toContain('astryx-icon');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-color="inherit"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('labelTooltip → 渲染真实 InfoTip（可访问名 / describedby / 未展开）', async () => {
    const html = await renderSsr({
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'More info about email',
    });
    expect(html).toContain('astryx-info-tip__trigger');
    expect(html).toContain('aria-label="About Email"');
    expect(html).toContain('type="button"');
    // 官方 InfoTip：aria-expanded 未钉住为 false；aria-describedby 指向 tooltip 层 id。
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/aria-describedby="[^"]+"/);
    // 关闭态不渲染 tooltip 表面。
    expect(html).not.toContain('role="tooltip"');
  });

  it('labelTooltip + isLabelHidden → info 按钮套隐藏类（不占布局位）', async () => {
    const html = await renderSsr({
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'Hidden help',
      isLabelHidden: true,
    });
    expect(html).toContain('astryx-field-label__info-tip--hidden');
    expect(html).toContain('astryx-field-label__row--hidden');
  });
});

describe('FieldLabel — description 点击转发', () => {
  it('点击 description 聚焦 inputID 指向的文本控件', async () => {
    const input = document.createElement('input');
    input.id = 'forward-email';
    input.type = 'text';
    document.body.appendChild(input);
    const wrapper = mount(FieldLabel, {
      props: {
        label: 'Email',
        inputID: 'forward-email',
        description: 'Clickable description',
        descriptionID: 'forward-desc',
      },
      attachTo: document.body,
    });
    const description = wrapper.element.parentElement?.querySelector(
      '.astryx-field-label__description',
    ) as HTMLElement | null;
    expect(description).not.toBeNull();
    description?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    expect(document.activeElement).toBe(input);
    wrapper.unmount();
    input.remove();
  });

  it('group label 的 description 不转发点击（没有单一控件）', async () => {
    const input = document.createElement('input');
    input.id = 'group-control';
    document.body.appendChild(input);
    const wrapper = mount(FieldLabel, {
      props: {
        label: 'Group',
        inputID: 'group-control',
        isGroupLabel: true,
        description: 'Group description',
        descriptionID: 'group-desc',
      },
      attachTo: document.body,
    });
    const description = wrapper.element.parentElement?.querySelector(
      '.astryx-field-label__description',
    ) as HTMLElement | null;
    description?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    expect(document.activeElement).not.toBe(input);
    wrapper.unmount();
    input.remove();
  });

  it('挂载后 description 带 data-pressable-container 标记（SSR 不输出）', () => {
    const wrapper = mount(FieldLabel, {
      props: {
        label: 'Email',
        inputID: 'email',
        description: 'Description',
        descriptionID: 'email-desc',
      },
      attachTo: document.body,
    });
    const description = wrapper.element.parentElement?.querySelector(
      '.astryx-field-label__description',
    ) as HTMLElement | null;
    expect(description?.getAttribute('data-pressable-container')).toBe('true');
    wrapper.unmount();
  });
});

describe('FieldLabel — 样式契约', () => {
  it('label 元素样式（label / labelDisabled / srOnly / optionalRequired）逐条复刻', () => {
    for (const declaration of [
      'display: flex;',
      'align-items: center;',
      'gap: var(--spacing-1);',
      'font-family: var(--font-family-body);',
      'font-size: var(--text-label-size);',
      'line-height: var(--text-label-leading);',
      'font-weight: var(--font-weight-semibold);',
      'color: var(--color-text-primary);',
      'cursor: pointer;',
      'color: var(--color-text-disabled);',
      'clip: rect(0, 0, 0, 0);',
      'position: absolute;',
      'font-size: var(--text-supporting-size);',
      'color: var(--color-text-secondary);',
    ]) {
      expect(ELEMENT_SOURCE).toContain(declaration);
    }
  });

  it('外层样式（labelGroup / labelRow / description）逐条复刻', () => {
    for (const declaration of [
      'display: flex;',
      'flex-direction: column;',
      'display: contents;',
      'display: inline-flex;',
      'vertical-align: top;',
      'font-weight: var(--font-weight-normal);',
      'cursor: pointer;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    for (const source of [SFC_SOURCE, ELEMENT_SOURCE]) {
      expect(source).toContain('@layer astryx-base {');
      expect(source).not.toMatch(/<style[^>]*\bscoped\b/);
      expect(source).not.toContain('!important');
    }
  });
});
