// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DateInput.test.ts
 * @output SSR 冒烟 + 枚举 data-* + 受控/非受控 + 输入解析/校验 + 弹层选择 +
 *   键盘 + clear
 * @position 契约 §7：SSR 不抛错、每个枚举值、关键交互、v-model。
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, type VueWrapper} from '@vue/test-utils';

import {__resetLiveRegionsForTest} from '../../composables/useAnnounce';
import {__resetDevWarnings} from '../../composables/devWarning';
import DateInput from './DateInput.vue';
import {InternationalizationProvider} from '../InternationalizationProvider';
import type {DateInputEntryError} from './DateInput.types';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DateInput, props as never)});
  return renderToString(app);
}

const mounted: VueWrapper[] = [];
function mountInput(props: Record<string, unknown>) {
  const wrapper = mount(DateInput, {
    props: props as never,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
}
afterEach(() => {
  while (mounted.length > 0) {
    mounted.pop()?.unmount();
  }
  __resetLiveRegionsForTest();
  document.body.innerHTML = '';
});

function InputMountHelper(props: Record<string, unknown>): VueWrapper {
  return mountInput(props);
}

function inputOf(wrapper: VueWrapper): HTMLInputElement {
  return wrapper.element.querySelector('.astryx-date-input__input')!;
}

async function type(wrapper: VueWrapper, text: string): Promise<void> {
  const input = inputOf(wrapper);
  input.value = text;
  // Dispatch in the same tick: a re-render would reset the DOM value to the
  // bound display text (the field is controlled by its own state).
  input.dispatchEvent(new Event('input', {bubbles: true}));
  await wrapper.vm.$nextTick();
}

describe('DateInput busy announcements', () => {
  it.each(['popover', 'native', 'bottom-sheet'])('announces a busy start in the %s presentation', async presentation => {
    const wrapper = mountInput({label: 'Event date', presentation});
    await wrapper.setProps({isLoading: true});
    await vi.waitFor(() => {
      expect(wrapper.find('input[aria-busy="true"]').exists()).toBe(true);
      expect(document.querySelector('[data-astryx-live-region][aria-live="polite"]')?.textContent).toBe('Loading');
    });
  });
});

describe('DateInput — SSR', () => {
  it('渲染 Field 外壳 + .astryx-date-input + combobox input 与 label 连线', async () => {
    const html = await renderSsr({label: 'Event date', value: '2026-03-21'});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-field-label');
    expect(html).toMatch(/<label[^>]*for="v-\d+"/);
    expect(html).toContain('class="astryx-date-input');
    expect(html).toContain('data-size="md"');
    expect(html).toMatch(/<input[^>]*role="combobox"/);
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/value="March 21, 2026"/);
    expect(html).toContain('astryx-date-input-toggle-icon');
    expect(html).toContain('data-state="collapsed"');
    expect(html).toContain('placeholder="Select a date"');
    expect(html).not.toContain('data-status');
    expect(html).not.toContain('data-disabled');
  });

  it.each<[string]>([['sm'], ['md'], ['lg']])(
    'size="%s" → data-size + 尺寸类',
    async size => {
      const html = await renderSsr({label: 'D', size});
      expect(html).toContain(`data-size="${size}"`);
      expect(html).toContain(`astryx-date-input--size-${size}`);
    },
  );

  it.each<[string]>([['error'], ['warning'], ['success']])(
    'status="%s" → data-status + 状态图标',
    async type => {
      const html = await renderSsr({
        label: 'D',
        status: {type, message: 'm'},
      });
      expect(html).toContain(`data-status="${type}"`);
      expect(html).toContain('astryx-input-status-icon');
      expect(html).toContain('m');
    },
  );

  it('disabled → aria-disabled + readonly + data-disabled，且不写原生 disabled', async () => {
    const html = await renderSsr({label: 'D', value: '2026-03-21', isDisabled: true});
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/readonly/);
    expect(html).not.toMatch(/<input[^>]*\sdisabled(=|"|\s|>)/);
  });

  it('isRequired → aria-required + label Required 标记', async () => {
    const html = await renderSsr({label: 'D', isRequired: true});
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('Required');
  });

  it('isOptional → label Optional 标记、无 aria-required', async () => {
    const html = await renderSsr({label: 'D', isOptional: true});
    expect(html).toContain('Optional');
    expect(html).not.toContain('aria-required');
  });

  it.each<[string, string]>([
    ['date', 'Mar 21, 2026'],
    ['date_long', 'March 21, 2026'],
    ['date_weekday', 'Sat, Mar 21, 2026'],
    ['system_date', '2026-03-21'],
  ])('format="%s" → 显示 "%s"', async (format, expected) => {
    const html = await renderSsr({label: 'D', value: '2026-03-21', format});
    expect(html).toContain(`value="${expected}"`);
  });

  it('isLoading → aria-busy + Spinner，且 aria-disabled/readonly', async () => {
    const html = await renderSsr({label: 'D', value: '2026-03-21', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
    expect(html).toContain('aria-disabled="true"');
  });

  it('SSR 不渲染打开态弹层（只有惰性 template 哨兵）', async () => {
    const html = await renderSsr({label: 'D', value: '2026-03-21'});
    expect(html).toContain('<template></template>');
    expect(html).not.toContain('role="dialog"');
  });
});

describe('DateInput — 受控/非受控', () => {
  it('value 受控：外部变化更新显示文本', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    expect(inputOf(wrapper).value).toBe('March 21, 2026');
    await wrapper.setProps({value: '2026-04-01'});
    expect(inputOf(wrapper).value).toBe('April 1, 2026');
  });

  it('defaultValue 非受控：初始显示 + 输入提交后 update:value', async () => {
    const wrapper = mountInput({label: 'D', defaultValue: '2026-03-21'});
    expect(inputOf(wrapper).value).toBe('March 21, 2026');
    await type(wrapper, '2026-12-25');
    inputOf(wrapper).dispatchEvent(new Event('blur'));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-12-25']);
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['2026-12-25']);
    expect(wrapper.emitted('onChange')).toBeUndefined();
  });

  it('v-model:value 形状：update:value + change 携带 ISO', async () => {
    const wrapper = mountInput({label: 'D'});
    await type(wrapper, 'March 21, 2026');
    await wrapper.vm.$nextTick();
    // Typing a complete date reports it immediately (official behavior).
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-21']);
  });
});

describe('DateInput — 输入解析与校验', () => {
  it('多种可读写法都解析为同一 ISO', async () => {
    const cases: Array<[string, string]> = [
      ['2026-03-21', '2026-03-21'],
      ['3/21/2026', '2026-03-21'],
      ['March 21, 2026', '2026-03-21'],
      ['21 March 2026', '2026-03-21'],
      ['Mar 21 2026', '2026-03-21'],
    ];
    for (const [text, expected] of cases) {
      const wrapper = mountInput({label: 'D'});
      await type(wrapper, text);
      await wrapper.vm.$nextTick();
      expect(wrapper.emitted('update:value')?.at(-1), text).toEqual([expected]);
      wrapper.unmount();
      mounted.splice(mounted.indexOf(wrapper), 1);
    }
  });

  it('无法识读的文本在 Enter 后显示字段错误 + aria-invalid', async () => {
    const wrapper = mountInput({label: 'D'});
    await type(wrapper, 'holiday');
    expect(wrapper.element.querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
    const input = inputOf(wrapper);
    input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(
      wrapper.element.querySelector('.astryx-field-status')?.textContent,
    ).toContain('Invalid date');
  });

  it('超出 max 的完整日期在 complete 行为下立即报错', async () => {
    const errors: Array<DateInputEntryError | null> = [];
    const wrapper = mountInput({
      label: 'D',
      max: '2026-12-31',
      onEntryErrorChange: (error: DateInputEntryError | null) => errors.push(error),
    });
    await type(wrapper, '2027-01-01');
    await wrapper.vm.$nextTick();
    expect(errors).toHaveLength(1);
    expect(errors.at(-1)?.kind).toBe('outOfRange');
    expect(errors.at(-1)?.date).toBe('2027-01-01');
    expect(wrapper.emitted('entryErrorChange')).toHaveLength(1);
    expect(
      wrapper.element.querySelector('.astryx-field-status')?.textContent,
    ).toContain('Enter a date on or before December 31, 2026');
  });

  it('不存在的日期（2/30）报 nonexistent', async () => {
    const errors: Array<DateInputEntryError | null> = [];
    const wrapper = mountInput({
      label: 'D',
      onEntryErrorChange: (error: DateInputEntryError | null) => errors.push(error),
    });
    await type(wrapper, '2026-02-30');
    await wrapper.vm.$nextTick();
    expect(errors.at(-1)?.kind).toBe('nonexistent');
  });

  it('dateConstraints 排除的日期报 unavailable', async () => {
    const errors: Array<DateInputEntryError | null> = [];
    const wrapper = mountInput({
      label: 'D',
      dateConstraints: [(date: Date) => date.getDay() !== 0],
      onEntryErrorChange: (error: DateInputEntryError | null) => errors.push(error),
    });
    await type(wrapper, '2026-03-22');
    await wrapper.vm.$nextTick();
    expect(errors.at(-1)?.kind).toBe('unavailable');
  });

  it('输入中（不完整）不报告，enterErrorBehavior=blur-or-enter 时 Enter 才显示', async () => {
    const wrapper = mountInput({label: 'D', entryErrorBehavior: 'blur-or-enter'});
    await type(wrapper, '2026-02');
    expect(wrapper.element.querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
    const input = inputOf(wrapper);
    input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('DateInput — 日历弹层', () => {
  it('点击日历按钮打开 dialog，Arrow/Escape 键盘行为', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(inputOf(wrapper).getAttribute('aria-expanded')).toBe('true');
    expect(inputOf(wrapper).getAttribute('aria-controls')).toBeTruthy();
    // Escape closes and returns focus to the input.
    inputOf(wrapper).dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(inputOf(wrapper).getAttribute('aria-expanded')).toBe('false');
  });

  it('ArrowDown 打开弹层且焦点留在 input（skipAutoFocus）', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    inputOf(wrapper).focus();
    inputOf(wrapper).dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}),
    );
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(inputOf(wrapper).getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(inputOf(wrapper));
  });

  it('弹层渲染 6×7 网格与 weekday 头，选中日期 aria-selected', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.querySelectorAll('[role="row"]').length).toBe(7);
    expect(dialog.querySelectorAll('button[data-date]').length).toBe(42);
    expect(dialog.querySelector('[role="columnheader"]')?.textContent).toBe('Sun');
    const selectedCell = dialog.querySelector('[aria-selected="true"]');
    expect(selectedCell?.querySelector('button')?.getAttribute('data-date')).toBe(
      '2026-03-21',
    );
    expect(selectedCell?.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Saturday, March 21, 2026, selected',
    );
  });

  it('weekStartsOn="mon" 旋转 weekday 头', async () => {
    const wrapper = mountInput({label: 'D', weekStartsOn: 'mon'});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.querySelector('[role="columnheader"]')?.textContent).toBe('Mon');
  });

  it('点击日期写值、关闭弹层并触发 update:value', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const day = document.querySelector<HTMLButtonElement>(
      '[role="dialog"] button[data-date="2026-03-25"]',
    )!;
    day.click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-25']);
    expect(inputOf(wrapper).getAttribute('aria-expanded')).toBe('false');
  });

  it('月份导航：next 按钮切到下个月', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21'});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const next = document.querySelector<HTMLElement>('[role="dialog"] [data-nav="next"]')!;
    next.click();
    await wrapper.vm.$nextTick();
    expect(document.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe(
      'April 2026',
    );
  });

  it('min/max/dateConstraints 禁用不可选日期', async () => {
    const wrapper = mountInput({
      label: 'D',
      min: '2026-03-10',
      max: '2026-03-20',
      value: '2026-03-15',
    });
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const before = document.querySelector<HTMLButtonElement>(
      '[role="dialog"] button[data-date="2026-03-09"]',
    )!;
    const inside = document.querySelector<HTMLButtonElement>(
      '[role="dialog"] button[data-date="2026-03-15"]',
    )!;
    expect(before.getAttribute('aria-disabled')).toBe('true');
    expect(inside.getAttribute('aria-disabled')).toBeNull();
  });

  it('numberOfMonths=2 渲染两个月', async () => {
    const wrapper = mountInput({label: 'D', value: '2026-03-21', numberOfMonths: 2});
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const grids = document.querySelectorAll('[role="dialog"] [role="grid"]');
    expect(grids.length).toBe(2);
    expect(grids[0]?.getAttribute('aria-label')).toBe('March 2026');
    expect(grids[1]?.getAttribute('aria-label')).toBe('April 2026');
  });
});

