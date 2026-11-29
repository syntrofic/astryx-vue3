// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Tokenizer.test.ts
 * @output SRR 冒烟 / 枚举 data-* / aria 连线 / 受控与非受控 / 输入选中 /
 *   回车与退格 / 粘贴拆分 / 删除按钮 aria / Clear all / expose
 * @position 契约 §7：SSR 不抛错、每个枚举值至少一例、关键交互、v-model 双向绑定。
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';

import {InputGroup} from '../InputGroup';
import Tokenizer from './Tokenizer.vue';
import type {SearchableItem, SearchSource} from './Tokenizer.types';

const design: SearchableItem = {id: 'design', label: 'Design'};
const engineering: SearchableItem = {id: 'eng', label: 'Engineering'};
const research: SearchableItem = {id: 'research', label: 'Research'};

const people: SearchableItem[] = [design, engineering, research];

function makeSource(overrides: Partial<SearchSource> = {}): SearchSource {
  return {
    bootstrap: () => people.slice(0, 2),
    search: (query: string) =>
      people.filter(item =>
        item.label.toLowerCase().includes(query.toLowerCase()),
      ),
    ...overrides,
  };
}

async function renderSsr(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Tokenizer as never, {
        label: 'Tags',
        searchSource: makeSource(),
        value: [],
        ...props,
      } as never),
  });
  return renderToString(app);
}

function mountTokenizer(props: Record<string, unknown> = {}) {
  return mount(Tokenizer as never, {
    props: {
      label: 'Tags',
      searchSource: makeSource(),
      ...props,
    } as never,
    attachTo: document.body,
  });
}

function inputOf(wrapper: ReturnType<typeof mountTokenizer>) {
  return wrapper.get('input.astryx-base-typeahead__input');
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Tokenizer — SSR', () => {
  it('uses the group label and a separate input label inside InputGroup', async () => {
    const wrapper = mount(InputGroup, {
      props: {label: 'Search filters', description: 'Choose any number of filters'},
      slots: {
        default: () => h(Tokenizer, {label: 'Tags', searchSource: makeSource(), value: []}),
      },
      attachTo: document.body,
    });
    try {
      const input = wrapper.get('[role="combobox"]');
      const labels = input.attributes('aria-labelledby')?.split(/\s+/) ?? [];
      expect(labels.map(id => document.getElementById(id)?.textContent?.trim()))
        .toEqual(['Search filters', 'Tags']);
      expect(wrapper.findAll('.astryx-field')).toHaveLength(1);
      expect(wrapper.get('.astryx-tokenizer__group-track').find('[role="combobox"]').exists()).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it('渲染 Field 外壳 + role=group 字段盒 + combobox input', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-field-label');
    expect(html).toContain('class="astryx-tokenizer');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Tags"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('data-size="md"');
    expect(html).not.toContain('data-status');
    expect(html).not.toContain('data-disabled');
  });

  it('Token 列表：每个 token 带删除按钮 aria-label 与 data-astryx-token-remove', async () => {
    const html = await renderSsr({value: [design, engineering]});
    expect(html).toContain('class="astryx-token');
    expect(html).toContain('aria-label="Remove Design"');
    expect(html).toContain('aria-label="Remove Engineering"');
    expect(html).toContain('data-astryx-token-remove');
    expect(html).toContain('Design');
    expect(html).toContain('Engineering');
  });

  it.each<[string]>([['sm'], ['md'], ['lg']])('size="%s" → 字段盒 data-size', async size => {
    const html = await renderSsr({size});
    expect(html).toContain(`data-size="${size}"`);
  });

  it.each<[string]>([['sm'], ['md'], ['lg']])(
    'size="%s" → token 继承尺寸',
    async size => {
      const html = await renderSsr({size, value: [design]});
      expect(html).toContain(`data-size="${size}"`);
    },
  );

  it('disabled：data-disabled + readonly + aria-disabled，无删除按钮', async () => {
    const html = await renderSsr({value: [design], isDisabled: true});
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('readonly');
    expect(html).not.toContain('data-astryx-token-remove');
  });

  it.each<[string]>([['error'], ['warning'], ['success']])(
    'status="%s"：data-status + 状态图标 + attached 消息',
    async type => {
      const html = await renderSsr({
        status: {type, message: 'Something is off'},
      });
      expect(html).toContain(`data-status="${type}"`);
      expect(html).toContain('astryx-input-status-icon');
      expect(html).toContain('Something is off');
      if (type === 'error') {
        expect(html).toContain('aria-invalid="true"');
      }
    },
  );

  it('description + isRequired：aria-describedby / aria-required 连线', async () => {
    const html = await renderSsr({
      description: 'Pick tags',
      isRequired: true,
    });
    expect(html).toContain('Pick tags');
    expect(html).toContain('aria-required="true"');
    expect(html).toMatch(/aria-describedby="[^"]+"/);
  });

  it('非受控 defaultValue 也渲染 token 列表', async () => {
    const html = await renderSsr({value: undefined, defaultValue: [design]});
    expect(html).toContain('Design');
    expect(html).toContain('data-astryx-token-remove');
  });

  it('htmlName：每个选中项一个隐藏 input', async () => {
    const html = await renderSsr({value: [design, engineering], htmlName: 'tags'});
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="tags"');
    expect(html).toContain('value="design"');
    expect(html).toContain('value="eng"');
  });

  it('tokenOverflowBehavior="unfocusedInline"：未聚焦时折叠 + “+N more”', async () => {
    const html = await renderSsr({
      value: [design, engineering, research],
      tokenOverflowBehavior: 'unfocusedInline',
    });
    expect(html).toContain('astryx-overflow-list');
    expect(html).toContain('+3 more');
  });
});

describe('Tokenizer — 受控 / 非受控', () => {
  it('受控：value 提供即受控，删除发 update:value / update:tokens / change', async () => {
    const wrapper = mountTokenizer({value: [design, engineering]});
    await wrapper.get('button.astryx-token__remove').trigger('click');
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[engineering]]);
    expect(wrapper.emitted('update:tokens')?.[0]).toEqual([[engineering]]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string; item: SearchableItem},
    ];
    expect(change[0]).toEqual([engineering]);
    expect(change[1].type).toBe('remove');
    expect(change[1].item.id).toBe('design');
    wrapper.unmount();
  });

  it('非受控：defaultValue 起手，删除后内部状态更新并通知', async () => {
    const wrapper = mountTokenizer({defaultValue: [design, engineering]});
    expect(wrapper.findAll('.astryx-token')).toHaveLength(2);
    await wrapper.get('button.astryx-token__remove').trigger('click');
    await nextTick();
    expect(wrapper.findAll('.astryx-token')).toHaveLength(1);
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[engineering]]);
    wrapper.unmount();
  });

  it('v-model:tokens 双向绑定（update:tokens）', async () => {
    const tokens = ref<SearchableItem[]>([design, engineering]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(Tokenizer as never, {
            label: 'Tags',
            searchSource: makeSource(),
            tokens: tokens.value,
            'onUpdate:tokens': (next: SearchableItem[]) => {
              tokens.value = next;
            },
          } as never);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await wrapper.get('button.astryx-token__remove').trigger('click');
    await nextTick();
    expect(tokens.value).toEqual([engineering]);
    wrapper.unmount();
  });

  it('空输入 Backspace 删除最后一个 token', async () => {
    const wrapper = mountTokenizer({defaultValue: [design, engineering]});
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = '';
    await input.trigger('keydown', {key: 'Backspace'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[design]]);
    wrapper.unmount();
  });

  it('输入非空时 Backspace 不删除 token', async () => {
    const wrapper = mountTokenizer({defaultValue: [design]});
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = 'a';
    await input.trigger('keydown', {key: 'Backspace'});
    await nextTick();
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });

  it('禁用时不删除 token 且不可编辑', async () => {
    const wrapper = mountTokenizer({value: [design], isDisabled: true});
    expect(wrapper.find('button.astryx-token__remove').exists()).toBe(false);
    const input = inputOf(wrapper);
    expect((input.element as HTMLInputElement).readOnly).toBe(true);
    wrapper.unmount();
  });
});

