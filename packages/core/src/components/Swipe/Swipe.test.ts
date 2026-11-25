// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Swipe.test.ts
 * @output createSwipe / host 通道 / 服务门 / 释放规则 / SwipeActionsLayer 结构 /
 *   Item 接线（根样式 + 层 + 桥）的用例
 * @position 契约 §7：SSR 不抛错、稳定类、每个枚举分支、官方文档关键行为。
 *   手势（真实触摸/动画）在 jsdom 无多点触控与 layout，见 docs/parity/Swipe.md。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Swipe`
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';

import {Item} from '../Item';
import {
  createSwipe,
  resolveRelease,
  confirmPoint,
  confirmedOffset,
  isSwipeOpen,
  physicalSign,
  SWIPE,
  swipeHostOf,
  swipeHostRootClass,
  swipeWithItemKey,
  SwipeActionsLayer,
  type SwipeEntry,
} from './index';
import {
  swipeFixtures,
  type SwipeFixture,
  type SwipeFixtureEntry,
} from './Swipe.fixtures';

const noop = (): void => {};

/** 可序列化夹具 → 带 onActivate 的运行期条目。 */
function entriesOf(
  list: ReadonlyArray<SwipeFixtureEntry>,
  activate: (id: string) => void = noop,
): SwipeEntry[] {
  return list.map(entry => ({
    ...entry,
    onActivate: event => activate(event.id),
  }));
}

function renderLayer(fixture: SwipeFixture): Promise<string> {
  const Layer = defineComponent({
    render: () =>
      h(SwipeActionsLayer as Component, {
        behavior: fixture.behavior,
        leading: entriesOf(fixture.leading),
        trailing: entriesOf(fixture.trailing),
      }),
  });
  return renderToString(createSSRApp(Layer));
}

afterEach(() => {
  vi.restoreAllMocks();
});

// ===========================================================================
// createSwipe / host 通道
// ===========================================================================
describe('createSwipe — Swipe 值与运行时', () => {
  it('返回值是不透明对象，携带 host（leading/trailing/behavior）', () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    const host = swipeHostOf(swipe);
    expect(host).not.toBeNull();
    expect(host?.behavior).toBe('reveal');
    expect(host?.trailing).toHaveLength(1);
    expect(host?.leading).toHaveLength(0);
    // 不透明：没有公开字段泄漏到枚举之外的名字上。
    expect(swipeHostOf({} as never)).toBeNull();
    expect(Object.keys(swipe)).toEqual([]);
  });

  it('swipeBehavior 透传，默认 reveal', () => {
    const commit = createSwipe({
      swipeBehavior: 'commit',
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    expect(swipeHostOf(commit)?.behavior).toBe('commit');
  });

  it('serve 门：无 role / listitem 服务；option、禁用、委托、链接根不服务', () => {
    const swipe = createSwipe({
      trailing: [{id: 'x', label: 'X', onActivate: noop}],
    });
    const host = swipeHostOf(swipe)!;
    const base = {
      isDelegate: false,
      isDisabled: false,
      isLinkRoot: false,
      role: undefined,
    };
    expect(host.serves(base)).toBe(true);
    expect(host.serves({...base, role: 'listitem'})).toBe(true);
    expect(host.serves({...base, role: 'option'})).toBe(false);
    expect(host.serves({...base, role: 'menuitem'})).toBe(false);
    expect(host.serves({...base, isDisabled: true})).toBe(false);
    expect(host.serves({...base, isDelegate: true})).toBe(false);
    expect(host.serves({...base, isLinkRoot: true})).toBe(false);
  });

  it('attach：被服务时返回根样式与层 props；没有条目时不服务', () => {
    const swipe = createSwipe({
      leading: [{id: 'unread', label: 'Unread', onActivate: noop}],
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    const attachment = swipeHostOf(swipe)!.attach({
      isDelegate: false,
      isDisabled: false,
      isLinkRoot: false,
      itemKey: 'row-1',
      role: 'listitem',
    });
    expect(attachment).not.toBeNull();
    expect(attachment?.rootClass).toBe(swipeHostRootClass);
    expect(attachment?.layer.component).toBe(SwipeActionsLayer);
    expect(attachment?.layer.props.itemKey).toBe('row-1');
    expect(attachment?.layer.props.leading).toHaveLength(1);
    expect(attachment?.layer.props.trailing).toHaveLength(1);

    const empty = createSwipe({});
    expect(
      swipeHostOf(empty)!.attach({
        isDelegate: false,
        isDisabled: false,
        isLinkRoot: false,
        role: undefined,
      }),
    ).toBeNull();
  });

  it('attach 把 onBridge 交给层（层挂载后写入桥）', () => {
    const swipe = createSwipe({
      trailing: [{id: 'x', label: 'X', onActivate: noop}],
    });
    const onBridge = vi.fn();
    const attachment = swipeHostOf(swipe)!.attach(
      {
        isDelegate: false,
        isDisabled: false,
        isLinkRoot: false,
        role: undefined,
      },
      onBridge,
    );
    expect(attachment?.layer.props.onBridge).toBe(onBridge);
  });

  it('commit + 一侧多条目触发开发期警告（官方 createSwipe 提示）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createSwipe({
      swipeBehavior: 'commit',
      trailing: [
        {id: 'a', label: 'A', onActivate: noop},
        {id: 'b', label: 'B', onActivate: noop},
      ],
    });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('commit');
  });

  it('swipeWithItemKey：把 itemKey 附加到 attach 的事实上', () => {
    const swipe = createSwipe({
      trailing: [{id: 'x', label: 'X', onActivate: noop}],
    });
    const keyed = swipeWithItemKey(swipe, 'row-9');
    const attachment = swipeHostOf(keyed)!.attach({
      isDelegate: false,
      isDisabled: false,
      isLinkRoot: false,
      role: undefined,
    });
    expect(attachment?.layer.props.itemKey).toBe('row-9');
    // itemKey 为 null 时原样返回。
    expect(swipeWithItemKey(swipe, undefined)).toBe(swipe);
    // 手搓值没有 host，原样返回。
    const handmade = {} as never;
    expect(swipeWithItemKey(handmade, 'x')).toBe(handmade);
  });

  it('host 的条目 onActivate 收 id 与 itemKey', () => {
    const onActivate = vi.fn();
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate}],
    });
    const host = swipeHostOf(swipe)!;
    host.trailing[0]!.onActivate({id: 'delete', itemKey: 'k'});
    expect(onActivate).toHaveBeenCalledWith({id: 'delete', itemKey: 'k'});
  });
});

// ===========================================================================
// 释放规则（官方 swipeRelease.test.ts 的同款纯函数）
// ===========================================================================
describe('释放规则', () => {
  const base = {
    openWidth: 160,
    travel: 80,
    velocity: 0,
    wasConfirmed: false,
    behavior: 'reveal' as const,
  };

  it('确认的释放触发（perform），与速度无关', () => {
    expect(
      resolveRelease({...base, isConfirmed: true, velocity: -999}),
    ).toBe('perform');
  });

  it('commit 的非确认释放一律关闭', () => {
    expect(
      resolveRelease({
        ...base,
        behavior: 'commit',
        isConfirmed: false,
        travel: 400,
        velocity: 400,
      }),
    ).toBe('closed');
  });

  it('曾确认又退出 → 关闭', () => {
    expect(
      resolveRelease({...base, isConfirmed: false, wasConfirmed: true}),
    ).toBe('closed');
  });

  it('达到释放速度沿运动方向：开 / 关', () => {
    expect(
      resolveRelease({
        ...base,
        isConfirmed: false,
        velocity: SWIPE.releaseVelocity,
      }),
    ).toBe('open');
    expect(
      resolveRelease({
        ...base,
        isConfirmed: false,
        velocity: -SWIPE.releaseVelocity,
      }),
    ).toBe('closed');
  });

  it('慢速释放按打开宽度的一半判定', () => {
    expect(
      resolveRelease({
        ...base,
        isConfirmed: false,
        travel: SWIPE.openFraction * 160,
        velocity: 0,
      }),
    ).toBe('open');
    expect(
      resolveRelease({
        ...base,
        isConfirmed: false,
        travel: SWIPE.openFraction * 160 - 1,
        velocity: 0,
      }),
    ).toBe('closed');
  });

  it('confirmPoint 从打开宽度到确认位移之间取 confirmFraction', () => {
    // row 400：确认位移 371；open 160 → 160 + (371-160)*0.69
    expect(confirmPoint(160, 400)).toBeCloseTo(
      160 + (400 - SWIPE.confirmInset - 160) * SWIPE.confirmFraction,
    );
    // 打开宽度已超过确认点时，确认点不短于打开宽度。
    expect(confirmPoint(390, 400)).toBe(390);
    expect(confirmedOffset(400)).toBe(400 - SWIPE.confirmInset);
  });

  it('physicalSign / isSwipeOpen', () => {
    expect(physicalSign('leading', 1)).toBe(1);
    expect(physicalSign('trailing', 1)).toBe(-1);
    expect(physicalSign('leading', -1)).toBe(-1);
    expect(physicalSign('trailing', -1)).toBe(1);
    const idle = {
      cover: null,
      isArmed: false,
      phase: 'idle' as const,
      side: 'leading' as const,
    };
    expect(isSwipeOpen(idle)).toBe(false);
    expect(isSwipeOpen({...idle, phase: 'resting'})).toBe(true);
    expect(
      isSwipeOpen({...idle, phase: 'settling', landing: 'resting'}),
    ).toBe(true);
    expect(isSwipeOpen({...idle, phase: 'settling', landing: 'idle'})).toBe(
      false,
    );
  });
});

// ===========================================================================
// SwipeActionsLayer 结构（SSR）
// ===========================================================================
describe('SwipeActionsLayer — SSR 结构', () => {
  it('reveal：两侧面板、轨道稳定类、真按钮与最外层修饰类', async () => {
    const html = await renderLayer(swipeFixtures[1]!);
    expect(html).toContain('data-swipe-panel="leading"');
    expect(html).toContain('data-swipe-panel="trailing"');
    expect(html).toContain('astryx-item-swipe-panel');
    expect(html).toContain('data-side="leading"');
    expect(html).toContain('data-side="trailing"');
    expect(html).toContain('astryx-item-swipe-action');
    expect(html).toContain('data-variant="neutral"');
    expect(html).toContain('data-variant="accent"');
    expect(html).toContain('type="button"');
    expect(html).toContain('Unread');
    expect(html).toContain('astryx-item-swipe-action--outer');
    expect(html).toContain('astryx-item-swipe-action--outer-leading');
    expect(html).toContain('astryx-item-swipe-action--outer-trailing');
    // 关闭状态：面板 inert，且不 aria-hidden（reveal 的条目是真按钮）。
    expect(html).toContain('inert');
    expect(html).not.toContain('aria-hidden');
  });

  it('commit：条目是表现性 span，面板 aria-hidden', async () => {
    const html = await renderLayer(swipeFixtures[2]!);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('astryx-item-swipe-action');
    expect(html).not.toContain('type="button"');
  });

  it('禁用条目：aria-disabled="true" 与禁用修饰类', async () => {
    const html = await renderLayer(swipeFixtures[3]!);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('astryx-item-swipe-action--disabled');
  });

  it('空侧不渲染面板', async () => {
    const html = await renderLayer(swipeFixtures[0]!);
    expect(html).toContain('data-swipe-panel="trailing"');
    expect(html).not.toContain('data-swipe-panel="leading"');
  });

  it('条目标签与图标按顺序渲染（图标在标签上方）', async () => {
    const html = renderToString(
      createSSRApp({
        render: () =>
          h(SwipeActionsLayer as Component, {
            behavior: 'reveal',
            leading: [],
            trailing: [
              {
                icon: '📥',
                id: 'archive',
                label: 'Archive',
                onActivate: noop,
              },
            ],
          }),
      }),
    );
    const text = await html;
    expect(text).toContain('📥');
    expect(text).toContain('<span>Archive</span>');
  });
});

// ===========================================================================
// Item 接线（SSR）
// ===========================================================================
describe('Item — swipe 接线', () => {
  function renderItem(props: Record<string, unknown>): Promise<string> {
    return renderToString(createSSRApp({render: () => h(Item as Component, props)}));
  }

  it('swipe：行根带 swipe 根样式，并渲染面板层（不增加行元素）', async () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    const html = await renderItem({label: 'Row', swipe});
    expect(html).toContain('astryx-item');
    // 官方 swipeHostStyles.root 编译成类；Vue 同样用类（swipe.css）。
    expect(html).toContain('astryx-item--swipe-host');
    expect(html).toContain('data-swipe-panel="trailing"');
    expect(html).toContain('Delete');
    // 面板是根的直接子节点（不是包裹元素）。
    expect(html).not.toContain('astryx-swipe-host');
  });

  it('swipe 不被服务（禁用行）时不渲染层、不加根样式', async () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    const html = await renderItem({label: 'Row', isDisabled: true, swipe});
    expect(html).not.toContain('data-swipe-panel');
    expect(html).not.toContain('astryx-item--swipe-host');
  });

  it('role="option" 的行不被 swipe 服务', async () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    const html = await renderItem({label: 'Row', role: 'option', swipe});
    expect(html).not.toContain('data-swipe-panel');
  });

  it('客户端挂载：创建 pan 手势、层桥接，卸载时清理（不抛错）', async () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: () => {}}],
    });
    const wrapper = mount(Item as Component, {
      attachTo: document.body,
      props: {label: 'Row', swipe},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-item--swipe-host')).toBe(true);
    expect(wrapper.find('[data-swipe-panel="trailing"]').exists()).toBe(true);
    wrapper.unmount();
    expect(root.style.getPropertyValue('--_item-swipe-travel')).toBe('');
  });

  it('deprecated swipeActions：SSR 不渲染懒加载层，但根带 swipe 根样式', async () => {
    const html = await renderItem({
      label: 'Row',
      swipeActions: {trailing: [{label: 'Delete', onActivate: noop}]},
    });
    expect(html).toContain('astryx-item');
    expect(html).toContain('astryx-item--swipe-host');
    expect(html).not.toContain('data-swipe-panel');
  });
});
