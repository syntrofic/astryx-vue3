// Copyright (c) Meta Platforms, Inc. and affiliates.
// List 组件测试：SSR 结构 / density / edge / header / listStyle / 上下文传播。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, shallowRef, type Component, type Ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import List from './List.vue';
import ListItem from './ListItem.vue';
import {createReorderable, type Reorderable} from '../../reorderable';
import {createAnimatedLayout} from '../../motion/animatedLayout';
import {reorderHandleGrowth} from './reorderHandleGrowth';
import {ListReorderScope, useListReorderScope} from './ListReorderScope';
import {__testListLayoutMotion, keepPresentation} from './useListLayoutMotion';

describe('List reorder handle placement', () => {
  it('clips coarse touch expansion to the list on both block edges', () => {
    const list = document.createElement('ul');
    const handle = document.createElement('button');
    list.append(handle);
    list.getBoundingClientRect = () => new DOMRect(0, 3, 100, 28);
    expect(reorderHandleGrowth({top: 10, bottom: 26, left: 8, right: 24}, rect => rect, handle))
      .toEqual({top: 7, bottom: 5, left: 14, right: 14});
  });

  it('places adaptive grips before start content and keeps the keyboard session working', async () => {
    const onReorder = vi.fn();
    const reorderable = createReorderable({
      handle: {placement: 'start', revealBehavior: 'adaptive'}, onReorder, isReorderable: key => key !== 'Fixed',
    });
    const wrapper = mount(List as Component, {
      props: {reorderable},
      slots: {default: () => ['A', 'B', 'Fixed'].map(itemKey =>
        h(ListItem, {itemKey, label: itemKey}, {start: () => 'Before', end: () => 'After'}))},
      attachTo: document.body,
    });
    try {
      const first = wrapper.get('li');
      const button = first.get('[data-astryx-list-reorder]');
      expect(first.element.firstElementChild).toBe(button.element);
      expect(first.get('.astryx-item__start').text()).toBe('Before');
      expect(first.get('.astryx-item__end').text()).toBe('After');
      expect(button.find('svg').exists()).toBe(true);
      expect(button.classes()).toContain('astryx-list-item__reorder-handle--hanging');
      expect(wrapper.get('ul').classes()).toContain('astryx-list--grip-start');
      expect(wrapper.findAll('[data-astryx-list-reorder]')).toHaveLength(2);
      expect(wrapper.get('li:last-child').classes()).toContain('astryx-list-item--grip-space');
      await button.trigger('click');
      expect(button.attributes('aria-pressed')).toBe('true');
      await button.trigger('keydown', {key: 'ArrowDown'});
      expect(onReorder).toHaveBeenCalledWith({key: 'A', to: 1});
    } finally {
      wrapper.unmount();
    }
  });

  it('keeps always-visible end grips inside the slot and adaptive grips outside it', async () => {
    const row = () => h(ListItem, {itemKey: 'a', label: 'A'}, {end: () => 'After'});
    const wrapper = mount(List as Component, {
      props: {reorderable: createReorderable({onReorder: vi.fn()})},
      slots: {default: row},
    });
    try {
      expect(wrapper.get('.astryx-item__end').find('[data-astryx-list-reorder]').exists()).toBe(true);
      expect(wrapper.get('[data-astryx-list-reorder]').find('svg').exists()).toBe(true);
      expect(wrapper.get('ul').classes()).toContain('astryx-list--grips');
      await wrapper.setProps({edge: 'bleed', reorderable: createReorderable({
        onReorder: vi.fn(), handle: {revealBehavior: 'adaptive'},
      })});
      const grip = wrapper.get('[data-astryx-list-reorder]');
      expect(wrapper.get('li').element.lastElementChild).toBe(grip.element);
      expect(grip.classes()).not.toContain('astryx-list-item__reorder-handle--hanging');
      expect(grip.classes()).toContain('astryx-list-item__reorder-handle--adaptive');
    } finally {
      wrapper.unmount();
    }
  });
});