describe('Tokenizer — 输入与下拉', () => {
  it('聚焦 bootstrap → 点击结果追加 token 并清空查询', async () => {
    const wrapper = mountTokenizer({value: [], hasEntriesOnFocus: true});
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    const option = document.querySelector<HTMLElement>('[role="option"]');
    expect(option).not.toBeNull();
    option?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[design]]);
    expect(wrapper.emitted('update:tokens')?.[0]).toEqual([[design]]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string; item: SearchableItem},
    ];
    expect(change[1]).toEqual({item: design, type: 'add'});
    expect((input.element as HTMLInputElement).value).toBe('');
    wrapper.unmount();
  });

  it('hasCreate：无结果时提供 “Create …” 行，选中后创建 token', async () => {
    const wrapper = mountTokenizer({
      value: [],
      hasCreate: true,
      minQueryLength: 1,
      debounceMs: 0,
      searchSource: {bootstrap: () => [], search: () => []} as SearchSource,
    });
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = 'newtag';
    await input.trigger('input');
    await new Promise(resolve => setTimeout(resolve, 20));
    await flushPromises();
    await nextTick();
    const options = document.querySelectorAll<HTMLElement>('[role="option"]');
    expect(options.length).toBe(1);
    expect(options[0]?.textContent).toContain('Create "newtag"');
    options[0]?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    const emitted = wrapper.emitted('update:value')?.[0] as [SearchableItem[]];
    expect(emitted[0]).toEqual([{id: 'newtag', label: 'newtag'}]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string},
    ];
    expect(change[1].type).toBe('create');
    wrapper.unmount();
  });

  it('hasCreate：无结果时 Enter 直接把键入文本创建为 token', async () => {
    const wrapper = mountTokenizer({
      value: [],
      hasCreate: true,
      searchSource: {bootstrap: () => [], search: () => []} as SearchSource,
    });
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = 'newtag';
    await input.trigger('input');
    await input.trigger('keydown', {key: 'Enter'});
    await nextTick();
    const emitted = wrapper.emitted('update:value')?.[0] as [SearchableItem[]];
    expect(emitted[0]).toEqual([{id: 'newtag', label: 'newtag'}]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string},
    ];
    expect(change[1].type).toBe('create');
    expect((input.element as HTMLInputElement).value).toBe('');
    wrapper.unmount();
  });

  it('hasCreate：低于 minQueryLength 时仍经 query entries 提供创建行', async () => {
    const wrapper = mountTokenizer({
      value: [],
      hasCreate: true,
      minQueryLength: 3,
      debounceMs: 0,
      searchSource: {bootstrap: () => [], search: () => []} as SearchSource,
    });
    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = 'ne';
    await input.trigger('input');
    await flushPromises();
    await nextTick();
    const options = document.querySelectorAll<HTMLElement>('[role="option"]');
    expect(options.length).toBe(1);
    expect(options[0]?.textContent).toContain('Create "ne"');
    wrapper.unmount();
  });

  it('onKeyDown 在内置选择处理后执行（TrailingKeyDownContext）', async () => {
    const onKeyDown = vi.fn();
    const wrapper = mountTokenizer({
      value: [],
      hasEntriesOnFocus: true,
      onKeyDown,
    });
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    await input.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[design]]);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect((onKeyDown.mock.calls[0]?.[0] as KeyboardEvent).defaultPrevented).toBe(true);
    wrapper.unmount();
  });

  it('已选中的条目不会再次出现在下拉结果里', async () => {
    const wrapper = mountTokenizer({value: [design], hasEntriesOnFocus: true});
    await inputOf(wrapper).trigger('focus');
    await flushPromises();
    await nextTick();
    const text = document.querySelector('[role="listbox"]')?.textContent ?? '';
    expect(text).not.toContain('Design');
    expect(text).toContain('Engineering');
    wrapper.unmount();
  });

  it('粘贴含分隔符的文本拆分为多个 token（hasCreate）', async () => {
    const wrapper = mountTokenizer({value: [], hasCreate: true});
    const input = inputOf(wrapper);
    const event = new Event('paste', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'clipboardData', {
      value: {getData: () => 'alpha, beta;gamma'},
    });
    input.element.dispatchEvent(event);
    await nextTick();
    const emitted = wrapper.emitted('update:value')?.[0] as [SearchableItem[]];
    expect(emitted[0].map(item => item.label)).toEqual([
      'alpha',
      'beta',
      'gamma',
    ]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string},
    ];
    expect(change[1].type).toBe('create');
    wrapper.unmount();
  });

  it('未启用 hasCreate 时粘贴保持原生行为', async () => {
    const wrapper = mountTokenizer({value: []});
    const input = inputOf(wrapper);
    const event = new Event('paste', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'clipboardData', {
      value: {getData: () => 'alpha, beta'},
    });
    input.element.dispatchEvent(event);
    await nextTick();
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });

  it('hasClear：Clear all 清空所有 token 并播报', async () => {
    const wrapper = mountTokenizer({value: [design, engineering], hasClear: true});
    const clear = wrapper.get('button.astryx-input-clear-button');
    await clear.trigger('click');
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([[]]);
    const change = wrapper.emitted('change')?.[0] as [
      SearchableItem[],
      {type: string},
    ];
    expect(change[1].type).toBe('remove');
    wrapper.unmount();
  });
});

