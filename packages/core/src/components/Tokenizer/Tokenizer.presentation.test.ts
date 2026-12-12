// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tokenizer bottom-sheet 呈现契约：SSR 触发器、open/close、adaptive handoff。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Tokenizer from './Tokenizer.vue';
import type {SearchableItem, SearchSource, TokenizerPresentation} from './Tokenizer.types';

const SOURCE: SearchSource<SearchableItem> = {
  bootstrap: () => [
    {id: 'a', label: 'Alpha'},
    {id: 'b', label: 'Bravo'},
    {id: 'c', label: 'Charlie'},
  ],
  search: (query: string) =>
    [
      {id: 'a', label: 'Alpha'},
      {id: 'b', label: 'Bravo'},
      {id: 'c', label: 'Charlie'},
    ].filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
};

const COMPACT_TOUCH_QUERY =
  '(width < 768px) and (pointer: coarse), (height < 500px) and (pointer: coarse)';

interface MediaStub {
  set(query: string, matches: boolean): void;
  listenerCount(query: string): number;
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
    listenerCount(query) {
      return listeners.get(query)?.size ?? 0;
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

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Tokenizer as Component, {
        label: 'Labels',
        searchSource: SOURCE,
        ...props,
      }),
  });
  return renderToString(app);
}

describe('Tokenizer presentation (SSR)', () => {
  it('popover：渲染 combobox input', async () => {
    const html = await renderSSR({presentation: 'popover'});
    expect(html).toContain('astryx-tokenizer');
    expect(html).toContain('role="combobox"');
    expect(html).not.toContain('aria-haspopup="dialog"');
  });

  it('adaptive 的 SSR 快照是 popover（官方 notCompact）', async () => {
    const html = await renderSSR({presentation: 'adaptive'});
    expect(html).toContain('role="combobox"');
    expect(html).not.toContain('aria-haspopup="dialog"');
  });

  it('bottom-sheet：渲染 trigger button 而不是 combobox', async () => {
    const html = await renderSSR({
      presentation: 'bottom-sheet',
      value: [{id: 'a', label: 'Alpha'}],
      placeholder: 'Add labels',
    });
    expect(html).toContain('astryx-tokenizer');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="combobox"');
    expect(html).toContain('Alpha');
  });

  it('bottom-sheet 不渲染关闭态 dialog / sheet 内容', async () => {
    const html = await renderSSR({presentation: 'bottom-sheet'});
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('astryx-tokenizer__sheet-list');
  });
});