describe('ListReorderScope', () => {
  it('provides a nullable session and reorders native rows through its handles', async () => {
    const order = ref(['Alpha', 'Beta', 'Fixed']);
    const enabled = shallowRef<Reorderable | undefined>(createReorderable({
      onReorder({key, to}) {
        const next = [...order.value];
        next.splice(next.indexOf(String(key)), 1);
        next.splice(to, 0, String(key));
        order.value = next;
      },
    }));
    let scope: ReturnType<typeof useListReorderScope> | undefined;
    const wrapper = mount(defineComponent({
      setup() {
        const list = shallowRef<HTMLElement | null>(null);
        const fixed = shallowRef<HTMLElement | null>(null);
        const reorder = useListReorderScope(enabled, () => list.value, 'scope-instructions');
        scope = reorder;
        return () => {
          const context = reorder.value;
          const session = context?.session;
          return h(ListReorderScope, {reorder: context}, {
            default: () => h('div', {ref: list, ...session?.listStyle}, order.value.map(key => h('div', {
              key, 'data-row': key, ...session?.rowStyle, ...(key === 'Fixed' && {ref: fixed}),
            }, [
              key,
              session == null ? null : key === 'Fixed'
                ? h(session.RowName, {row: fixed, label: 'Fixed'})
                : h(session.Handle, {itemKey: key, label: h('strong', key)}),
            ]))),
          });
        };
      },
    }), {attachTo: document.body});
    try {
      const session = scope?.value?.session;
      expect(session).toBeDefined();
      expect(scope?.value?.options.onReorder).toBeTypeOf('function');
      session?.commit();
      const firstHandle = wrapper.get('[data-row="Alpha"] button');
      expect(firstHandle.attributes('aria-label')).toMatch(/Alpha/u);
      expect(wrapper.find('#scope-instructions').exists()).toBe(true);
      await firstHandle.trigger('click');
      expect(session?.ownsCommit()).toBe(true);
      await firstHandle.trigger('keydown', {key: 'ArrowDown'});
      await nextTick();
      expect(wrapper.findAll('[data-row]').map(row => row.attributes('data-row'))).toEqual(['Beta', 'Alpha', 'Fixed']);
      await wrapper.get('[data-row="Alpha"] button').trigger('keydown', {key: 'Escape'});
      expect(session?.ownsCommit()).toBe(false);
      enabled.value = undefined;
      await nextTick();
      expect(scope?.value).toBeNull();
      expect(wrapper.find('[data-astryx-list-reorder]').exists()).toBe(false);
      expect(wrapper.get('[data-row="Alpha"]').text()).toBe('Alpha');
    } finally {
      wrapper.unmount();
    }
  });
});

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({render: () => h(List as Component, props, slots)});
  return renderToString(app);
}