describe('Tokenizer — aria / 焦点 / expose', () => {
  it('字段盒获得焦点时发 onFocus，离开时发 onBlur', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const wrapper = mountTokenizer({value: [], onFocus, onBlur});
    await inputOf(wrapper).trigger('focusin');
    expect(onFocus).toHaveBeenCalledTimes(1);
    await inputOf(wrapper).trigger('focusout');
    expect(onBlur).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('focus/blur/open/close 通过 expose 暴露（官方 handleRef）', () => {
    const wrapper = mountTokenizer({value: []});
    const vm = wrapper.vm as unknown as {
      focus: () => void;
      blur: () => void;
      open: () => void;
      close: () => void;
    };
    expect(typeof vm.focus).toBe('function');
    expect(typeof vm.blur).toBe('function');
    expect(typeof vm.open).toBe('function');
    expect(typeof vm.close).toBe('function');
    wrapper.unmount();
  });

  it('caller aria-labelledby 与字段 label id 合并', async () => {
    const html = await renderSsr({'aria-labelledby': 'external-label'});
    const match = html.match(/aria-labelledby="([^"]+)"/);
    expect(match).not.toBeNull();
    const ids = ((match as RegExpMatchArray)[1] ?? '').trim().split(/\s+/);
    expect(ids).toContain('external-label');
    expect(ids.length).toBeGreaterThan(1);
  });
});