describe('Tokenizer presentation (client)', () => {
  it('sheet 默认 token 由触发器覆盖，禁用时保留焦点、选中值描述和强制色样式', async () => {
    const wrapper = mount(Tokenizer as Component, {
      attachTo: document.body,
      props: {
        label: 'Labels',
        searchSource: SOURCE,
        value: [{id: 'a', label: 'Alpha'}],
        presentation: 'bottom-sheet',
        isDisabled: true,
      },
    });
    try {
      const trigger = wrapper.get('button[aria-haspopup="dialog"]');
      const token = wrapper.get('.astryx-token');
      expect(token.classes()).not.toContain('astryx-tokenizer__token');
      expect(token.classes()).toContain('astryx-tokenizer__sheet-token--disabled');
      expect(trigger.attributes('aria-describedby')?.split(' ')).toContain(token.attributes('id'));
      expect(trigger.attributes('aria-disabled')).toBe('true');
      (trigger.element as HTMLButtonElement).focus();
      await trigger.trigger('click');
      expect(document.activeElement).toBe(trigger.element);
      expect(trigger.attributes('aria-expanded')).toBe('false');

      await wrapper.setProps({isDisabled: false});
      expect(token.classes()).not.toContain('astryx-tokenizer__sheet-token--disabled');
      expect(token.classes()).not.toContain('astryx-tokenizer__token');
      expect(trigger.attributes('aria-disabled')).toBeUndefined();
      await trigger.trigger('click');
      expect(trigger.attributes('aria-expanded')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });

  it('sheet 禁用仅作用于触发器，保留自定义 token 和末端控件的独立交互', async () => {
    const clicked: string[] = [];
    const control = (text: string) => h('button', {onClick: () => clicked.push(text)}, text);
    const wrapper = mount(Tokenizer as Component, {
      props: {
        label: 'Labels',
        searchSource: SOURCE,
        value: [{id: 'a', label: 'Alpha'}],
        presentation: 'bottom-sheet',
        isDisabled: true,
        renderToken: () => control('Alpha'),
        endContent: control('More'),
      },
    });
    try {
      expect(wrapper.get('.astryx-tokenizer').attributes('aria-disabled')).toBeUndefined();
      await wrapper.get('.astryx-tokenizer__token button').trigger('click');
      await wrapper.get('.astryx-tokenizer__end-section button').trigger('click');
      expect(clicked).toEqual(['Alpha', 'More']);
      expect(wrapper.get('button[aria-haspopup="dialog"]').attributes('aria-expanded')).toBe('false');
    } finally {
      wrapper.unmount();
    }
  });

  it('adaptive 在紧凑 + 粗指针下切换为 trigger，点击打开 sheet，Escape 关闭', async () => {
    stubMatchMedia({[COMPACT_TOUCH_QUERY]: true});
    const wrapper = mount(Tokenizer as Component, {
      attachTo: document.body,
      props: {
        label: 'Labels',
        searchSource: SOURCE,
        presentation: 'adaptive' as TokenizerPresentation,
      },
    });
    await flush();
    const trigger = wrapper.find('button[aria-haspopup="dialog"]');
    expect(trigger.exists()).toBe(true);
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(false);
    expect(trigger.attributes('aria-expanded')).toBe('false');

    await trigger.trigger('click');
    await flush();
    const dialog = document.body.querySelector<HTMLDialogElement>('dialog');
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute('open')).toBe(true);
    expect(dialog?.getAttribute('aria-label')).toBe('Labels');
    expect(
      document.body.querySelector('.astryx-tokenizer__sheet-list'),
    ).not.toBeNull();
    expect(trigger.attributes('aria-expanded')).toBe('true');

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    expect(wrapper.find('button[aria-haspopup="dialog"]').attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('固定 presentation="popover" 在紧凑粗指针下仍渲染 combobox', async () => {
    stubMatchMedia({[COMPACT_TOUCH_QUERY]: true});
    const wrapper = mount(Tokenizer as Component, {
      attachTo: document.body,
      props: {
        label: 'Labels',
        searchSource: SOURCE,
        presentation: 'popover' as TokenizerPresentation,
      },
    });
    await flush();
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(true);
    expect(wrapper.find('button[aria-haspopup="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('handoff：媒体查询翻转为紧凑后，焦点从 combobox 交给 trigger；再翻转回来交给 input', async () => {
    const stub = stubMatchMedia({[COMPACT_TOUCH_QUERY]: false});
    const current = ref<TokenizerPresentation>('adaptive');
    const Host = defineComponent({
      setup() {
        return () =>
          h(Tokenizer as Component, {
            label: 'Labels',
            searchSource: SOURCE,
            presentation: current.value,
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    const input = wrapper.find('input[role="combobox"]');
    expect(input.exists()).toBe(true);
    (input.element as HTMLInputElement).focus();
    expect(document.activeElement).toBe(input.element);

    // 先让 surface 解析为 bottom-sheet：焦点应交给 trigger。
    stub.set(COMPACT_TOUCH_QUERY, true);
    await flush();
    const trigger = wrapper.find('button[aria-haspopup="dialog"]');
    expect(trigger.exists()).toBe(true);
    expect(document.activeElement).toBe(trigger.element);

    // 再翻回 popover：焦点交回 combobox input。
    stub.set(COMPACT_TOUCH_QUERY, false);
    await flush();
    const nextInput = wrapper.find('input[role="combobox"]');
    expect(nextInput.exists()).toBe(true);
    expect(document.activeElement).toBe(nextInput.element);
    wrapper.unmount();
  });
});