describe('DateInput — clear 与禁用', () => {
  it('hasClear + 有值：点击清除按钮写 undefined 并把焦点还给 input', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      hasClear: true,
    });
    const clear = (wrapper.element as HTMLElement).querySelector(
      '.astryx-input-clear-button',
    );
    expect(clear).not.toBeNull();
    (clear as HTMLElement).click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([undefined]);
    expect(document.activeElement).toBe(inputOf(wrapper));
  });

  it('isDisabled 时不可打开弹层、不显示清除按钮', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      isDisabled: true,
      hasClear: true,
    });
    expect(wrapper.element.querySelector('.astryx-input-clear-button')).toBeNull();
    (wrapper.element.querySelector('.astryx-date-input__toggle') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    expect(inputOf(wrapper).getAttribute('aria-expanded')).toBe('false');
  });
});

describe('DateInput — 表面切换（native / bottom-sheet）', () => {
  it('默认 presentation 在 SSR 渲染 typed pointer surface（combobox + text input）', async () => {
    const html = await renderSsr({label: 'D', value: '2026-03-21'});
    expect(html).toMatch(/<input[^>]*role="combobox"/);
    expect(html).toMatch(/<input[^>]*type="text"/);
  });

  it('presentation="native" → 渲染 <input type="date"> + overlay 文本，无 combobox', async () => {
    const html = await renderSsr({
      label: 'D',
      value: '2026-03-21',
      presentation: 'native',
    });
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).toContain('value="2026-03-21"');
    expect(html).not.toMatch(/<input[^>]*role="combobox"/);
    // overlay 自绘文本（format 生效）
    expect(html).toContain('March 21, 2026');
    expect(html).toContain('aria-hidden="true"');
    // 无 typed 表面的隐藏 form input
    expect(html).not.toContain('type="hidden"');
  });

  it('presentation="native" 空值 → overlay 显示 placeholder', async () => {
    const html = await renderSsr({label: 'D', presentation: 'native'});
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).toContain('Select a date');
  });

  it('nativePicker="always" → 与 presentation="native" 同一 native 表面', async () => {
    const html = await renderSsr({
      label: 'D',
      value: '2026-03-21',
      nativePicker: 'always',
    });
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).not.toMatch(/<input[^>]*role="combobox"/);
  });

  it('presentation="bottom-sheet" → 关闭态是与 pointer 同壳的只读 combobox + BottomSheet', async () => {
    const html = await renderSsr({
      label: 'D',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
    });
    expect(html).toMatch(/<input[^>]*role="combobox"/);
    expect(html).toMatch(/<input[^>]*readonly/);
    expect(html).toContain('inputmode="none"');
    expect(html).toContain('aria-haspopup="dialog"');
    // BottomSheet 的 dialog 在关闭态也挂载（与官方一致）
    expect(html).toContain('<dialog');
  });

  it('native 表面：原生 input 事件提交 update:value（超范围日期被拒绝）', async () => {
    const wrapper = mountInput({
      label: 'D',
      presentation: 'native',
      min: '2026-03-01',
      max: '2026-03-31',
    });
    const nativeInput = wrapper.element.querySelector(
      '.astryx-date-input__native-input',
    ) as HTMLInputElement;
    expect(nativeInput.type).toBe('date');

    nativeInput.value = '2026-03-21';
    nativeInput.dispatchEvent(new Event('input', {bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-21']);

    nativeInput.value = '2026-04-05';
    nativeInput.dispatchEvent(new Event('input', {bubbles: true}));
    await wrapper.vm.$nextTick();
    // 拒绝：值不变，并给出 error 状态
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-21']);
  });

  it('keyboard 触发 native picker：Enter/blur 提交拒绝态（aria-invalid）', async () => {
    const wrapper = mountInput({
      label: 'D',
      presentation: 'native',
      min: '2026-03-01',
      max: '2026-03-31',
    });
    const nativeInput = wrapper.element.querySelector(
      '.astryx-date-input__native-input',
    ) as HTMLInputElement;
    nativeInput.value = '2026-04-05';
    nativeInput.dispatchEvent(new Event('input', {bubbles: true}));
    nativeInput.dispatchEvent(new Event('blur', {bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(nativeInput.getAttribute('aria-invalid')).toBe('true');
  });

  it('native clear 不直接清拒绝：受控 value 未接受清除时拒绝态保留', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      min: '2026-03-01',
      max: '2026-03-31',
      presentation: 'native',
      hasClear: true,
    });
    const nativeInput = wrapper.element.querySelector(
      '.astryx-date-input__native-input',
    ) as HTMLInputElement;
    nativeInput.value = '2026-04-05';
    nativeInput.dispatchEvent(new Event('input', {bubbles: true}));
    nativeInput.dispatchEvent(new Event('blur', {bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(nativeInput.getAttribute('aria-invalid')).toBe('true');

    const clear = wrapper.element.querySelector(
      '.astryx-input-clear-button',
    ) as HTMLButtonElement;
    clear.click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([undefined]);
    expect(nativeInput.getAttribute('aria-invalid')).toBe('true');
  });

  it('native 控件保持 uncontrolled：无关重渲染不覆盖用户尚未提交的 DOM 值', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      presentation: 'native',
    });
    const nativeInput = wrapper.element.querySelector(
      '.astryx-date-input__native-input',
    ) as HTMLInputElement;
    nativeInput.value = '2026-03-22';
    await wrapper.setProps({description: 'force a rerender'});
    await wrapper.vm.$nextTick();
    expect(nativeInput.value).toBe('2026-03-22');
  });

  it('native 聚焦（picker 打开）时外部 value 不物理写回，blur 仍按官方调和', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      presentation: 'native',
    });
    const nativeInput = wrapper.element.querySelector(
      '.astryx-date-input__native-input',
    ) as HTMLInputElement;
    nativeInput.focus();
    nativeInput.dispatchEvent(new Event('focus', {bubbles: true}));
    nativeInput.value = '2026-03-22';

    await wrapper.setProps({value: '2026-03-25'});
    await wrapper.vm.$nextTick();
    expect(nativeInput.value).toBe('2026-03-22');

    nativeInput.dispatchEvent(new Event('blur', {bubbles: true}));
    await wrapper.vm.$nextTick();
    // blur 先把 DOM 中的用户编辑作为一次提交报告，再由 effect 同步渲染值。
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-22']);
  });

  it('presentation="bottom-sheet" 的关闭态输入不接受键入（readOnly）', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
    });
    const input = wrapper.element.querySelector(
      '.astryx-date-input__touch-input',
    ) as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    expect(input.inputMode).toBe('none');
  });

  it('presentation="native" + 非 Gregorian：veto 到 Astryx 表面并 warnOnce', async () => {
    __resetDevWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const first = mountInput({
        label: 'D',
        presentation: 'native',
        calendar: 'persian',
      });
      await first.vm.$nextTick();
      mountInput({
        label: 'D2',
        presentation: 'native',
        calendar: 'persian',
      });
      await first.vm.$nextTick();

      // 否决后 SSR/细指针客户端走 typed desktop 表面，而不是 OS date 控件。
      expect(first.element.querySelector('input[type="date"]')).toBeNull();
      expect(first.element.querySelector('.astryx-date-input__input')).not.toBeNull();
      const nativeWarnings = warn.mock.calls.filter(([message]) =>
        String(message).includes('native date control shows only Gregorian'),
      );
      expect(nativeWarnings).toHaveLength(1);
      expect(String(nativeWarnings[0]?.[0])).toContain('DateInput:');
      expect(String(nativeWarnings[0]?.[0])).toContain('presentation="native"');
    } finally {
      warn.mockRestore();
      __resetDevWarnings();
    }
  });
});

