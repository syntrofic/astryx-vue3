// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file PowerSearch.test.ts
 * @output SSR 结构 / 变体 / 键盘选择 / token 编辑移除 / Clear all / 编辑器保存
 * @position 组件单测；L2 结构由 scripts/parity/parity-dom.mjs 覆盖。
 */

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import PowerSearch from './PowerSearch.vue';
import {
  createPowerSearchConfig,
  usePowerSearchConfig,
} from './powerSearchConfig';
import {computed} from 'vue';
import {formatFilterValue, formatTokenValueText} from './format';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import {
  createPowerSearchStrings,
  usePowerSearchStrings,
} from './PowerSearch.strings';
import {InternationalizationProvider} from '../InternationalizationProvider';
import {getResolve} from '../../i18n';
import type {PowerSearchOperator} from './PowerSearch.types';
import type {
  PowerSearchConfig,
  PowerSearchFilter,
} from './PowerSearch.types';

// 共享 i18n 的 shipped 英文门面（无 Provider 语义）：纯函数测试用。
const strings = createPowerSearchStrings(getResolve('en', {}));

const config: PowerSearchConfig = {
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
      group: 'Meta',
      description: 'Current status',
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
      operators: [{key: 'is_true', label: 'is true', value: {type: 'empty'}}],
    },
  ],
};

