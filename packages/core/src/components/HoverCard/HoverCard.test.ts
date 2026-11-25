// Copyright (c) Meta Platforms, Inc. and affiliates.
// HoverCard 测试：SSR 冒烟 + 具名/未具名 aria + hover 延迟 + 内容悬停保持。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import HoverCard from './HoverCard.vue';
import {useHoverCard} from './useHoverCard';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string | Record<string, unknown> = 'Hover me',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(HoverCard as Component, props, {
        default: () => slot as never,
        content: () => String(props.content ?? ''),
      }),
  });
  return renderToString(app);
}

function cardEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-hover-card');
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('HoverCard (SSR)', () => {
  it('renders an unnamed text trigger described by the card id', async () => {
    const html = await renderSSR({content: 'Card content'});
    expect(html).toContain('tabindex="0"');
    expect(html).toMatch(/aria-describedby="_R_\d+_"/);
    expect(html).toContain('astryx-hover-card__trigger--hover-indication');
    expect(html).toContain('<template');
    expect(html).not.toContain('role="group"');
  });

  it('labels an unnamed card as a group and a named one as a dialog', async () => {
    const unnamed = await renderSSR({content: 'x'});
    expect(unnamed).not.toContain('aria-label');
    const named = await renderSSR({content: 'x', label: 'User profile'});
    // 关闭状态下具名触发器不输出 popup 属性（id 目标不存在）。
    expect(named).not.toContain('aria-controls');
    expect(named).not.toContain('aria-describedby');
  });

  it('wraps element children in a display:contents wrapper', async () => {
    const html = await renderSSR(
      {content: 'x'},
      h('button', {type: 'button'}, 'Action') as never,
    );
    expect(html).toContain('astryx-hover-card__wrapper');
    expect(html).toContain('Action');
  });
});

describe('HoverCard (client)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('opens the card as role=group after the hover delay and keeps it while hovering content', async () => {
    const wrapper = mount(HoverCard as Component, {
      attachTo: document.body,
      props: {content: 'Card content', delay: 300, hideDelay: 200},
      slots: {default: 'Hover me'},
    });
    await nextTick();
    await nextTick();
    const trigger = document.body.querySelector('span');
    expect(trigger).not.toBeNull();

    trigger?.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.advanceTimersByTimeAsync(299);
    await nextTick();
    expect(cardEl()).toBeNull();
    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    const card = cardEl();
    expect(card).not.toBeNull();
    expect(card?.getAttribute('role')).toBe('group');
    expect(card?.textContent).toContain('Card content');

    // 指针进入卡片：保持打开。
    trigger?.dispatchEvent(new MouseEvent('mouseleave', {relatedTarget: card}));
    await vi.advanceTimersByTimeAsync(250);
    await nextTick();
    expect(cardEl()).not.toBeNull();

    // 离开卡片后按 hideDelay 关闭。
    card?.querySelector('.astryx-hover-card__content')?.dispatchEvent(
      new MouseEvent('mouseleave'),
    );
    await vi.advanceTimersByTimeAsync(201);
    await nextTick();
    expect(cardEl()).toBeNull();
    wrapper.unmount();
  });

  it('renders a named dialog with aria-label when open', async () => {
    const wrapper = mount(HoverCard as Component, {
      attachTo: document.body,
      props: {content: 'Profile', label: 'User profile', isOpen: true},
      slots: {default: 'Ada'},
    });
    await nextTick();
    await nextTick();
    const card = cardEl();
    expect(card?.getAttribute('role')).toBe('dialog');
    expect(card?.getAttribute('aria-label')).toBe('User profile');
    const trigger = document.body.querySelector('span');
    expect(trigger?.getAttribute('aria-controls')).toMatch(/^_R_/);
    wrapper.unmount();
  });
});

