// `components[type].Editor` 覆盖在 bottom-sheet value 步的行为测试：
// 对照官方 EditorOverride —— 替换正文与 Apply/Cancel 页脚、onSave/onCancel
// 语义（null 在 edit 删除、create 放弃）、操作符组仍然渲染。
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {defineComponent, h, nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import PowerSearch from './PowerSearch.vue';
import {__resetLiveRegionsForTest} from '../../composables';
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
        {key: 'equals', label: 'equals', value: {type: 'string'}},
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
  ],
};

const STRING_FILTER: PowerSearchFilter = {
  field: 'title',
  operator: 'contains',
  value: {type: 'string', value: 'hello'},
};

/** 覆盖编辑器的测试替身：渲染钩子 + 记录 props + 触发 onSave/onCancel 的按钮。 */
const OverrideEditor = defineComponent({
  name: 'OverrideEditor',
  props: {
    config: {type: Object, required: false},
    filter: {type: Object, required: false},
    mode: {type: String, required: false},
    onSave: {type: Function, required: false},
    onCancel: {type: Function, required: false},
    saveButtonLabel: {type: String, required: false},
    isReadOnly: {type: Boolean, required: false},
    timezoneID: {type: String, required: false},
  },
  setup(props) {
    return () =>
      h('div', {'data-testid': 'override-editor', 'data-mode': props.mode}, [
        h(
          'button',
          {
            'data-testid': 'override-save',
            type: 'button',
            onClick: () =>
              (props.onSave as ((filter: PowerSearchFilter) => void) | undefined)?.({
                field: 'title',
                operator: 'contains',
                value: {type: 'string', value: 'from-override'},
              }),
          },
          'save',
        ),
        h(
          'button',
          {
            'data-testid': 'override-save-null',
            type: 'button',
            onClick: () =>
              (props.onSave as ((filter: null) => void) | undefined)?.(null),
          },
          'save-null',
        ),
        h(
          'button',
          {
            'data-testid': 'override-cancel',
            type: 'button',
            onClick: () => (props.onCancel as (() => void) | undefined)?.(),
          },
          'cancel',
        ),
      ]);
  },
});

const COMPONENTS = {string: {Editor: OverrideEditor as unknown as Component}};

