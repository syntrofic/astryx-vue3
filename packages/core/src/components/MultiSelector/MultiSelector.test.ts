// Copyright (c) Meta Platforms, Inc. and affiliates.
// MultiSelector 测试：SSR 结构 / triggerDisplay / 多选行为 / 全选 / 清除 / 搜索。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import MultiSelector from './MultiSelector.vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(MultiSelector as Component, props),
  });
  return renderToString(app);
}

function mountSelector(props: Record<string, unknown> = {}) {
  return mount(MultiSelector as Component, {
    props: {
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
      value: [],
      ...props,
    },
    attachTo: document.body,
  });
}

function listbox(): HTMLElement | null {
  return document.querySelector('[role="listbox"]');
}
function options(): HTMLElement[] {
  return Array.from(document.querySelectorAll('[role="option"]'));
}
function triggerOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('button.astryx-multi-selector__trigger');
}

describe('MultiSelector', () => {
  it('SSR renders field + control with reflected data attributes', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      value: ['Apple'],
    });
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('astryx-multi-selector');
    expect(html).toContain('data-variant="input"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('1 selected');
    expect(html).toContain('astryx-multi-selector-indicator-icon');
    expect(html).toContain('<template>');
    expect(html).not.toContain('role="listbox"');
  });

  it('reflects every size and variant', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', options: ['a'], value: [], size});
      expect(html, size).toContain(`data-size="${size}"`);
      expect(html, size).toContain(`astryx-field-input__selector-line--${size}`);
      expect(html, size).toContain(`astryx-field-input__selector-row--${size}`);
    }
    for (const variant of ['input', 'secondary', 'ghost'] as const) {
      const html = await render({label: 'x', options: ['a'], value: [], variant});
      expect(html, variant).toContain(`data-variant="${variant}"`);
      expect(html.includes('astryx-field-input__selector-line--uncapped')).toBe(variant !== 'input');
    }
  });

  it('triggerDisplay count / labels / badges produce summaries', async () => {
    const count = await render({
      label: 'x',
      options: ['A', 'B'],
      value: ['A', 'B'],
    });
    expect(count).toContain('2 selected');
    const labels = await render({
      label: 'x',
      options: ['A', 'B', 'C', 'D'],
      value: ['A', 'B', 'C', 'D'],
      triggerDisplay: 'labels',
    });
    const root = document.createElement('div');
    root.innerHTML = labels;
    const summary = root.querySelector('.astryx-multi-selector__text')!;
    expect(summary.textContent).toBe('A, B, C, +1');
    expect(Array.from(summary.querySelectorAll('span[dir="ltr"]'), el => el.textContent))
      .toEqual(['A', 'B', 'C', '+1']);
    const badges = await render({
      label: 'x',
      options: ['A', 'B', 'C'],
      value: ['A', 'B', 'C'],
      triggerDisplay: 'badges',
      maxBadges: 2,
    });
    expect(badges).toContain('astryx-badge');
    expect(badges).toContain('+1');
  });

  it('placeholder shows when nothing is selected', async () => {
    const html = await render({label: 'Fruit', options: ['Apple'], value: []});
    expect(html).toContain('Select…');
    expect(html).toContain('astryx-multi-selector--placeholder');
  });

  it('readonly keeps combobox identity but drops the panel wiring', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: ['Apple'],
      isReadOnly: true,
    });
    expect(html).toContain('data-readonly="readonly"');
    expect(html).toContain('aria-readonly="true"');
    expect(html).not.toContain('aria-haspopup="listbox"');
    expect(html).not.toContain('aria-controls');
    expect(html).toContain('Read only');
  });

  it('disabled keeps the tab stop and aria-disabled', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: ['Apple'],
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
  });

  it('renders one hidden input per selected value when htmlName is set', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['A', 'B'],
      value: ['A', 'B'],
      htmlName: 'fruits',
    });
    expect(html).toContain('type="hidden" name="fruits" value="A"');
    expect(html).toContain('type="hidden" name="fruits" value="B"');
  });

  it('status renders data-status, invalid and the attached message', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['A'],
      value: ['A'],
      status: {type: 'error', message: 'Pick more'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('Pick more');
  });

  it('opens the listbox and marks selected options', async () => {
    const wrapper = mountSelector({value: ['Banana']});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    expect(listbox()?.getAttribute('aria-multiselectable')).toBe('true');
    expect(options()).toHaveLength(3);
    expect(options()[1]?.getAttribute('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('clicking an option toggles it without closing the panel', async () => {
    const wrapper = mountSelector({value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[2]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([['Cherry']]);
    expect(wrapper.emitted('change')?.[0]).toEqual([['Cherry']]);
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('toggles a selected option off', async () => {
    const wrapper = mountSelector({value: ['Apple']});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[0]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[]]);
    wrapper.unmount();
  });

  it('keyboard: ArrowDown opens and Enter toggles the highlighted option', async () => {
    const wrapper = mountSelector({value: []});
    const trigger = triggerOf(wrapper);
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    await trigger.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([['Apple']]);
    wrapper.unmount();
  });

  it('keeps the keyboard ring when the active row scrolls under the pointer and clears it on a press', async () => {
    const wrapper = mountSelector({indicatorPosition: 'end'});
    try {
      const trigger = triggerOf(wrapper);
      await trigger.trigger('keydown', {key: 'ArrowDown'});
      await nextTick();
      const first = options()[0]!;
      const ring = 'astryx-multi-selector__option--keyboard-highlighted';
      expect(first.classList.contains(ring)).toBe(true);
      expect(first.querySelector('.astryx-multi-selector__checkbox-wrap--end')).not.toBeNull();
      first.dispatchEvent(new MouseEvent('mouseenter'));
      await nextTick();
      expect(first.classList.contains(ring)).toBe(true);
      first.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true}));
      await nextTick();
      expect(first.classList.contains(ring)).toBe(false);
      await trigger.trigger('keydown', {key: 'ArrowDown'});
      expect(options()[1]!.classList.contains(ring)).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it('Escape closes the panel', async () => {
    const wrapper = mountSelector({value: []});
    const trigger = triggerOf(wrapper);
    await trigger.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    await trigger.trigger('keydown', {key: 'Escape'});
    await nextTick();
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('hasSelectAll toggles every enabled option', async () => {
    const wrapper = mountSelector({hasSelectAll: true, value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    const selectAll = document.querySelector('.astryx-multi-selector__select-all');
    expect(selectAll).not.toBeNull();
    selectAll?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([
      ['Apple', 'Banana', 'Cherry'],
    ]);
    wrapper.unmount();
  });

  it('hasClear clears every value', async () => {
    const wrapper = mountSelector({value: ['Apple', 'Banana'], hasClear: true});
    const clear = wrapper.get('button.astryx-multi-selector__clear');
    expect(clear.attributes('aria-label')).toBe('Clear all Fruit');
    await clear.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[]]);
    wrapper.unmount();
  });

  it('hasSearch renders a combobox search input and filters options', async () => {
    const wrapper = mountSelector({hasSearch: true, value: []});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    // 官方搜索行是共享 PanelSearchInput：输入框在 `astryx-multi-selector-search`
    // 包装内，role=combobox（官方没有把输入框打上组件私有类）。
    const input = document.querySelector<HTMLInputElement>(
      '.astryx-multi-selector-search input[role="combobox"]',
    );
    expect(input).not.toBeNull();
    expect(input?.getAttribute('role')).toBe('combobox');
    input!.value = 'ban';
    input!.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    expect(options()).toHaveLength(1);
    expect(options()[0]?.textContent).toContain('Banana');
    wrapper.unmount();
  });

  it.each([
    {panel: 'listbox', group: 'group', item: 'option', withAction: false},
    {panel: 'grid', group: 'rowgroup', item: 'row', withAction: true},
  ])('uses valid groups and decorative dividers in a $panel', async ({panel, group, item, withAction}) => {
    const wrapper = mountSelector({
      options: [
        {type: 'section', title: 'Popular', options: [
          {value: 'apple', label: 'Apple', ...(withAction && {action: h('button', 'Details')})},
        ]},
        {type: 'divider'},
        {value: 'bananas', label: 'Bananas'},
      ],
    });
    try {
      await triggerOf(wrapper).trigger('click');
      await nextTick();
      const popup = document.querySelector(`[role="${panel}"].astryx-multi-selector__dropdown`);
      expect(popup?.querySelector(`[role="${group}"][aria-label="Popular"] > [role="${item}"]`)?.textContent).toContain('Apple');
      expect(popup?.querySelector('.astryx-multi-selector__divider')?.getAttribute('aria-hidden')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });

  it('v-model:value round-trips through update:value', async () => {
    const value = ref<string[]>([]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(MultiSelector as Component, {
            label: 'Fruit',
            options: ['Apple', 'Banana'],
            value: value.value,
            'onUpdate:value': (next: string[]) => {
              value.value = next;
            },
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await wrapper.get('button.astryx-multi-selector__trigger').trigger('click');
    await nextTick();
    await nextTick();
    options()[1]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(value.value).toEqual(['Banana']);
    wrapper.unmount();
  });

  it('exposes the imperative handle', async () => {
    const wrapper = mountSelector({value: []});
    const handle = wrapper.vm as unknown as {
      open: () => void;
      close: () => void;
      isOpen: () => boolean;
    };
    handle.open();
    await nextTick();
    await nextTick();
    expect(handle.isOpen()).toBe(true);
    expect(listbox()).not.toBeNull();
    handle.close();
    await nextTick();
    expect(handle.isOpen()).toBe(false);
    wrapper.unmount();
  });

  it('isDefaultOpen only opens after mount', async () => {
    const html = await render({
      label: 'Fruit',
      options: ['Apple'],
      value: [],
      isDefaultOpen: true,
    });
    expect(html).not.toContain('role="listbox"');
    const wrapper = mountSelector({value: [], isDefaultOpen: true});
    await nextTick();
    await nextTick();
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('changeAction receives the next value array', async () => {
    const changeAction = vi.fn();
    const wrapper = mountSelector({value: [], changeAction});
    await triggerOf(wrapper).trigger('click');
    await nextTick();
    await nextTick();
    options()[0]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(changeAction).toHaveBeenCalledWith(['Apple']);
    wrapper.unmount();
  });
});

describe('MultiSelector: the opening highlight follows a synchronous show', () => {
  async function settle() {
    await nextTick();
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
  }

  it('a click opens on the first enabled option', async () => {
    const wrapper = mountSelector();
    const trigger = triggerOf(wrapper).element as HTMLElement;
    await triggerOf(wrapper).trigger('click');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const active = trigger.getAttribute('aria-activedescendant');
    expect(active).not.toBeNull();
    expect(document.getElementById(active!)?.textContent).toContain('Apple');
    wrapper.unmount();
  });

  it('an open asked for during a press release shows after it, with no highlight', async () => {
    const {currentGesture} = await import('../Layer/gestureCounter');
    currentGesture();
    const wrapper = mountSelector();
    const trigger = triggerOf(wrapper).element as HTMLElement;
    trigger.addEventListener('pointerup', () => trigger.click(), {once: true});
    trigger.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true, cancelable: true}));
    trigger.dispatchEvent(new MouseEvent('pointerup', {bubbles: true, cancelable: true}));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(listbox()).not.toBeNull();
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
    wrapper.unmount();
  });
});

describe('MultiSelector: the trigger composes the shared overlay and focus ring', () => {
  it('secondary/ghost paint them, disabled keeps only the press strength, input has none', async () => {
    const classOf = async (props: Record<string, unknown>) =>
      /class="([^"]*\bastryx-field-input__box\b[^"]*)"/.exec(
        await render({label: 'Fruit', options: ['Apple'], value: [], ...props}),
      )?.[1] ?? '';
    const secondary = await classOf({variant: 'secondary'});
    expect(secondary).toContain('astryx-interaction-overlay--background-image');
    expect(secondary).toContain('astryx-focus-outline--focus-within');
    const disabled = await classOf({variant: 'ghost', isDisabled: true});
    expect(disabled).toContain('astryx-interaction-overlay--pressed-alpha');
    expect(disabled).not.toContain('astryx-interaction-overlay--background-image');
    const input = await classOf({variant: 'input'});
    expect(input).not.toContain('astryx-interaction-overlay--');
    expect(input).not.toContain('astryx-focus-outline--focus-within');
  });
});

describe('MultiSelector: grid cell keyboard navigation (AST-058)', () => {
  async function settle() {
    await nextTick();
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
  }
  function key(el: HTMLElement, keyName: string) {
    el.dispatchEvent(new KeyboardEvent('keydown', {key: keyName, bubbles: true, cancelable: true}));
  }
  function mountGrid(actionSpy?: (name: string) => void) {
    return mount(MultiSelector as Component, {
      props: {
        label: 'Fruit',
        value: [],
        options: [
          {value: 'apple', label: 'Apple', action: h('button', {type: 'button', onClick: () => actionSpy?.('apple')}, 'Details')},
          {value: 'banana', label: 'Banana'},
          {value: 'cherry', label: 'Cherry', action: h('button', {type: 'button', onClick: () => actionSpy?.('cherry')}, 'Details')},
        ],
      },
      attachTo: document.body,
    });
  }

  it('rows carry the grid-row class and two gridcells with linked ids', async () => {
    const wrapper = mountGrid();
    try {
      await triggerOf(wrapper).trigger('click');
      await settle();
      const grid = document.querySelector('[role="grid"]');
      expect(grid).not.toBeNull();
      const row = grid!.querySelector('[role="row"]') as HTMLElement;
      expect(row.className).toContain('astryx-multi-selector__grid-row');
      const cells = row.querySelectorAll('[role="gridcell"]');
      expect(cells).toHaveLength(2);
      expect(row.getAttribute('aria-labelledby')).toBe(`${row.id}-option`);
      expect(cells[0]?.id).toBe(`${row.id}-option`);
      expect(cells[1]?.id).toBe(`${row.id}-action`);
      expect(cells[1]?.hasAttribute('data-multi-selector-action-cell')).toBe(true);
      // 行本身在 grid 模式没有点击/悬停高亮绑定：点击目标是 option cell。
      expect(triggerOf(wrapper).element.getAttribute('aria-haspopup')).toBe('grid');
    } finally {
      wrapper.unmount();
    }
  });

  it('ArrowRight moves the highlight to the action cell, Enter fires it without toggling', async () => {
    const spy = vi.fn();
    const wrapper = mountGrid(spy);
    try {
      await triggerOf(wrapper).trigger('click');
      await settle();
      const trigger = triggerOf(wrapper).element as HTMLElement;
      // 打开即高亮首行 option cell（无搜索）。
      const firstActive = trigger.getAttribute('aria-activedescendant');
      expect(firstActive).not.toBeNull();
      expect(firstActive).not.toContain('-action');
      key(trigger, 'ArrowRight');
      await nextTick();
      const actionActive = trigger.getAttribute('aria-activedescendant');
      expect(actionActive).toBe(`${firstActive}-action`);
      // 键盘模态下 action cell 绘制聚焦环。
      await settle();
      const cell = document.getElementById(actionActive!);
      expect(cell?.className).toContain('astryx-multi-selector__action-cell--active');
      expect(cell?.closest('[role="row"]')?.classList.contains('astryx-multi-selector__option--keyboard-highlighted')).toBe(false);
      // Enter 触发 action 控件，不改变选中。
      key(trigger, 'Enter');
      await settle();
      expect(spy).toHaveBeenCalledWith('apple');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });

  it('ArrowLeft returns to the option cell and rows without actions do not move', async () => {
    const wrapper = mountGrid();
    try {
      await triggerOf(wrapper).trigger('click');
      await settle();
      const trigger = triggerOf(wrapper).element as HTMLElement;
      key(trigger, 'ArrowRight');
      await nextTick();
      expect(trigger.getAttribute('aria-activedescendant')).toContain('-action');
      key(trigger, 'ArrowLeft');
      await nextTick();
      const back = trigger.getAttribute('aria-activedescendant');
      expect(back).not.toContain('-action');
      // Banana（第二行）无 action：inline-end 不移动格子。
      key(trigger, 'ArrowDown');
      await nextTick();
      const banana = trigger.getAttribute('aria-activedescendant');
      expect(document.getElementById(banana!)?.textContent).toContain('Banana');
      key(trigger, 'ArrowRight');
      await nextTick();
      expect(trigger.getAttribute('aria-activedescendant')).toBe(banana);
      // 行切换复位到 option cell（FR5）：先移到 action 再下挪一行。
      key(trigger, 'ArrowDown');
      await nextTick();
      key(trigger, 'ArrowRight');
      await nextTick();
      expect(trigger.getAttribute('aria-activedescendant')).toContain('-action');
      key(trigger, 'ArrowDown');
      await nextTick();
      expect(trigger.getAttribute('aria-activedescendant')).not.toContain('-action');
    } finally {
      wrapper.unmount();
    }
  });

  it('Enter on the option cell toggles the selection', async () => {
    const value = ref<string[]>([]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(MultiSelector as Component, {
            label: 'Fruit',
            value: value.value,
            'onUpdate:value': (next: string[]) => {
              value.value = next;
            },
            options: [
              {value: 'apple', label: 'Apple', action: h('button', {type: 'button'}, 'Details')},
              {value: 'banana', label: 'Banana'},
            ],
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    try {
      await wrapper.get('button.astryx-multi-selector__trigger').trigger('click');
      await settle();
      const trigger = wrapper.get('button.astryx-multi-selector__trigger').element as HTMLElement;
      key(trigger, 'Enter');
      await settle();
      expect(value.value).toEqual(['apple']);
      const row = document.querySelector('[role="row"]');
      expect(row?.getAttribute('aria-selected')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });
});

describe('MultiSelector: focus-return ring suppression (upstream isTriggerFocusRingSuppressed)', () => {
  // 上游 MultiSelector.tsx:2702-2710 + useSelectorPresentation.ts:114-119/166-167/281
  // + useFocusReturnVisibility.ts：指针输入下关闭面板、焦点返回 trigger 时
  // `isTriggerFocusRingSuppressed` 为 true——合成 pointerRestoredFocus 且输入变体
  // 不再合成 inputDisabledFocusStyles.ring；键盘输入下焦点落回 trigger 解除抑制；
  // 每次打开复位。
  async function settle() {
    await nextTick();
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
  }
  function pointerDown() {
    document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}));
  }
  function keyboardInput() {
    document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'a', bubbles: true, cancelable: true}));
  }
  function controlClasses(wrapper: ReturnType<typeof mount>): string {
    return (wrapper.get('.astryx-multi-selector').element as HTMLElement).className;
  }

  it('SSR/closed state: disabled input variant composes the ring, never the suppression', async () => {
    const html = await render({label: 'Fruit', options: ['Apple'], value: [], isDisabled: true});
    expect(html).toContain('astryx-field-input__ring');
    expect(html).not.toContain('astryx-field-input__box--pointer-restored-focus');
  });

  it('a pointer-modality close composes pointerRestoredFocus; a keyboard close does not', async () => {
    const wrapper = mountSelector({value: []});
    try {
      const handle = wrapper.vm as unknown as {open: () => void; close: () => void};
      // 键盘（含无交互的默认模态）关闭：无抑制。
      handle.open();
      await settle();
      keyboardInput();
      handle.close();
      await settle();
      expect(controlClasses(wrapper)).not.toContain('astryx-field-input__box--pointer-restored-focus');
      // 指针输入后关闭：抑制生效。
      handle.open();
      await settle();
      pointerDown();
      handle.close();
      await settle();
      expect(controlClasses(wrapper)).toContain('astryx-field-input__box--pointer-restored-focus');
    } finally {
      wrapper.unmount();
    }
  });

  it('while suppressed the input variant drops the disabled ring composition', async () => {
    const wrapper = mountSelector({value: []});
    try {
      const handle = wrapper.vm as unknown as {open: () => void; close: () => void};
      handle.open();
      await settle();
      pointerDown();
      handle.close();
      await settle();
      await wrapper.setProps({isDisabled: true});
      const classes = controlClasses(wrapper);
      expect(classes).toContain('astryx-field-input__box--pointer-restored-focus');
      expect(classes).not.toContain('astryx-field-input__ring');
    } finally {
      wrapper.unmount();
    }
  });

  it('unsuppressed disabled input variant keeps the ring composition', async () => {
    keyboardInput();
    const wrapper = mountSelector({value: [], isDisabled: true});
    try {
      const classes = controlClasses(wrapper);
      expect(classes).toContain('astryx-field-input__ring');
      expect(classes).not.toContain('astryx-field-input__box--pointer-restored-focus');
    } finally {
      wrapper.unmount();
    }
  });

  it('keyboard-modality focus on the trigger clears the suppression', async () => {
    const wrapper = mountSelector({value: []});
    try {
      const handle = wrapper.vm as unknown as {open: () => void; close: () => void};
      handle.open();
      await settle();
      pointerDown();
      handle.close();
      await settle();
      expect(controlClasses(wrapper)).toContain('astryx-field-input__box--pointer-restored-focus');
      keyboardInput();
      triggerOf(wrapper).element.dispatchEvent(new FocusEvent('focus'));
      await nextTick();
      expect(controlClasses(wrapper)).not.toContain('astryx-field-input__box--pointer-restored-focus');
    } finally {
      wrapper.unmount();
    }
  });

  it('reopening resets the suppression', async () => {
    const wrapper = mountSelector({value: []});
    try {
      const handle = wrapper.vm as unknown as {open: () => void; close: () => void};
      handle.open();
      await settle();
      pointerDown();
      handle.close();
      await settle();
      expect(controlClasses(wrapper)).toContain('astryx-field-input__box--pointer-restored-focus');
      handle.open();
      await settle();
      expect(controlClasses(wrapper)).not.toContain('astryx-field-input__box--pointer-restored-focus');
    } finally {
      wrapper.unmount();
    }
  });
});