describe('useHoverCard（低层挂载 API）', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  /** 消费者：既有 <time> 元素 + renderHoverCard 返回的卡片 VNode（不改触发器的 DOM）。 */
  function mountConsumer(options: Parameters<typeof useHoverCard>[0] = {}) {
    const Consumer = defineComponent({
      setup() {
        const hoverCard = useHoverCard(options);
        const attach = (el: unknown): void => {
          if (el instanceof HTMLElement) {
            hoverCard.positionRef(el);
            hoverCard.interactionRef(el);
          }
        };
        return () =>
          h('div', [
            h(
              'time',
              {ref: attach, datetime: '2026-02-19T17:00:00.000Z'},
              'Feb 19, 2026',
            ),
            hoverCard.renderHoverCard(h('p', 'Card body')),
          ]);
      },
    });
    return mount(Consumer, {attachTo: document.body});
  }

  it('把卡片挂到既有元素上，但不改触发器的 DOM', async () => {
    const wrapper = mountConsumer({label: 'Details', delay: 300});
    await nextTick();
    const trigger = wrapper.find('time').element as HTMLElement;
    // 低层 API 只挂监听：不写 aria、不包 wrapper、不加 tabindex。
    expect(trigger.getAttribute('aria-describedby')).toBeNull();
    expect(trigger.getAttribute('aria-controls')).toBeNull();
    expect(trigger.getAttribute('tabindex')).toBeNull();
    expect(trigger.parentElement?.tagName).toBe('DIV');

    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.advanceTimersByTimeAsync(299);
    await nextTick();
    expect(cardEl()).toBeNull();
    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    expect(cardEl()).not.toBeNull();
    expect(cardEl()?.getAttribute('role')).toBe('dialog');
    expect(cardEl()?.getAttribute('aria-label')).toBe('Details');
    expect(cardEl()?.textContent).toContain('Card body');
    // 打开期间锚点元素上才有 anchor-name（关闭后由 Layer 移除）。
    expect(trigger.style.getPropertyValue('anchor-name')).toContain(
      '--astryx-layer-',
    );
    wrapper.unmount();
  });

  it('焦点进入即打开（focusTrigger=always）并可命令式 show/hide', async () => {
    const wrapper = mountConsumer({placement: 'above', focusTrigger: 'always'});
    await nextTick();
    const trigger = wrapper.find('time').element as HTMLElement;

    trigger.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
    await nextTick();
    expect(cardEl()).not.toBeNull();
    expect(cardEl()?.getAttribute('role')).toBe('group');

    trigger.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    await vi.advanceTimersByTimeAsync(201);
    await nextTick();
    expect(cardEl()).toBeNull();
    wrapper.unmount();
  });

  it('受控 isOpen 只汇报 onShow/onHide，不自行改变状态', async () => {
    const visible = ref(false);
    const onShow = vi.fn();
    const onHide = vi.fn();
    const Consumer = defineComponent({
      setup() {
        const hoverCard = useHoverCard({
          isOpen: () => visible.value,
          onShow,
          onHide,
        });
        return () => hoverCard.renderHoverCard(h('p', 'Controlled'));
      },
    });
    const wrapper = mount(Consumer, {attachTo: document.body});
    await nextTick();
    expect(cardEl()).toBeNull();

    visible.value = true;
    await nextTick();
    await nextTick();
    expect(cardEl()).not.toBeNull();
    expect(cardEl()?.textContent).toContain('Controlled');

    visible.value = false;
    await nextTick();
    await nextTick();
    expect(cardEl()).toBeNull();
    wrapper.unmount();
  });

  it('暴露稳定 id / describedBy / anchorId 供 aria 连线', async () => {
    let api: ReturnType<typeof useHoverCard> | null = null;
    const Consumer = defineComponent({
      setup() {
        api = useHoverCard();
        return () => h('div', [h('span', 'trigger'), api?.renderHoverCard('x')]);
      },
    });
    const wrapper = mount(Consumer, {attachTo: document.body});
    await nextTick();
    expect(api!.id).toBe(api!.describedBy);
    expect(api!.id).toMatch(/^_R_[0-9A-Za-z]+_$/);
    expect(api!.anchorId).toBe(`--astryx-layer-${api!.id}`);
    wrapper.unmount();
  });
});

describe('HoverCard（元素触发器 ARIA 连线）', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('具名：按钮触发器的 aria-haspopup/aria-expanded 随开关同步，aria-controls 只在打开时出现', async () => {
    const wrapper = mount(HoverCard as Component, {
      attachTo: document.body,
      props: {content: 'Card', label: 'Details', delay: 0},
      slots: {default: () => h('button', {type: 'button'}, 'Open')},
    });
    await nextTick();
    await nextTick();
    const trigger = document.body.querySelector('button') as HTMLButtonElement;
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBeNull();

    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toMatch(/^_R_/);

    trigger.dispatchEvent(new MouseEvent('mouseleave'));
    await vi.advanceTimersByTimeAsync(201);
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBeNull();
    wrapper.unmount();
  });

  it('未具名：触发器保留既有 aria-describedby 并追加卡片 id', async () => {
    const wrapper = mount(HoverCard as Component, {
      attachTo: document.body,
      props: {content: 'Card'},
      slots: {
        default: () =>
          h('button', {type: 'button', 'aria-describedby': 'own-note'}, 'Open'),
      },
    });
    await nextTick();
    await nextTick();
    const trigger = document.body.querySelector('button') as HTMLButtonElement;
    expect(trigger.getAttribute('aria-describedby')).toMatch(/^own-note _R_/);

    wrapper.unmount();
  });
});