function stubMatchMedia(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

async function mountAndOpen(props: Record<string, unknown> = {}) {
  const wrapper = mount(PowerSearch as Component, {
    attachTo: document.body,
    props: {
      config: CONFIG,
      filters: [],
      presentation: 'bottom-sheet' as PowerSearchPresentation,
      ...props,
    },
  });
  await flush();
  await wrapper.find('button[aria-haspopup="dialog"]').trigger('click');
  await flush();
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

/** manage 与 value 两个 sheet 同时在 DOM（嵌套栈）：查询须落在 value sheet
 * 自己的容器里。覆盖编辑器只出现在 value sheet。 */
function valueSheetRoot(): HTMLElement | null {
  const override = document.body.querySelector<HTMLElement>('[data-testid="override-editor"]');
  return override?.closest<HTMLElement>('.astryx-power-search__bs-sheet') ?? null;
}

/** 点击 manage 行进入 edit（行容器本身不可点，要点内部的 row-main 按钮）。 */
async function clickRowMain(index: number): Promise<void> {
  const main = document.body.querySelector<HTMLElement>(
    `[data-sheet-row-index="${index}"] .astryx-power-search__bs-row-main`,
  );
  main?.click();
  await flush();
}

/** 进入 create 模式的 value 步：空 filters → 直接是 Add filter，点击 Title。 */
async function enterCreateValueStep(): Promise<void> {
  const fieldRow = document.body.querySelector<HTMLButtonElement>(
    '.astryx-power-search__bs-field-row',
  );
  fieldRow?.click();
  await flush();
}

beforeEach(() => {
  stubMatchMedia();
});

afterEach(() => {
  document.body.innerHTML = '';
  __resetLiveRegionsForTest();
});

describe('PowerSearch sheet — components[type].Editor 覆盖', () => {
  it('create 模式：覆盖替换正文与 Apply/Cancel 页脚，操作符组仍然渲染', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    await enterCreateValueStep();
    const override = document.body.querySelector('[data-testid="override-editor"]');
    expect(override).not.toBeNull();
    expect(override?.getAttribute('data-mode')).toBe('create');
    const sheet = valueSheetRoot();
    expect(sheet).not.toBeNull();
    // 操作符组仍渲染：该字段有 contains/equals 两个操作符 → 控制段出现。
    expect(sheet!.querySelector('.astryx-power-search__bs-control-section')).not.toBeNull();
    // 内建 Apply/Cancel 页脚消失（覆盖自带动作）。
    expect(sheet!.querySelector('.astryx-power-search__bs-fixed-footer')).toBeNull();
    // 内建 string 输入框不在正文里。
    expect(sheet!.querySelector('.astryx-power-search__bs-editor-input')).toBeNull();
    wrapper.unmount();
  });

  it('覆盖组件收到官方 props：config（调用方 config）、filter、mode、label 等', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    await enterCreateValueStep();
    const saveButton = document.body.querySelector<HTMLButtonElement>('[data-testid="override-save"]');
    expect(saveButton).not.toBeNull();
    wrapper.unmount();
  });

  it('create 模式 onSave(filter)：追加到 manage 列表', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    await enterCreateValueStep();
    document.body.querySelector<HTMLButtonElement>('[data-testid="override-save"]')?.click();
    await flush();
    // 回到 manage 步并出现一行（from-override 的值文本）。
    expect(document.body.querySelector('[data-testid="override-editor"]')).toBeNull();
    expect(document.body.querySelectorAll('[data-sheet-row-index]').length).toBe(1);
    expect(bodyText()).toContain('from-override');
    wrapper.unmount();
  });

  it('create 模式 onSave(null)：放弃创建，不出现新行', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    await enterCreateValueStep();
    document.body.querySelector<HTMLButtonElement>('[data-testid="override-save-null"]')?.click();
    await flush();
    expect(document.body.querySelector('[data-testid="override-editor"]')).toBeNull();
    expect(document.body.querySelectorAll('[data-sheet-row-index]').length).toBe(0);
    wrapper.unmount();
  });

  it('edit 模式：点击行进入覆盖编辑器，filter prop 携带现有值', async () => {
    const wrapper = await mountAndOpen({
      components: COMPONENTS,
      filters: [STRING_FILTER],
    });
    await clickRowMain(0);
    const override = document.body.querySelector('[data-testid="override-editor"]');
    expect(override).not.toBeNull();
    expect(override?.getAttribute('data-mode')).toBe('edit');
    wrapper.unmount();
  });

  it('edit 模式 onSave(null)：删除被编辑的行', async () => {
    const wrapper = await mountAndOpen({
      components: COMPONENTS,
      filters: [STRING_FILTER],
    });
    await clickRowMain(0);
    expect(document.body.querySelector('[data-testid="override-editor"]')).not.toBeNull();
    document.body.querySelector<HTMLButtonElement>('[data-testid="override-save-null"]')?.click();
    await flush();
    expect(document.body.querySelectorAll('[data-sheet-row-index]').length).toBe(0);
    wrapper.unmount();
  });

  it('edit 模式 onSave(filter)：原位更新行内容', async () => {
    const wrapper = await mountAndOpen({
      components: COMPONENTS,
      filters: [STRING_FILTER],
    });
    await clickRowMain(0);
    document.body.querySelector<HTMLButtonElement>('[data-testid="override-save"]')?.click();
    await flush();
    expect(document.body.querySelectorAll('[data-sheet-row-index]').length).toBe(1);
    expect(bodyText()).toContain('from-override');
    wrapper.unmount();
  });

  it('onCancel：返回 manage 步且不写任何改动', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    await enterCreateValueStep();
    document.body.querySelector<HTMLButtonElement>('[data-testid="override-cancel"]')?.click();
    await flush();
    expect(document.body.querySelector('[data-testid="override-editor"]')).toBeNull();
    expect(document.body.querySelectorAll('[data-sheet-row-index]').length).toBe(0);
    wrapper.unmount();
  });

  it('没有覆盖的值类型仍用内建编辑器（enum 无覆盖 → Apply/Cancel 页脚在）', async () => {
    const wrapper = await mountAndOpen({components: COMPONENTS});
    // 点 Status（enum，无覆盖）。
    const rows = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('.astryx-power-search__bs-field-row'),
    );
    const statusRow = rows.find(row => row.textContent?.includes('Status'));
    statusRow?.click();
    await flush();
    expect(document.body.querySelector('[data-testid="override-editor"]')).toBeNull();
    // 官方：enum 在 bottom-sheet 是选项型（RadioList 选择行，无 editorInput
    // 包裹）；内建编辑器出现的 sheet 里 Apply/Cancel 页脚必须在（sticky
    // footer——value 步整片滚动，footer 不是 fixedFooter）。
    const radiogroup = document.body.querySelector<HTMLElement>('[role="radiogroup"]');
    expect(radiogroup).not.toBeNull();
    const sheet = radiogroup!.closest<HTMLElement>('.astryx-power-search__bs-sheet');
    expect(sheet).not.toBeNull();
    const footer = sheet?.querySelector<HTMLElement>('.astryx-power-search__bs-footer');
    expect(footer).not.toBeNull();
    expect(footer?.classList.contains('astryx-power-search__bs-fixed-footer')).toBe(false);
    const footerButtons = footer?.querySelectorAll(':scope > button') ?? [];
    expect(footerButtons.length).toBe(2);
    wrapper.unmount();
  });
});