describe('DateInput — sheet 表面交互（最小可用）', () => {
  // jsdom has no layout. The month window mounts after width is measured.
  let restoreWidth: (() => void) | undefined;
  beforeEach(() => {
    const originalWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')?.get;
    const spy = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
      return this.getAttribute('data-scroller') === 'months' ? 360 : (originalWidth?.call(this) ?? 0);
    });
    restoreWidth = () => spy.mockRestore();
  });
  afterEach(() => restoreWidth?.());

  function touchInputOf(wrapper: VueWrapper): HTMLInputElement {
    return wrapper.element.querySelector('.astryx-date-input__touch-input')!;
  }

  async function openDateSheet(wrapper: VueWrapper): Promise<void> {
    touchInputOf(wrapper).dispatchEvent(new Event('click', {bubbles: true}));
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();
  }

  function touchTitleOf(wrapper: VueWrapper): HTMLElement {
    return wrapper.element.querySelector('.astryx-date-input__touch-title')!;
  }

  function isoLocal(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function monthLabel(date: Date): string {
    return new Intl.DateTimeFormat('en', {month: 'long', year: 'numeric'}).format(date);
  }

  it('点击输入/图标打开 BottomSheet 并渲染触摸表面（月网格 + 轮盘面板）', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
    });
    const input = wrapper.element.querySelector(
      '.astryx-date-input__touch-input',
    ) as HTMLInputElement;
    input.dispatchEvent(new Event('click', {bubbles: true}));
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();
    expect(wrapper.element.querySelector('.astryx-date-input__touch-surface')).not.toBeNull();
    const day = wrapper.element.querySelector('.astryx-date-input__month-day') as HTMLElement;
    expect(day).not.toBeNull();
    // 标题点开年月轮盘面板
    const title = wrapper.element.querySelector(
      '.astryx-date-input__touch-title',
    ) as HTMLButtonElement;
    title.click();
    await wrapper.vm.$nextTick();
    expect(title.getAttribute('aria-expanded')).toBe('true');
  });

  it('点击月份里的日期提交 update:value', async () => {
    const wrapper = InputMountHelper({
      label: 'D',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
    });
    const input = wrapper.element.querySelector(
      '.astryx-date-input__touch-input',
    ) as HTMLInputElement;
    input.dispatchEvent(new Event('click', {bubbles: true}));
    await wrapper.vm.$nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();
    const days = wrapper.element.querySelectorAll('.astryx-date-input__month-day');
    // 选 3 月 25 日（当前 pane 内、非 outside）
    const target = Array.from(days as NodeListOf<HTMLElement>).find(
      el => el.getAttribute('data-date') === '2026-03-25',
    );
    expect(target).toBeTruthy();
    target!.click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2026-03-25']);
  });

  it('Reset 清空值并把月份导航回当前月', async () => {
    const today = new Date();
    const selectedDate = new Date(today.getFullYear(), today.getMonth() - 2, 15);
    const wrapper = mountInput({
      label: 'D',
      defaultValue: isoLocal(selectedDate),
      presentation: 'bottom-sheet',
    });
    await openDateSheet(wrapper);
    expect(touchTitleOf(wrapper).textContent).toContain(monthLabel(selectedDate));

    const reset = wrapper.element.querySelector(
      '[data-action="reset"] button',
    ) as HTMLButtonElement;
    reset.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([undefined]);
    expect(touchInputOf(wrapper).value).toBe('');
    expect(touchTitleOf(wrapper).textContent).toContain(monthLabel(today));
  });

  it('Reset 在当前月被 min/max 排除时只清空、不滚动', async () => {
    const today = new Date();
    const selectedDate = new Date(today.getFullYear(), today.getMonth() - 2, 15);
    const maxDate = new Date(today.getFullYear(), today.getMonth(), 0);
    const wrapper = mountInput({
      label: 'D',
      defaultValue: isoLocal(selectedDate),
      max: isoLocal(maxDate),
      presentation: 'bottom-sheet',
    });
    await openDateSheet(wrapper);
    expect(touchTitleOf(wrapper).textContent).toContain(monthLabel(selectedDate));

    const reset = wrapper.element.querySelector(
      '[data-action="reset"] button',
    ) as HTMLButtonElement;
    reset.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([undefined]);
    expect(touchInputOf(wrapper).value).toBe('');
    expect(touchTitleOf(wrapper).textContent).toContain(monthLabel(selectedDate));
  });

  it('isDisabled 后 Reset 不清空也不导航', async () => {
    const today = new Date();
    const selectedDate = new Date(today.getFullYear(), today.getMonth() - 2, 15);
    const wrapper = mountInput({
      label: 'D',
      defaultValue: isoLocal(selectedDate),
      presentation: 'bottom-sheet',
    });
    await openDateSheet(wrapper);
    await wrapper.setProps({isDisabled: true});

    const beforeTitle = touchTitleOf(wrapper).textContent;
    const reset = wrapper.element.querySelector(
      '[data-action="reset"] button',
    ) as HTMLButtonElement;
    reset.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:value')).toBeUndefined();
    expect(touchInputOf(wrapper).value).not.toBe('');
    expect(touchTitleOf(wrapper).textContent).toBe(beforeTitle);
  });

  it('触摸表面 clear 清空并在下一任务把焦点还给输入框', async () => {
    const wrapper = mountInput({
      label: 'D',
      defaultValue: '2026-03-21',
      hasClear: true,
      presentation: 'bottom-sheet',
    });
    const input = touchInputOf(wrapper);
    const clear = wrapper.element.querySelector(
      '.astryx-input-clear-button',
    ) as HTMLButtonElement;
    clear.focus();
    expect(document.activeElement).toBe(clear);

    clear.click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([undefined]);
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();
    expect(document.activeElement).toBe(input);
  });

  it('calendar 变化通过 key remount 触摸表面', async () => {
    const wrapper = mountInput({
      label: 'D',
      value: '2026-03-21',
      presentation: 'bottom-sheet',
      calendar: 'gregory',
    });
    const before = touchInputOf(wrapper);
    await wrapper.setProps({calendar: 'persian'});
    await wrapper.vm.$nextTick();
    const after = touchInputOf(wrapper);
    expect(after).not.toBe(before);
  });
});