const filters: PowerSearchFilter[] = [
  {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  {field: 'archived', operator: 'is_true', value: {type: 'empty'}},
];

async function ssr(props: Record<string, unknown> = {}): Promise<string> {
  return renderToString(
    createSSRApp({
      render: () => h(PowerSearch as Component, {config, filters: [], ...props}),
    }),
  );
}

const mounted: Array<{unmount: () => void}> = [];

function mountPowerSearch(props: Record<string, unknown> = {}) {
  const wrapper = mount(PowerSearch as Component, {
    props: {config, filters: [], ...props},
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = '';
});

function inputOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('input.astryx-base-typeahead__input');
}

async function openMenu(wrapper: ReturnType<typeof mount>) {
  const input = inputOf(wrapper);
  await input.trigger('focus');
  await flushPromises();
  await nextTick();
  return document.querySelector('[role="listbox"]');
}

async function waitForMenu() {
  // BaseTypeahead 的 debounceMs=0 search 与 bootstrap 走 setTimeout / Promise。
  await new Promise(resolve => setTimeout(resolve, 10));
  await flushPromises();
  await nextTick();
}

async function selectFirstOption(wrapper: ReturnType<typeof mount>) {
  const input = inputOf(wrapper);
  // Upstream highlights the first row as soon as results load; Enter selects it
  // directly. ArrowDown would move the highlight to the second row.
  await input.trigger('keydown', {key: 'Enter'});
  await waitForMenu();
}

describe('PowerSearch SSR', () => {
  it('根元素 / Field / tokenizer 字段 / combobox input', async () => {
    const html = await ssr();
    expect(html).toContain('class="astryx-power-search"');
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('class="astryx-tokenizer');
    expect(html).toContain('role="group"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('placeholder="Search…"');
    expect(html).toContain('astryx-field-label');
  });

  it('label 默认视觉隐藏，isLabelHidden=false 时显示', async () => {
    const hidden = await ssr();
    expect(hidden).toContain('astryx-field-label--sr-only');
    const shown = await ssr({isLabelHidden: false, label: 'Filters'});
    expect(shown).not.toContain('astryx-field-label--sr-only');
    const doc = new DOMParser().parseFromString(shown, 'text/html');
    const label = doc.querySelector('label.astryx-field-label');
    expect(label?.textContent).toBe('Filters');
    expect(label?.getAttribute('for')).toBe(doc.querySelector('input[role="combobox"]')?.id);
  });

  it('size 反射到 data-size 与 input 盒子尺寸类', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await ssr({size});
      expect(html, size).toContain(`data-size="${size}"`);
      expect(html, size).toContain(`astryx-tokenizer--size-${size}`);
    }
  });

  it('过滤器的 token 文本 / 移除按钮 / EndLane spinner', async () => {
    const html = await ssr({filters});
    expect(html).toContain('Status: is');
    expect(html).toContain('>Open</span>');
    expect(html).toContain('aria-label="Remove Status: is Open"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    // 空 operator token 不声明编辑器（无 aria-haspopup）。
    expect(html).toContain('aria-label="Archived: is true"');
    expect(html).toContain('data-astryx-token-remove');
    // EndLane 的 idle Spinner（官方 role=img）
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Loading"');
  });

  it('disabled：data-disabled / input readonly + aria-disabled', async () => {
    const html = await ssr({filters, isDisabled: true});
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('readonly');
    // disabled 时 EndLane 无 busy 槽、无 clear
    expect(html).not.toContain('role="img"');
  });

  it('resultCount 数字/字符串与 endContent', async () => {
    expect(await ssr({resultCount: 12})).toContain('12 results');
    expect(await ssr({resultCount: 1})).toContain('1 result');
    expect(await ssr({resultCount: 'No matches'})).toContain('No matches');
    const html = await ssr({resultCount: 3, endContent: 'XYZ'});
    expect(html).toContain('3 results');
    expect(html).toContain('XYZ');
  });

  it('status message 通过 Field 渲染并连线 aria-describedby', async () => {
    const html = await ssr({
      status: {type: 'error', message: 'Bad query'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('Bad query');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="');
  });

  it('data-testid 落到 combobox input', async () => {
    const html = await ssr({'data-testid': 'issue-search'});
    expect(html).toContain('data-testid="issue-search"');
  });

  it('只读：token 无移除按钮、无 clear', async () => {
    const html = await ssr({filters, isReadOnly: true});
    expect(html).not.toContain('data-astryx-token-remove');
    expect(html).not.toContain('Clear all');
  });
});

describe('PowerSearch 交互', () => {
  it('聚焦输入打开字段建议列表（combobox → listbox）', async () => {
    const wrapper = mountPowerSearch();
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await flushPromises();
    await nextTick();
    const listbox = document.querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    expect(input.attributes('aria-expanded')).toBe('true');
    expect(input.attributes('aria-controls')).toBe(listbox?.id);
    expect(
      listbox?.querySelectorAll('[role="option"]').length ?? 0,
    ).toBeGreaterThan(0);
    // 分组标题（Status/Priority 的 Meta 组）
    expect(listbox?.textContent).toContain('Meta');
    expect(listbox?.textContent).toContain('Title');
  });

  it('键盘 ArrowDown + Enter 选择 field → 打开编辑弹层', async () => {
    const wrapper = mountPowerSearch();
    await openMenu(wrapper);
    await selectFirstOption(wrapper);
    // create 模式：官方 layer 无 role（只有 editing 才 role=dialog），
    // 弹层内容直接查内部容器。
    const editor = document.querySelector('.astryx-power-search__edit-popover');
    expect(editor).not.toBeNull();
    expect(editor?.textContent).toContain('Title');
  });

  it('选择 empty operator 字段立即新增过滤器', async () => {
    const wrapper = mountPowerSearch();
    const input = inputOf(wrapper);
    await input.trigger('focus');
    await waitForMenu();
    await input.setValue('archived');
    await waitForMenu();
    // 输入后 BaseTypeahead 重新查询，菜单需刷新。
    expect(
      document.querySelectorAll('[role="option"]').length,
    ).toBeGreaterThan(0);
    await selectFirstOption(wrapper);
    const emitted = wrapper.emitted('change');
    expect(emitted).toBeTruthy();
    const [nextFilters, changeType, index] = emitted?.[0] ?? [];
    expect(changeType).toBe('add');
    expect(index).toBe(0);
    expect(nextFilters).toEqual([
      {field: 'archived', operator: 'is_true', value: {type: 'empty'}},
    ]);
  });

  it('编辑器输入值并 Apply → 新增 string 过滤器', async () => {
    const wrapper = mountPowerSearch();
    await openMenu(wrapper);
    await selectFirstOption(wrapper);
    const editorInput = document.querySelector<HTMLInputElement>(
      '.astryx-power-search__edit-value-editor input',
    );
    expect(editorInput).not.toBeNull();
    editorInput!.value = 'bug';
    editorInput!.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    const apply = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === 'Apply',
    );
    expect(apply).toBeTruthy();
    apply!.click();
    await flushPromises();
    const emitted = wrapper.emitted('change');
    const [nextFilters, changeType] = emitted?.[0] ?? [];
    expect(changeType).toBe('add');
    expect(nextFilters).toEqual([
      {
        field: 'title',
        operator: 'contains',
        value: {type: 'string', value: 'bug'},
      },
    ]);
  });

  it('token × 移除 → change remove', async () => {
    const wrapper = mountPowerSearch({filters});
    const removeButton = wrapper.get('[data-astryx-token-remove]');
    await removeButton.trigger('click');
    const emitted = wrapper.emitted('change');
    expect(emitted?.[0]?.[1]).toBe('remove');
    expect(emitted?.[0]?.[2]).toBe(0);
    expect(emitted?.[0]?.[0]).toEqual([filters[1]]);
  });

  it('空输入 Backspace 移除最后一个过滤器', async () => {
    const wrapper = mountPowerSearch({filters});
    const input = inputOf(wrapper);
    await input.trigger('keydown', {key: 'Backspace'});
    const emitted = wrapper.emitted('change');
    expect(emitted?.[0]?.[1]).toBe('remove');
    expect(emitted?.[0]?.[0]).toEqual([filters[0]]);
  });

  it('点击 token 打开编辑弹层（role=dialog，名字为 token 全文）', async () => {
    const wrapper = mountPowerSearch({filters});
    await wrapper.get('.astryx-token__control').trigger('click');
    await flushPromises();
    await nextTick();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-label')).toBe('Status: is Open');
  });

  it('Clear all 只移除可编辑过滤器，保留 read-only', async () => {
    const wrapper = mountPowerSearch({
      filters: [
        filters[0],
        {...filters[1], isReadOnly: true},
      ],
    });
    const clear = wrapper.get('button.astryx-input-clear-button');
    await clear.trigger('click');
    const emitted = wrapper.emitted('change');
    expect(emitted?.[0]?.[1]).toBe('remove');
    expect(emitted?.[0]?.[0]).toEqual([
      {field: 'archived', operator: 'is_true', value: {type: 'empty'}, isReadOnly: true},
    ]);
  });

  it('focusTypeahead / blurTypeahead 通过 expose 暴露', async () => {
    const wrapper = mountPowerSearch();
    const exposed = wrapper.vm as unknown as {
      focusTypeahead: () => void;
      blurTypeahead: () => void;
    };
    expect(typeof exposed.focusTypeahead).toBe('function');
    expect(typeof exposed.blurTypeahead).toBe('function');
    exposed.focusTypeahead();
    await nextTick();
    expect(document.activeElement).toBe(inputOf(wrapper).element);
  });

  it('Escape 关闭编辑弹层', async () => {
    const wrapper = mountPowerSearch({filters});
    await wrapper.get('.astryx-token__control').trigger('click');
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    const popover = document.querySelector('[role="dialog"]') as HTMLElement;
    popover.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    await flushPromises();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});


describe('createPowerSearchConfig / applyFilters', () => {
  const definitions = [
    {key: 'name', type: 'string', label: 'Name'},
    {
      key: 'status',
      type: 'enum',
      label: 'Status',
      enumValues: [
        {value: 'open', label: 'Open'},
        {value: 'closed', label: 'Closed'},
      ],
    },
    {key: 'age', type: 'number', label: 'Age'},
    {key: 'active', type: 'boolean', label: 'Active'},
  ] as const;

  it('构建官方默认 operators 并应用过滤器', () => {
    const {config: built, applyFilters} = createPowerSearchConfig(
      definitions,
      'People',
    );
    expect(built.name).toBe('People');
    expect(built.fields.map(field => field.key)).toEqual([
      'name',
      'status',
      'age',
      'active',
    ]);
    const status = built.fields[1]!;
    expect(status.operators.map(operator => operator.key)).toEqual([
      'is',
      'is_not',
      'is_any_of',
      'is_none_of',
    ]);

    const rows = [
      {name: 'Jane', status: 'open', age: 30, active: true},
      {name: 'Sam', status: 'closed', age: 20, active: false},
    ];
    expect(
      applyFilters(
        [{field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}}],
        rows,
      ),
    ).toEqual([rows[0]]);
    expect(
      applyFilters(
        [{field: 'name', operator: 'contains', value: {type: 'string', value: 'ja'}}],
        rows,
      ),
    ).toEqual([rows[0]]);
    expect(
      applyFilters(
        [{field: 'age', operator: 'greater_than', value: {type: 'float', value: 25}}],
        rows,
      ),
    ).toEqual([rows[0]]);
    expect(
      applyFilters(
        [{field: 'active', operator: 'is_false', value: {type: 'empty'}}],
        rows,
      ),
    ).toEqual([rows[1]]);
    expect(applyFilters([], rows)).toEqual(rows);
  });

  it('usePowerSearchConfig 返回 computed 结果', () => {
    const result = usePowerSearchConfig(definitions);
    const {config, applyFilters} = result;
    expect(config).toBe(result.value.config);
    expect(applyFilters).toBe(result.value.applyFilters);
    expect(result.value.config.name).toBe('PowerSearchConfig');
    expect(result.value.applyFilters([], [])).toEqual([]);
    expect(computed(() => result.value.config.fields.length).value).toBe(4);
  });
});

describe('格式化工具', () => {
  const enumOperator: PowerSearchOperator = {
    key: 'is',
    label: 'is',
    value: {
      type: 'enum',
      values: [
        {value: 'open', label: 'Open'},
        {value: 'closed', label: 'Closed'},
      ],
    },
  };

  it('resolveOperatorLabel 支持 label 与 i18nKey 两种变体', () => {
    expect(resolveOperatorLabel(enumOperator)).toBe('is');
    expect(
      resolveOperatorLabel({
        key: 'is_true',
        i18nKey: '@astryx.powersearch.operator.isTrue',
        value: {type: 'empty'},
      }),
    ).toBe('is true');
  });

  it('formatFilterValue 按值类型输出', () => {
    expect(
      formatFilterValue(
        enumOperator.value,
        {type: 'enum', value: 'open'},
        40,
        strings.format,
      ),
    ).toBe('Open');
    expect(
      formatFilterValue(
        {type: 'float', units: 'pts'},
        {type: 'float', value: 12.5},
        40,
        strings.format,
      ),
    ).toBe('12.5 pts');
    expect(
      formatFilterValue(
        {type: 'string'},
        {type: 'string', value: 'billing bug'},
        6,
        strings.format,
      ),
    ).toContain('…');
  });

  it('formatTokenValueText 的空值/日期范围/列表摘要', () => {
    expect(
      formatTokenValueText(
        {type: 'empty'},
        {type: 'empty'},
        40,
        strings.format,
      ),
    ).toBeNull();
    expect(
      formatTokenValueText(
        {
          type: 'enum_list',
          values: [
            {value: 'open', label: 'Open'},
            {value: 'closed', label: 'Closed'},
          ],
        },
        {type: 'enum_list', value: ['open', 'closed']},
        40,
        strings.format,
      ),
    ).toBe('Open, Closed');
    expect(
      formatTokenValueText(
        {type: 'date_range'},
        {
          type: 'date_range',
          value: {
            start: {type: 'ABSOLUTE', unixSeconds: 0},
            end: {type: 'ABSOLUTE', unixSeconds: 60},
          },
        },
        40,
        strings.format,
      ),
    ).toBe('Jan 1, 1970');
    expect(formatTokenValueText(
      {type: 'date_range'},
      {type: 'date_range', value: {start: {type: 'NOW'}, end: {type: 'NOW'}}},
      40, strings.format, 'en', undefined, 'gregory', false,
    )).toBe('date range');
  });
});

describe('PowerSearch i18n（共享层接线）', () => {
  it('usePowerSearchStrings 跟随 InternationalizationProvider 的 catalog', () => {
    const Child = defineComponent({
      setup() {
        const strings = usePowerSearchStrings();
        return () =>
          h('span', {
            'data-label': strings.search.label,
            'data-count': strings.search.resultCount(2),
            'data-format': strings.format.itemsCount(3),
          });
      },
    });
    const wrapper = mount(InternationalizationProvider, {
      props: {
        locale: 'fr-FR',
        messages: {
          'fr-FR': {
            '@astryx.powersearch.label': 'Rechercher',
            '@astryx.powersearch.resultCount':
              '{count, number} résultat(s)',
            '@astryx.powersearch.valueEditor.itemsCount':
              '{count, number} élément(s)',
          },
        },
      },
      slots: {default: () => h(Child)},
    });
    const span = wrapper.get('span');
    expect(span.attributes('data-label')).toBe('Rechercher');
    expect(span.attributes('data-count')).toBe('2 résultat(s)');
    expect(span.attributes('data-format')).toBe('3 élément(s)');
    wrapper.unmount();
  });
});