describe('List', () => {
  it('SSR 渲染 ul：稳定类 + role=list + data-density / data-list-style', async () => {
    const html = await render({}, {default: () => h('li', 'One')});
    expect(html).toContain('<ul');
    expect(html).toContain('class="astryx-list');
    expect(html).toContain('role="list"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-list-style="none"');
    expect(html).toContain('<li>One</li>');
  });

  it('density / hasDividers / edge 产出内部修饰类', async () => {
    const html = await render(
      {density: 'compact', hasDividers: true, edge: 'outset'},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('data-density="compact"');
    expect(html).toContain('astryx-list--dividers');
    expect(html).toContain('astryx-list--reaches-container');
  });

  it('listStyle=decimal 渲染 ol 并写 start（start>1 时用动态 counter 变量）', async () => {
    const html = await render(
      {listStyle: 'decimal', start: 3},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('<ol');
    expect(html).toContain('start="3"');
    expect(html).toContain('data-list-style="decimal"');
    expect(html).toMatch(/style="--astryx-list-counter:astryx-list 2;?/);
  });

  it('listStyle=decimal 且 start=1 时不写 start，用静态 counter', async () => {
    const html = await render(
      {listStyle: 'decimal', start: 1},
      {default: () => h('li', 'x')},
    );
    expect(html).not.toContain('start="1"');
    expect(html).toContain('astryx-list--counter');
  });

  it('header 渲染包裹元素、header id 与 aria-labelledby 关联', async () => {
    const html = await render({header: 'Title'}, {default: () => h('li', 'x')});
    expect(html).toContain('astryx-list__wrapper');
    expect(html).toContain('astryx-list__header');
    const headerId = /<div id="([^"]+)" class="astryx-list__header"/.exec(html)?.[1];
    expect(headerId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${headerId}"`);
  });

  it('edge=bleed 且无 header 时列表元素带 data-container-corner', async () => {
    const html = await render({edge: 'bleed'}, {default: () => h('li', 'x')});
    expect(html).toContain('data-container-corner');
  });

  it('edgeCompensation=inline 等价于 edge=outset；edge 优先', async () => {
    const compensation = await render(
      {edgeCompensation: 'inline'},
      {default: () => h('li', 'x')},
    );
    expect(compensation).toContain('astryx-list--reaches-container');
    const both = await render(
      {edge: 'padded', edgeCompensation: 'inline'},
      {default: () => h('li', 'x')},
    );
    expect(both).not.toContain('astryx-list--reaches-container');
  });

  it('ListItem 通过 ListContext 继承 density / listStyle 并绘制 marker', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(List as Component, {density: 'compact', listStyle: 'disc'}, {
            default: () => h(ListItem as Component, {label: 'Row'}),
          }),
      }),
    );
    const li = wrapper.find('li');
    expect(li.exists()).toBe(true);
    expect(li.classes()).toContain('astryx-list-item');
    expect(li.attributes('data-density')).toBe('compact');
    expect(li.find('.astryx-list-item__marker-disc').exists()).toBe(true);
  });

  it('有序列表的 ListItem 使用共享 marker 列（marker-content 包裹）', () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(List as Component, {listStyle: 'decimal'}, {
            default: () => h(ListItem as Component, {label: 'Row'}),
          }),
      }),
    );
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    expect(wrapper.find('li').attributes('data-astryx-focus-owner')).toBeUndefined();
  });

  it('ListItem 重渲染后 marker 接缝仍按身份命中（共享列保持两格）', async () => {
    const wrapper = mount(
      defineComponent({
        data: () => ({label: 'Row'}),
        render() {
          return h(
            List as Component,
            {listStyle: 'decimal'},
            {
              default: () =>
                h(ListItem as Component, {label: (this as {label: string}).label}),
            },
          );
        },
      }),
    );
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    (wrapper.vm as unknown as {label: string}).label = 'Updated row';
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.astryx-item__label').text()).toBe('Updated row');
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
  });

  it('List listStyle 切换（decimal → disc）后 marker 接缝随之切换', async () => {
    const wrapper = mount(
      defineComponent({
        data: () => ({listStyle: 'decimal'}),
        render() {
          return h(
            List as Component,
            {listStyle: (this as {listStyle: string}).listStyle},
            {default: () => h(ListItem as Component, {label: 'Row'})},
          );
        },
      }),
    );
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    (wrapper.vm as unknown as {listStyle: string}).listStyle = 'disc';
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.astryx-list-item__marker-disc').exists()).toBe(true);
    // 非编号行不再走 marker/content 两格。
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(false);
  });

  it('xstyle / style 合并到内联样式', async () => {
    const html = await render(
      {xstyle: {'margin-top': '4px'}, style: {color: 'red'}},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('margin-top:4px');
    expect(html).toContain('color:red');
  });
});


