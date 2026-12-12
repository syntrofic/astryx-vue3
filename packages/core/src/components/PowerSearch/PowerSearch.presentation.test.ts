// Copyright (c) Meta Platforms, Inc. and affiliates.
// PowerSearch bottom-sheet 呈现契约：SSR 触发器、open/close、草稿提交、handoff。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import PowerSearch from './PowerSearch.vue';
import type {
  PowerSearchConfig,
  PowerSearchFilter,
  PowerSearchPresentation,
} from './PowerSearch.types';

const CONFIG: PowerSearchConfig = {
  name: 'IssueSearch',
  fields: [
    {
      key: 'title',
      label: 'Title',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
      ],
    },
    {
      key: 'status',
      label: 'Status',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
      ],
    },
    {
      key: 'archived',
      label: 'Archived',
      operators: [
        {key: 'is_true', label: 'is true', value: {type: 'empty'}},
      ],
    },
  ],
};

const FILTERS: PowerSearchFilter[] = [
  {
    field: 'status',
    operator: 'is',
    value: {type: 'enum', value: 'open'},
  },
];

const COMPACT_TOUCH_QUERY =
  '(width < 768px) and (pointer: coarse), (height < 500px) and (pointer: coarse)';

interface MediaStub {
  set(query: string, matches: boolean): void;
}

function stubMatchMedia(initial: Record<string, boolean> = {}): MediaStub {
  const state: Record<string, boolean> = {...initial};
  const listeners = new Map<string, Set<(event: {matches: boolean}) => void>>();
  const matchMedia = (query: string): MediaQueryList => {
    let set = listeners.get(query);
    if (set == null) {
      set = new Set();
      listeners.set(query, set);
    }
    const entry = set;
    return {
      get matches() {
        return state[query] ?? false;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, callback: unknown) => {
        entry.add(callback as (event: {matches: boolean}) => void);
      },
      removeEventListener: (_type: string, callback: unknown) => {
        entry.delete(callback as (event: {matches: boolean}) => void);
      },
      addListener: (callback: unknown) => {
        entry.add(callback as (event: {matches: boolean}) => void);
      },
      removeListener: (callback: unknown) => {
        entry.delete(callback as (event: {matches: boolean}) => void);
      },
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  });
  return {
    set(query, matches) {
      state[query] = matches;
      for (const listener of listeners.get(query) ?? []) {
        listener({matches});
      }
    },
  };
}

const hadMatchMedia = Object.prototype.hasOwnProperty.call(window, 'matchMedia');
const originalMatchMedia = window.matchMedia;

afterEach(() => {
  document.body.innerHTML = '';
  if (hadMatchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  } else {
    delete (window as {matchMedia?: typeof window.matchMedia}).matchMedia;
  }
});

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

/** 栈顶的打开 dialog（三张 sibling sheet）。 */
function topOpenDialog(): HTMLDialogElement | null {
  const dialogs = Array.from(
    document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-label]'),
  );
  const top = dialogs.find(
    dialog =>
      dialog.hasAttribute('open') &&
      dialog.getAttribute('data-sheet-stack') === 'top',
  );
  if (top != null) return top;
  const open = dialogs.filter(dialog => dialog.hasAttribute('open'));
  return open[open.length - 1] ?? null;
}

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(PowerSearch as Component, {
        config: CONFIG,
        filters: [],
        ...props,
      }),
  });
  return renderToString(app);
}

describe('PowerSearch presentation (SSR)', () => {
  it('popover：渲染 combobox input', async () => {
    const html = await renderSSR({presentation: 'popover'});
    expect(html).toContain('astryx-power-search');
    expect(html).toContain('role="combobox"');
    expect(html).not.toContain('aria-haspopup="dialog"');
  });

  it('adaptive 的 SSR 快照是 popover', async () => {
    const html = await renderSSR({presentation: 'adaptive'});
    expect(html).toContain('role="combobox"');
    expect(html).not.toContain('aria-haspopup="dialog"');
  });

  it('bottom-sheet：trigger button + 展示态 token，无 combobox / 无 dialog', async () => {
    const html = await renderSSR({
      presentation: 'bottom-sheet',
      filters: FILTERS,
      placeholder: 'Add filters',
      'data-testid': 'power-search',
    });
    expect(html).toContain('astryx-power-search');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="combobox"');
    expect(html).toContain('data-testid="power-search"');
    // 展示态 token（官方 sheet trigger 的 token 不可编辑、无 ×）。
    expect(html).toContain('astryx-token__label');
    expect(html).toContain('Status');
    expect(html).toContain('Open');
    expect(html).not.toContain('astryx-token__remove');
    // sheet 内容不在关闭态 SSR 里。
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('astryx-power-search__bs-sheet');
  });
});