describe('DateInput — 指针自适应（adaptive-native）', () => {
  it('粗指针（pointer: coarse）→ 默认 presentation 在挂载后切到 native 表面', async () => {
    const original = window.matchMedia;
    (window as unknown as {matchMedia: typeof window.matchMedia}).matchMedia = ((
      query: string,
    ) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    })) as unknown as typeof window.matchMedia;
    try {
      const wrapper = mountInput({label: 'D', value: '2026-03-21'});
      await wrapper.vm.$nextTick();
      await new Promise(resolve => setTimeout(resolve, 0));
      await wrapper.vm.$nextTick();
      expect(
        wrapper.element.querySelector('.astryx-date-input__native-input'),
      ).not.toBeNull();
      expect(
        wrapper.element.querySelector('.astryx-date-input__input'),
      ).toBeNull();
    } finally {
      (window as unknown as {matchMedia: typeof window.matchMedia}).matchMedia =
        original;
    }
  });
});

describe('DateInput — statusVariant=tooltip / disabledMessage（Tooltip 表面）', () => {
  it('tooltip 变体 + message → 可聚焦状态按钮 + 输入框 aria-describedby 连线', async () => {
    const html = await renderSsr({
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'error', message: 'Date is in the past'},
      statusVariant: 'tooltip',
    });
    expect(html).toContain('astryx-date-input__status-button');
    expect(html).toContain('aria-label="Error details"');
    // 消息框不渲染（placement 只改变显示位置）。
    expect(html).not.toContain('astryx-field-status');
    // 输入框 aria-describedby 指向状态 tooltip 表面 id。
    const describedBy = html.match(
      /role="combobox"[^>]*aria-describedby="([^"]+)"/,
    )?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`aria-describedby="${describedBy}"`);
  });

  it('tooltip 变体无 message → 普通状态图标（非交互、无 tooltip 连线）', async () => {
    const html = await renderSsr({
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'warning'},
      statusVariant: 'tooltip',
    });
    expect(html).not.toContain('astryx-date-input__status-button');
    expect(html).toContain('astryx-input-status-icon');
  });

  it('hasClear + 有值 → 共享 InputClearButton（目标类 + 上下文可访问名）', async () => {
    const html = await renderSsr({
      label: 'Event date',
      value: '2026-03-21',
      hasClear: true,
    });
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('aria-label="Clear Event date"');
    const root = document.createElement('div');
    root.innerHTML = html;
    const clear = root.querySelector('.astryx-input-clear-button')!;
    expect(clear.getAttribute('aria-label')).toBe('Clear Event date');
    expect(clear.hasAttribute('aria-describedby')).toBe(false);
  });

  it('detached → 状态图标不渲染（消息框自带图标）', async () => {
    const html = await renderSsr({
      label: 'Event date',
      value: '2026-03-21',
      status: {type: 'warning', message: 'Careful'},
      statusVariant: 'detached',
    });
    expect(html).not.toContain('astryx-input-status-icon');
    expect(html).toContain('astryx-field-status');
  });

  it('disabled + disabledMessage → 输入框 aria-describedby 指向禁用原因 tooltip', async () => {
    const html = await renderSsr({
      label: 'Event date',
      value: '2026-03-21',
      isDisabled: true,
      disabledMessage: 'You need the Editor role',
    });
    const describedBy = html.match(
      /role="combobox"[^>]*aria-describedby="([^"]+)"/,
    )?.[1];
    expect(describedBy).toBeTruthy();
    // tooltip 关闭态：不渲染 role="tooltip" 表面。
    expect(html).not.toContain('role="tooltip"');
  });

  it('tooltip 变体在 (hover: none) 设备点击切换钉住（受控 is-open）', async () => {
    const original = window.matchMedia;
    (window as unknown as {matchMedia: typeof window.matchMedia}).matchMedia = ((
      query: string,
    ) => ({
      matches: query === '(hover: none)',
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    })) as unknown as typeof window.matchMedia;
    try {
      const wrapper = mountInput({
        label: 'Event date',
        value: '2026-03-21',
        status: {type: 'error', message: 'Date is in the past'},
        statusVariant: 'tooltip',
      });
      await wrapper.vm.$nextTick();
      const button = wrapper.element.querySelector(
        '.astryx-date-input__status-button',
      ) as HTMLButtonElement;
      expect(button).not.toBeNull();
      button.click();
      await wrapper.vm.$nextTick();
      // 钉住后 tooltip 层渲染为可见表面（role=tooltip）。
      const shown = document.body.querySelector<HTMLElement>('[role="tooltip"]');
      expect(shown).not.toBeNull();
      if (typeof shown?.showPopover === 'function') {
        expect(shown.matches(':popover-open')).toBe(true);
      } else {
        expect(shown?.style.display).not.toBe('none');
      }
      button.click();
      await wrapper.vm.$nextTick();
      // 常驻层（官方 keepsMounted）：关闭后元素仍在 DOM 但隐藏，
      // aria-describedby 的引用不悬空。
      const closed = document.body.querySelector<HTMLElement>('[role="tooltip"]');
      expect(closed).not.toBeNull();
      if (typeof closed?.showPopover === 'function') {
        expect(closed.matches(':popover-open')).toBe(false);
      } else {
        expect(closed?.style.display).toBe('none');
      }
    } finally {
      (window as unknown as {matchMedia: typeof window.matchMedia}).matchMedia =
        original;
    }
  });
});