describe('useListLayoutMotion — travelling rows', () => {
  it('交叉行中 glide 较长者上浮；等长时向上的低行上浮', () => {
    const upper = document.createElement('li');
    const lower = document.createElement('li');
    // 旧顺序 upper 在 0、lower 在 40；新位置 upper 到 120、lower 到 0：两行交叉。
    expect(__testListLayoutMotion.crossingRiders([
      {element: upper, from: 0, to: 120},
      {element: lower, from: 40, to: 0},
    ])).toEqual([upper]);

    // 等长时向上滑的低行上浮（官方注释：on a tie, the row gliding up rides above）。
    expect(__testListLayoutMotion.crossingRiders([
      {element: upper, from: 0, to: 40},
      {element: lower, from: 40, to: 0},
    ])).toEqual([lower]);
  });

  it('不交叉的行不上浮（移除/插入场景只花两遍扫描）', () => {
    const a = document.createElement('li');
    const b = document.createElement('li');
    // 两行同向下移（插入导致的跟随），目的地保持上下关系：不交叉。
    expect(__testListLayoutMotion.crossingRiders([
      {element: a, from: 0, to: 40},
      {element: b, from: 40, to: 80},
    ])).toEqual([]);
  });

  it('并发 travelling 标记互不清除，最后一个结束时才移除属性', () => {
    const row = document.createElement('li');
    const first = __testListLayoutMotion.markTravelling(row);
    const second = __testListLayoutMotion.markTravelling(row);
    expect(row.hasAttribute(__testListLayoutMotion.travellingAttribute)).toBe(true);
    first();
    expect(row.hasAttribute(__testListLayoutMotion.travellingAttribute)).toBe(true);
    second();
    expect(row.hasAttribute(__testListLayoutMotion.travellingAttribute)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 布局更新（官方 listLayoutUpdates）：退场保留 / keepPresentation / FLIP / 进入
// ---------------------------------------------------------------------------

const rowHeights = new WeakMap<Element, number>();
const staticBoxes = new WeakMap<Element, {top: number; height: number}>();
const originalRowRect = HTMLElement.prototype.getBoundingClientRect;
/** 未显式登记的行高默认值——新进入的行在 mount 后才存在，靠它获得高度。 */
let defaultRowHeight = 40;

function rowHeightOf(row: Element): number {
  return rowHeights.get(row) ?? defaultRowHeight;
}

function layoutRect(top: number, height: number): DOMRect {
  return {
    x: 0, y: top, top, bottom: top + height, left: 0, right: 320, width: 320, height,
    toJSON: () => ({}),
  } as DOMRect;
}

/**
 * jsdom 不做布局：按 DOM 顺序为行模型化垂直布局。负的 margin-block-end（退场的
 * 「让出空间」）把它后面行的位置往上拉，和真实浏览器一致。
 */
function modelRowTop(row: Element): number {
  let top = 0;
  for (const child of Array.from(row.parentElement?.children ?? [])) {
    if (child === row) break;
    const marginEnd =
      Number.parseFloat(
        (child as HTMLElement).style?.getPropertyValue?.('margin-block-end') ?? '',
      ) || 0;
    top += rowHeightOf(child) + marginEnd;
  }
  return top;
}

function installLayoutModel(): void {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.tagName === 'LI') return layoutRect(modelRowTop(this), rowHeightOf(this));
    const box = staticBoxes.get(this);
    if (box != null) return layoutRect(box.top, box.height);
    return originalRowRect.call(this);
  };
}

function uninstallLayoutModel(): void {
  HTMLElement.prototype.getBoundingClientRect = originalRowRect;
}

interface MountedList {
  readonly container: HTMLElement;
  readonly list: HTMLElement;
  readonly keys: Ref<string[]>;
  readonly rows: () => HTMLElement[];
  readonly wrapper: {unmount(): void};
}

async function mountAnimatedList(
  initial: string[],
  {rowHeight = 40}: {rowHeight?: number} = {},
): Promise<MountedList> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  staticBoxes.set(container, {top: 0, height: 4000});
  const keys = ref(initial);
  const handle = createAnimatedLayout(() => container);
  const wrapper = mount(defineComponent({
    setup() {
      return () => h(List as Component, {animatedLayout: handle}, {
        default: () => keys.value.map(key =>
          h(ListItem as Component, {key, itemKey: key, label: key})),
      });
    },
  }), {attachTo: container});
  await nextTick();
  const list = wrapper.find('ul').element as HTMLElement;
  staticBoxes.set(list, {top: 0, height: 4000});
  defaultRowHeight = rowHeight;
  for (const li of Array.from(list.querySelectorAll('li'))) rowHeights.set(li, rowHeight);
  return {
    container,
    list,
    keys,
    rows: () => Array.from(list.querySelectorAll('li')) as HTMLElement[],
    wrapper,
  };
}

/** 批次 flush 在一个 microtask 里；两个微任务节拍足够落定。 */
async function flushMotion(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('useListLayoutMotion — 布局更新（官方 listLayoutUpdates）', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    installLayoutModel();
  });
  afterEach(() => {
    uninstallLayoutModel();
    document.body.innerHTML = '';
    defaultRowHeight = 40;
  });

  it('移除有键行：行被放回它在列表中的位置，标记 leaving/aria-hidden/inert 并让出空间', async () => {
    const {list, keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
    try {
      const rowB = rows()[1]!;
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      const after = rows();
      // 僵尸被放回第 2 位（官方 placeBefore：跟在仍旧留下的行之后）。
      expect(after.length).toBe(3);
      expect(after[1]).toBe(rowB);
      expect(rowB.hasAttribute('data-astryx-leaving')).toBe(true);
      expect(rowB.getAttribute('aria-hidden')).toBe('true');
      expect(rowB.hasAttribute('inert')).toBe(true);
      // 让出空间：负的 block-end margin 等于行高。
      expect(rowB.style.getPropertyValue('margin-block-end')).toBe('-40px');
      expect(rowB.style.getPropertyValue('pointer-events')).toBe('none');
      // 留下的行不带任何标记。
      expect(after[0]!.hasAttribute('data-astryx-leaving')).toBe(false);
      expect(after[2]!.hasAttribute('data-astryx-leaving')).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('退出播完后僵尸从文档移除', async () => {
    vi.useFakeTimers();
    try {
      const {list, keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
      try {
        const rowB = rows()[1]!;
        keys.value = ['a', 'c'];
        await nextTick();
        await flushMotion();
        expect(rowB.parentElement).toBe(list);
        vi.advanceTimersByTime(500);
        await flushMotion();
        expect(rowB.parentElement).toBeNull();
        expect(rows().length).toBe(2);
      } finally {
        wrapper.unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('移除行之后的行按 FLIP 从旧位置滑动（共享批次），之前的行不动', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
    try {
      rows();
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      const after = rows();
      const rowA = after[0]!;
      const rowC = after[2]!;
      // C 在布局里上移 40，glide 从 +40 滑到 0（画在旧位置）。
      expect(rowC.style.translate).toBe('0px 40px');
      // A 的位置没变：不播。
      expect(rowA.style.translate ?? '').not.toContain('40px');
    } finally {
      wrapper.unmount();
    }
  });

  it('视野外移除的行不保留退场（只有被报告的行能退出）', async () => {
    // 视口高 768：行高 800 时只有第一行在视野内，b/c 在视野外。
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c'], {rowHeight: 800});
    try {
      const rowB = rows()[1]!;
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      expect(rowB.parentElement).toBeNull();
      expect(rows().length).toBe(2);
      expect(rows().every(row => !row.hasAttribute('data-astryx-leaving'))).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it('同序提交（行内容更新）不移除任何行、不制造僵尸', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
    try {
      const before = rows();
      // 触发一次不改变行顺序/集合的重渲染（keys 引用变化但内容相同）。
      keys.value = ['a', 'b', 'c'];
      await nextTick();
      await flushMotion();
      const after = rows();
      expect(after).toEqual(before);
      expect(after.every(row => !row.hasAttribute('data-astryx-leaving'))).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it('keepPresentation：卸载时记录动画呈现的内联样式并在放回时写回', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
    try {
      const rowB = rows()[1]!;
      // 模拟行上一个运行中的 WAAPI 动画（如 swipe 的 settle）：commitStyles 把
      // 呈现值写进内联样式。
      const fakeAnimation = {
        commitStyles() {
          rowB.style.transform = 'translateX(-80px)';
        },
        cancel() {},
      };
      const originalGetAnimations = rowB.getAnimations;
      (rowB as {getAnimations?: unknown}).getAnimations = () => [fakeAnimation];
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      expect(rowB.parentElement != null).toBe(true);
      // 写回：僵尸呈现动画离开时的画面。
      expect(rowB.style.transform).toBe('translateX(-80px)');
      expect(rowB.hasAttribute('data-astryx-leaving')).toBe(true);
      void originalGetAnimations;
    } finally {
      wrapper.unmount();
    }
  });

  it('keepPresentation 记录后恢复部件的原始 style（属主清理不丢画面）', async () => {
    const row = document.createElement('li');
    const child = document.createElement('span');
    row.appendChild(child);
    document.body.appendChild(row);
    row.style.cssText = 'color: red;';
    // commitStyles 呈现值写进内联（row 与部件），记录后原件必须恢复。
    const fake = {
      commitStyles() {
        row.style.cssText = 'color: red; transform: translateX(-80px);';
        child.style.cssText = 'opacity: 0.5;';
      },
      cancel() {},
    };
    (row as {getAnimations?: unknown}).getAnimations = () => [fake];
    keepPresentation(row);
    // 恢复原件：row 回到它自己的 style，child 没有 style。
    expect(row.style.cssText).toBe('color: red;');
    expect(child.getAttribute('style')).toBeNull();
    // 记录里留着呈现画面（含子部件）。
    const kept = __testListLayoutMotion.keptStyles.get(row);
    expect(kept != null).toBe(true);
    const record = new Map(kept!.map(([part, css]) => [part, css]));
    expect(record.get(row)).toContain('translateX(-80px)');
    expect(record.get(child)).toContain('opacity: 0.5');
    row.remove();
  });

  it('keepPresentation 对没有 getAnimations 的环境是 no-op', () => {
    const row = document.createElement('li');
    document.body.appendChild(row);
    expect(() => keepPresentation(row)).not.toThrow();
    expect(__testListLayoutMotion.keptStyles.get(row)).toBeUndefined();
    row.remove();
  });

  it('keepPresentation 容忍 commitStyles 抛错（伪元素/未渲染目标）', () => {
    const row = document.createElement('li');
    document.body.appendChild(row);
    row.style.cssText = 'color: blue;';
    const fake = {
      commitStyles() {
        throw new Error('pseudo element');
      },
      cancel() {},
    };
    (row as {getAnimations?: unknown}).getAnimations = () => [fake];
    expect(() => keepPresentation(row)).not.toThrow();
    expect(row.style.cssText).toBe('color: blue;');
    row.remove();
  });

  it('未被列表报告的行卸载时什么都不记录', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c'], {rowHeight: 800});
    try {
      const rowB = rows()[1]!;
      let captured = false;
      const fake = {
        commitStyles() {
          captured = true;
        },
        cancel() {},
      };
      (rowB as {getAnimations?: unknown}).getAnimations = () => [fake];
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      // 视野外的行不被报告：直接随提交而去，不捕获也不保留。
      expect(captured).toBe(false);
      expect(rowB.parentElement).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it('连续更新：第二笔提交承接第一笔的在飞 glide，视觉位置不跳变', async () => {
    vi.useFakeTimers();
    try {
      const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c', 'd']);
      try {
        // 第一笔：移除 a —— b/c/d 向上滑 40。
        keys.value = ['b', 'c', 'd'];
        await nextTick();
        await flushMotion();
        const rowD = rows().find(row => row.textContent?.includes('d'))!;
        expect(rowD.style.translate).toBe('0px 40px');
        // 走到 glide 中段。
        vi.advanceTimersByTime(120);
        await flushMotion();
        const midTranslate = Number.parseFloat(rowD.style.translate.split(/\s+/)[1] ?? '0');
        expect(midTranslate).toBeGreaterThan(0);
        expect(midTranslate).toBeLessThan(40);
        // 视觉位置 = 布局位置 + 位移；测量前的呈现。
        const visualBefore = modelRowTop(rowD) + midTranslate;
        // 第二笔：glide 还在飞，再移除 b —— d 再上移 40。
        keys.value = ['c', 'd'];
        await nextTick();
        await flushMotion();
        const newTranslate = Number.parseFloat(rowD.style.translate.split(/\s+/)[1] ?? '0');
        const visualAfter = modelRowTop(rowD) + newTranslate;
        // 承接在飞 glide：新 glide 从绘制处继续，视觉位置不跳变（容差 2px —
        // 帧对齐的量化）。未扣除在飞位移的实现会在这里跳回接近整行的高度。
        expect(Math.abs(visualAfter - visualBefore)).toBeLessThan(2);
        // 且新的位移必须大于中段残余（新的 40 位移被加进去）。
        expect(newTranslate).toBeGreaterThan(midTranslate);
      } finally {
        wrapper.unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('settleTranslation：行自己的位移挪到子元素上，呈现不变（官方语义）', () => {
    // jsdom 没有 DOMMatrix：装一个仅 2D 位移的最小 shim。
    class Matrix2D {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      is2D = true;
      constructor(init?: string) {
        if (init != null && init !== '' && init !== 'none') {
          const match = /matrix\(([^)]+)\)/.exec(init);
          if (match) {
            const [a, b, c, d, e, f] = match[1]!.split(',').map(part => Number.parseFloat(part));
            this.a = a!; this.b = b!; this.c = c!; this.d = d!; this.e = e!; this.f = f!;
          }
        }
      }
      translate(x: number, y: number) {
        const copy = new Matrix2D();
        copy.a = this.a; copy.b = this.b; copy.c = this.c;
        copy.d = this.d; copy.e = this.e; copy.f = this.f;
        copy.e = this.e + x; copy.f = this.f + y;
        return copy;
      }
      multiply(other: Matrix2D) {
        const out = new Matrix2D();
        out.a = this.a * other.a + this.c * other.b;
        out.b = this.b * other.a + this.d * other.b;
        out.c = this.a * other.c + this.c * other.d;
        out.d = this.b * other.c + this.d * other.d;
        out.e = this.a * other.e + this.c * other.f + this.e;
        out.f = this.b * other.e + this.d * other.f + this.f;
        return out;
      }
      toString() {
        return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`;
      }
    }
    const view = window as unknown as {DOMMatrix?: unknown};
    const originalMatrix = view.DOMMatrix;
    view.DOMMatrix = Matrix2D;
    try {
      const row = document.createElement('li');
      const child = document.createElement('div');
      row.appendChild(child);
      document.body.appendChild(row);
      // 直接构造 Translation 对象测 settleTranslation 的组合语义。
      const translation = {
        view: window as Window & typeof globalThis,
        row,
        x: -80,
        y: 0,
        children: [child],
        transforms: ['none'],
      };
      __testListLayoutMotion.settleTranslation(translation);
      expect(row.style.getPropertyValue('transform')).toBe('none');
      // 子元素收到位移（matrix 形式，e = -80）。
      expect(child.style.getPropertyValue('transform')).toContain('matrix(');
      expect(child.style.getPropertyValue('transform')).toContain('-80');
      row.remove();
    } finally {
      view.DOMMatrix = originalMatrix;
    }
  });

  it('readTranslation：行无 transform 或为非纯位移时返回 null', () => {
    const row = document.createElement('li');
    document.body.appendChild(row);
    expect(__testListLayoutMotion.readTranslation(row)).toBeNull();
    row.remove();
  });

  it('插入行：视野内的新行以透明度进入并在播完后还原', async () => {
    vi.useFakeTimers();
    try {
      const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b']);
      try {
        keys.value = ['a', 'b', 'c'];
        await nextTick();
        await flushMotion();
        const rowC = rows()[2]!;
        // 进入：从 0 渐显（官方 playLayoutChange —— 无 WAAPI 时走 animator 回退）。
        expect(Number.parseFloat(rowC.style.opacity)).toBeLessThan(0.5);
        vi.advanceTimersByTime(80);
        await flushMotion();
        const mid = Number.parseFloat(rowC.style.opacity);
        expect(mid).toBeGreaterThan(0.2);
        expect(mid).toBeLessThan(1);
        vi.advanceTimersByTime(600);
        await flushMotion();
        // 播完：内联 opacity 清掉，行留在文档。
        expect(rowC.style.opacity).toBe('');
        expect(rowC.parentElement != null).toBe(true);
      } finally {
        wrapper.unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('同一次提交移除多行：僵尸按原顺序各归其位，下方行一次滑过全部高度', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c', 'd']);
    try {
      const before = rows();
      keys.value = ['a', 'd'];
      await nextTick();
      await flushMotion();
      const after = rows();
      // b、c 两个僵尸保持原顺序插在 a 之后、d 之前。
      expect(after.length).toBe(4);
      expect(after[0]).toBe(before[0]);
      expect(after[1]).toBe(before[1]);
      expect(after[2]).toBe(before[2]);
      expect(after[3]).toBe(before[3]);
      expect(after[1]!.hasAttribute('data-astryx-leaving')).toBe(true);
      expect(after[2]!.hasAttribute('data-astryx-leaving')).toBe(true);
      expect(after[1]!.style.getPropertyValue('margin-block-end')).toBe('-40px');
      expect(after[2]!.style.getPropertyValue('margin-block-end')).toBe('-40px');
      // d 上移两行高度，glide 一次滑过 +80。
      expect(after[3]!.style.translate).toBe('0px 80px');
    } finally {
      wrapper.unmount();
    }
  });

  it('同序提交不污染后续测量：下一笔移除仍然滑行（批次被消费）', async () => {
    const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
    try {
      // 一笔同序提交：测量照常进行，但没有什么可播——批次必须仍被消费，
      // 否则 measureBefore 的 changed 去重让下一笔提交读到陈旧位置。
      keys.value = ['a', 'b', 'c'];
      await nextTick();
      await flushMotion();
      keys.value = ['a', 'c'];
      await nextTick();
      await flushMotion();
      const after = rows();
      expect(after.length).toBe(3);
      expect(after[1]!.hasAttribute('data-astryx-leaving')).toBe(true);
      expect(after[1]!.style.getPropertyValue('margin-block-end')).toBe('-40px');
      expect(after[2]!.style.translate).toBe('0px 40px');
    } finally {
      wrapper.unmount();
    }
  });

  it('swipe 中的行被移除：位移挪到子元素上，行在自己的盒子里退出', async () => {
    // jsdom 没有 DOMMatrix：装一个仅 2D 位移的最小 shim（与单测同款）。
    class Matrix2D {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      is2D = true;
      constructor(init?: string) {
        if (init != null && init !== '' && init !== 'none') {
          const match = /matrix\(([^)]+)\)/.exec(init);
          if (match) {
            const [a, b, c, d, e, f] = match[1]!.split(',').map(part => Number.parseFloat(part));
            this.a = a!; this.b = b!; this.c = c!; this.d = d!; this.e = e!; this.f = f!;
          }
        }
      }
      translate(x: number, y: number) {
        const copy = new Matrix2D();
        copy.a = this.a; copy.b = this.b; copy.c = this.c;
        copy.d = this.d; copy.e = this.e; copy.f = this.f;
        copy.e = this.e + x; copy.f = this.f + y;
        return copy;
      }
      multiply(other: Matrix2D) {
        const out = new Matrix2D();
        out.a = this.a * other.a + this.c * other.b;
        out.b = this.b * other.a + this.d * other.b;
        out.c = this.a * other.c + this.c * other.d;
        out.d = this.b * other.c + this.d * other.d;
        out.e = this.a * other.e + this.c * other.f + this.e;
        out.f = this.b * other.e + this.d * other.f + this.f;
        return out;
      }
      toString() {
        return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`;
      }
    }
    const view = window as unknown as {DOMMatrix?: unknown};
    const originalMatrix = view.DOMMatrix;
    view.DOMMatrix = Matrix2D;
    try {
      const {keys, rows, wrapper} = await mountAnimatedList(['a', 'b', 'c']);
      try {
        const rowB = rows()[1]!;
        // swipe 行进中：行根带着 -80px 的横向位移（jsdom 原样序列化 matrix()）。
        rowB.style.transform = 'matrix(1, 0, 0, 1, -80, 0)';
        keys.value = ['a', 'c'];
        await nextTick();
        await flushMotion();
        // settleTranslation：行自己的 transform 置 none，位移组合进子元素。
        expect(rowB.style.getPropertyValue('transform')).toBe('none');
        const child = rowB.firstElementChild as HTMLElement | null;
        expect(child != null).toBe(true);
        expect(child!.style.getPropertyValue('transform')).toContain('matrix(');
        expect(child!.style.getPropertyValue('transform')).toContain('-80');
        // 行仍在文档中退出（在它自己的盒子上、视野内）。
        expect(rowB.parentElement != null).toBe(true);
        expect(rowB.hasAttribute('data-astryx-leaving')).toBe(true);
      } finally {
        wrapper.unmount();
      }
    } finally {
      view.DOMMatrix = originalMatrix;
    }
  });
});