describe('PowerSearch presentation (client)', () => {
  it('opens from a plain status icon, leaving the result count and tooltip button independent', async () => {
    stubMatchMedia();
    const wrapper = mount(PowerSearch as Component, {
      attachTo: document.body,
      props: {
        config: CONFIG, filters: [], presentation: 'bottom-sheet', resultCount: 4,
        status: {type: 'warning', message: 'Incomplete'}, statusVariant: 'tooltip',
      },
    });
    try {
      const trigger = wrapper.get('[aria-haspopup="dialog"]');
      const slot = wrapper.get('.astryx-power-search__sheet-status-icon-slot');
      await wrapper.get('.astryx-power-search__result-count').trigger('click');
      expect(trigger.attributes('aria-expanded')).toBe('false');
      await slot.get('button').trigger('click');
      expect(trigger.attributes('aria-expanded')).toBe('false');
      await wrapper.setProps({statusVariant: 'attached'});
      // Field adds an attached-message wrapper, replacing the trigger subtree.
      await wrapper.get('.astryx-power-search__sheet-status-icon-slot .astryx-input-status-icon').trigger('click');
      expect(wrapper.get('[aria-haspopup="dialog"]').attributes('aria-expanded')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });

  it('adaptive 在紧凑 + 粗指针下：打开 Filters sheet，Done 回放草稿编辑', async () => {
    stubMatchMedia({[COMPACT_TOUCH_QUERY]: true});
    const wrapper = mount(PowerSearch as Component, {
      attachTo: document.body,
      props: {
        config: CONFIG,
        filters: [] as PowerSearchFilter[],
        presentation: 'adaptive' as PowerSearchPresentation,
      },
    });
    await flush();
    const trigger = wrapper.find('button[aria-haspopup="dialog"]');
    expect(trigger.exists()).toBe(true);
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(false);

    await trigger.trigger('click');
    await flush();
    // 三张可堆叠 sheet：取栈顶的打开 dialog。
    const dialog = topOpenDialog();
    expect(dialog).not.toBeUndefined();
    // 空 filters + 可交互：直接从 Add filter 进入。
    expect(dialog?.getAttribute('aria-label')).toBe('Add filter');

    // 选择 Archived（single empty operator）→ 立即加入草稿并回到 Filters。
    const fieldRow = [...document.body.querySelectorAll('button')].find(
      button => button.textContent?.trim() === 'Archived',
    );
    expect(fieldRow).not.toBeUndefined();
    fieldRow!.click();
    await flush();
    expect(topOpenDialog()?.getAttribute('aria-label')).toBe('Filters');
    expect(document.body.textContent).toContain('Archived is true');

    // Done → 一次 add change（受控父组件不回写 filters 时 draft 仍能重放）。
    const done = [...document.body.querySelectorAll('button')].find(
      button => button.textContent?.trim() === 'Done',
    );
    expect(done).not.toBeUndefined();
    done!.click();
    await flush();
    const changes = wrapper.emitted('change') ?? [];
    expect(changes).toHaveLength(1);
    expect(changes[0]?.[1]).toBe('add');
    expect(changes[0]?.[0]).toEqual([
      {field: 'archived', operator: 'is_true', value: {type: 'empty'}},
    ]);
    expect(trigger.attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('sheet 的 Clear all / 行删除只改草稿，Escape 关闭不提交', async () => {
    stubMatchMedia({[COMPACT_TOUCH_QUERY]: true});
    const wrapper = mount(PowerSearch as Component, {
      attachTo: document.body,
      props: {
        config: CONFIG,
        filters: FILTERS,
        presentation: 'bottom-sheet' as PowerSearchPresentation,
        hasClear: true,
      },
    });
    await flush();
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(false);
    await wrapper.find('button[aria-haspopup="dialog"]').trigger('click');
    await flush();
    expect(topOpenDialog()?.getAttribute('aria-label')).toBe('Filters');

    // 行删除（Remove Status filter）只改草稿，不立即 emit。
    const remove = [...document.body.querySelectorAll('button')].find(button =>
      button.getAttribute('aria-label')?.startsWith('Remove Status'),
    );
    remove!.click();
    await flush();
    expect(wrapper.emitted('change')).toBeUndefined();
    // draft 已脏：官方空态标题是 "No filters"（noFiltersInDraft）。
    expect(document.body.textContent).toContain('No filters');

    // Escape 关闭：不提交草稿。
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('change')).toBeUndefined();
    wrapper.unmount();
  });

  it('固定 presentation="popover" 在紧凑粗指针下仍渲染 combobox', async () => {
    stubMatchMedia({[COMPACT_TOUCH_QUERY]: true});
    const wrapper = mount(PowerSearch as Component, {
      attachTo: document.body,
      props: {
        config: CONFIG,
        filters: [],
        presentation: 'popover' as PowerSearchPresentation,
      },
    });
    await flush();
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(true);
    expect(wrapper.find('button[aria-haspopup="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('handoff：adaptive 翻转时焦点在 combobox / trigger 之间交接', async () => {
    const stub = stubMatchMedia({[COMPACT_TOUCH_QUERY]: false});
    const presentation = ref<PowerSearchPresentation>('adaptive');
    const Host = defineComponent({
      setup() {
        return () =>
          h(PowerSearch as Component, {
            config: CONFIG,
            filters: [],
            presentation: presentation.value,
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    const input = wrapper.find('input[role="combobox"]');
    expect(input.exists()).toBe(true);
    (input.element as HTMLInputElement).focus();
    expect(document.activeElement).toBe(input.element);

    stub.set(COMPACT_TOUCH_QUERY, true);
    await flush();
    const trigger = wrapper.find('button[aria-haspopup="dialog"]');
    expect(trigger.exists()).toBe(true);
    expect(document.activeElement).toBe(trigger.element);

    stub.set(COMPACT_TOUCH_QUERY, false);
    await flush();
    const nextInput = wrapper.find('input[role="combobox"]');
    expect(nextInput.exists()).toBe(true);
    expect(document.activeElement).toBe(nextInput.element);
    wrapper.unmount();
  });
});