// ---------------------------------------------------------------------------
// 非 Gregorian 历法（i18n/calendarDateParser + calendarSystem 的原生实现）
// ---------------------------------------------------------------------------

describe('DateInput — 非 Gregorian 历法', () => {
  it.each<[string, string]>([
    ['persian', 'Farvardin 1, 1403 AP'],
    ['hebrew', '10 Adar II 5784 AM'],
    ['islamic-umalqura', 'Ramadan 10, 1445 AH'],
    ['buddhist', 'March 20, 2567 BE'],
    ['japanese', 'March 20, 6 Reiwa'],
    ['roc', 'March 20, 113 Minguo'],
    ['indian', 'Phalguna 30, 1945 Śaka'],
    ['coptic', 'Baramhat 11, 1740 AM'],
    ['ethiopic', 'Megabit 11, 2016 AM'],
    ['chinese', 'Second Month 11, 2024(jia-chen)'],
    ['dangi', 'Second Month 11, 2024(jia-chen)'],
  ])('SSR：calendar="%s" 的显示值按历法格式化', async (calendar, expected) => {
    const html = await renderSsr({
      label: 'D',
      value: '2024-03-20',
      calendar,
      format: 'date_long',
    });
    expect(html).toContain(`value="${expected}"`);
  });

  it('iso8601 显示 Gregorian 文本（官方 labelCalendar 映射）', async () => {
    const html = await renderSsr({
      label: 'D',
      value: '2024-03-20',
      calendar: 'iso8601',
      format: 'date_long',
    });
    expect(html).toContain('value="March 20, 2024"');
  });

  it.each<[string, string]>([
    ['persian', '1/1/1403'],
    ['buddhist', '3/20/2567'],
    ['chinese', '2/11/2024'],
    ['japanese', '3/20/6'],
    ['hebrew', '10 Adar II 5784 AM'],
    ['islamic-umalqura', '9/10/1445'],
  ])('calendar="%s"：键入 "%s" 提交为 2024-03-20', async (calendar, text) => {
    const wrapper = mountInput({label: 'D', calendar});
    await type(wrapper, text);
    // A year typed last is only complete on Enter/blur (official semantics);
    // typing alone commits when the text has already stopped growing.
    if ((wrapper.emitted('update:value') ?? []).length === 0) {
      inputOf(wrapper).dispatchEvent(new Event('blur'));
      await wrapper.vm.$nextTick();
    }
    const emitted = wrapper.emitted('update:value') ?? [];
    expect(emitted.at(-1)).toEqual(['2024-03-20']);
  });

  it('persian：月末边界键入 12/29/1402（不存在的 12/30/1402 被拒）', async () => {
    const wrapper = mountInput({label: 'D', calendar: 'persian'});
    await type(wrapper, '12/29/1402');
    expect((wrapper.emitted('update:value') ?? []).at(-1)).toEqual([
      '2024-03-19',
    ]);
    await type(wrapper, '12/30/1402');
    expect((wrapper.emitted('update:value') ?? []).length).toBe(1);
    expect(wrapper.text()).toContain('Enter a real date');
  });

  it('非 Gregorian 空字段聚焦时给出带历法年代的格式提示', async () => {
    const wrapper = mountInput({label: 'D', calendar: 'persian'});
    const input = inputOf(wrapper);
    input.dispatchEvent(new Event('focus'));
    await wrapper.vm.$nextTick();
    const placeholder = input.getAttribute('placeholder') ?? '';
    expect(placeholder.startsWith('e.g., ')).toBe(true);
    expect(placeholder).toContain('AP');
  });

  it('非 Gregorian 时渲染日历说明（VisuallyHidden + aria-describedby）', async () => {
    const html = await renderSsr({
      label: 'D',
      value: '2024-03-20',
      calendar: 'persian',
    });
    expect(html).toContain('Dates use the Persian Calendar');
    expect(html).toMatch(/aria-describedby="[^"]*v-\d+[^"]*"/);
    // Gregorian 字段不渲染说明（与官方一致）。
    const gregorian = await renderSsr({label: 'D', value: '2024-03-20'});
    expect(gregorian).not.toContain('Dates use the');
  });

  it('触摸表面（bottom-sheet）：月滚动/年月轮盘按历法显示并步进', async () => {
    const wrapper = mountInput({
      label: 'D',
      presentation: 'bottom-sheet',
      calendar: 'persian',
      defaultValue: '2024-03-20',
    });
    const toggle = wrapper.element.querySelector(
      '.astryx-date-input__toggle',
    ) as HTMLButtonElement;
    toggle.click();
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    // 标题 = 历法月标签（2024-03-20 = Farvardin 1403）。
    expect(document.body.innerHTML).toContain(
      'Farvardin 1403 AP, Choose month and year',
    );
    const next = [...document.body.querySelectorAll('button')].find(button =>
      (button.getAttribute('aria-label') ?? '').includes('Next month'),
    );
    expect(next).toBeTruthy();
    next!.click();
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(document.body.innerHTML).toContain(
      'Ordibehesht 1403 AP, Choose month and year',
    );
  });

  it('可用性：gregory/iso8601 之外的历法不再回退（无开发期告警）', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = await renderSsr({
      label: 'D',
      value: '2024-03-20',
      calendar: 'persian',
    });
    expect(html).toContain('Farvardin 1, 1403 AP');
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('Only the Gregorian calendar is implemented'),
    );
    warn.mockRestore();
  });
});


describe('DateInput — Provider calendar', () => {
  it('无自身 calendar prop 时按 Provider calendar 显示与解析', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            InternationalizationProvider,
            {locale: 'en', calendar: 'persian'},
            {
              default: () =>
                h(DateInput, {
                  label: 'D',
                  value: '2024-03-20',
                  format: 'date_long',
                }),
            },
          ),
      }),
    );
    expect(html).toContain('value="Farvardin 1, 1403 AP"');
    // 字段历法 = Provider 历法时不再重复说明（官方 isProviderCalendar）。
    expect(html).not.toContain('Dates use the');
  });
});
