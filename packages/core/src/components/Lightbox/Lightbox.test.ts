// Copyright (c) Meta Platforms, Inc. and affiliates.
// Lightbox 测试：SSR 冒烟 + 变体 + 原生 dialog / a11y / 关闭栈 / 焦点返回 /
// 画廊导航 / zoom / caption 开关 / 视频暂停 / useLightbox。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount, type VueWrapper} from '@vue/test-utils';
import Lightbox from './Lightbox.vue';
import {useLightbox} from './useLightbox';
import type {LightboxMedia, UseLightboxReturn} from './Lightbox.types';

const PHOTOS: LightboxMedia[] = [
  {src: '/photo-1.png', alt: 'First photo'},
  {src: '/photo-2.png', alt: 'Second photo'},
  {src: '/photo-3.png', alt: 'Third photo'},
];

/** Vue SSR 对空字符串属性输出无值形态（`controls`），断言前统一去掉注释。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () => h(Lightbox as Component, props),
  });
  return stripComments(await renderToString(app));
}

const mounted: VueWrapper[] = [];

function mountLightbox(props: Record<string, unknown>): VueWrapper {
  const wrapper = mount(Lightbox as Component, {attachTo: document.body, props});
  mounted.push(wrapper);
  return wrapper;
}

function dialogEl(): HTMLDialogElement | null {
  return document.body.querySelector<HTMLDialogElement>('dialog.astryx-lightbox');
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    try {
      wrapper.unmount();
    } catch {
      // 已卸载 / 断言中断：忽略。
    }
  }
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

// =============================================================================
// SSR：DOM 结构与 aria 契约
// =============================================================================
describe('Lightbox (SSR)', () => {
  it('renders the native dialog, stable class and media theme surface', async () => {
    const html = await renderSSR({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    expect(html).toContain('<dialog');
    expect(html).toContain('class="astryx-lightbox');
    expect(html).toContain('data-astryx-layer-root');
    expect(html).toContain('aria-label="A photo"');
    // 官方 <MediaTheme mode="dark"> 包裹层
    expect(html).toContain('data-astryx-media="dark"');
    expect(html).toContain('data-lightbox-media');
    expect(html).toContain('data-lightbox-page="0"');
    expect(html).toContain('data-current');
    expect(html).toContain('data-lightbox-page-media');
    // 官方不手写 role/aria-modal：原生 <dialog> 的隐式 role 才是契约。
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('aria-modal');
    // 服务端不调用 showModal：不输出 open 属性。
    expect(html).not.toMatch(/<dialog[^>]*\sopen(?=[\s>=])/);
  });

  it('falls back to the generic accessible name when alt is empty', async () => {
    const html = await renderSSR({
      isOpen: true,
      media: {src: '/a.png', alt: ''},
    });
    expect(html).toContain('aria-label="Media viewer"');
  });

  it('renders nothing when there is no media item', async () => {
    const html = await renderSSR({isOpen: true, media: []});
    expect(html).not.toContain('astryx-lightbox');
    expect(html).not.toMatch(/<dialog[\s>]/);
  });

  it('renders gallery pages with inert/aria-hidden neighbours and a counter', async () => {
    const html = await renderSSR({isOpen: true, media: PHOTOS, index: 1});
    expect(html).toContain('data-lightbox-page="0"');
    expect(html).toContain('data-lightbox-page="1"');
    expect(html).toContain('data-lightbox-page="2"');
    // 非当前页 inert + aria-hidden（只有一张当前页）
    expect((html.match(/\sinert(?=[\s>=])/g) ?? []).length).toBe(2);
    expect((html.match(/data-current/g) ?? []).length).toBe(1);
    expect(html).toContain('2 / 3');
    // 导航按钮 aria（逐字符对齐官方文案）
    expect(html).toContain('aria-label="Previous"');
    expect(html).toContain('aria-label="Next"');
    expect(html).not.toContain('aria-disabled="true"');
  });

  it('disables prev/next with aria-disabled at the gallery boundaries', async () => {
    const first = await renderSSR({isOpen: true, media: PHOTOS});
    expect(first).toContain('aria-label="Previous"');
    expect(first).toContain('aria-disabled="true"');
    const prevButton = first.slice(first.indexOf('aria-label="Previous"'));
    expect(prevButton).toContain('aria-disabled="true"');

    const last = await renderSSR({isOpen: true, media: PHOTOS, index: 2});
    const nextIndex = last.indexOf('aria-label="Next"');
    expect(nextIndex).toBeGreaterThan(0);
    expect(last.slice(nextIndex)).toContain('aria-disabled="true"');
  });

  it('wires caption aria-describedby and the more/less toggle', async () => {
    const html = await renderSSR({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo', caption: 'A caption'},
    });
    // dialog 的可访问描述 = 当前 caption Text 的 id
    const describedBy = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    // caption 容器 id 由 toggle 的 aria-controls 引用
    const caption = /<div id="([^"]+)" data-lightbox-caption/.exec(html);
    expect(caption).toBeTruthy();
    expect(html).toContain(`aria-controls="${caption?.[1]}"`);
    // 未截断时 toggle 隐藏且 aria-expanded=false，文案 "more"
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/\shidden(?=[\s>=])/);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('>more<');
    // 两行 clamp 与官方同为内联 -webkit-line-clamp
    expect(html).toContain('-webkit-line-clamp:2');
  });

  it('keeps the caption id off non-current gallery pages', async () => {
    const html = await renderSSR({
      isOpen: true,
      index: 1,
      media: [
        {src: '/a.png', alt: 'A', caption: 'first'},
        {src: '/b.png', alt: 'B', caption: 'second'},
      ],
    });
    expect((html.match(/data-lightbox-caption/g) ?? []).length).toBe(2);
    // 只有当前页的两个节点带 id：caption 容器 id（toggle 的 aria-controls 目标）
    // + caption Text id（dialog 的 aria-describedby 目标）。
    expect((html.match(/\sid="/g) ?? []).length).toBe(2);
  });

  it('renders the zoom button contract on the current page media', async () => {
    const html = await renderSSR({
      isOpen: true,
      hasZoom: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-label="Zoom"');
    // 有 zoom 时控件坐在 Lightbox 自己的 backing span 上
    expect(html).toContain('astryx-lightbox__control-backing');
  });

  it('writes the page offset as an inline CSS variable (ADR-4)', async () => {
    const html = await renderSSR({isOpen: true, media: PHOTOS, index: 1});
    expect(html).toContain('--astryx-lightbox-page-offset');
    expect(html).toContain('calc(0 * (100% + 40px))');
    expect(html).toContain('calc(1 * (100% + 40px))');
    expect(html).toContain('calc(2 * (100% + 40px))');
  });

  it('renders video accessibility and playback attributes', async () => {
    const html = await renderSSR({
      isOpen: true,
      hasAutoPlay: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    expect(html).toContain('<video');
    expect(html).toContain('aria-label="A video"');
    expect(html).toMatch(/<video[^>]*\scontrols(?=[\s>])/);
    expect(html).toMatch(/<video[^>]*\sautoplay(?=[\s>])/);
    expect(html).toContain('preload="auto"');
    // 无 zoom 目标（video 禁用 zoom）
    expect(html).not.toContain('aria-label="Zoom"');
  });

  it('does not autoplay a video unless hasAutoPlay is set', async () => {
    const html = await renderSSR({
      isOpen: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    expect(html).not.toContain('autoplay');
  });
});

// =============================================================================
// 客户端：原生 dialog / 关闭栈 / 焦点返回
// =============================================================================
describe('Lightbox (client)', () => {
  it('forwards the native dialog through elementRef and clears it on unmount', async () => {
    const elementRef = vi.fn<(element: HTMLDialogElement | null) => void>();
    const wrapper = mount(Lightbox, {attachTo: document.body, props: {
      isOpen: true,
      media: PHOTOS[0]!,
      elementRef,
    }});
    try {
      await flush();
      expect(elementRef).toHaveBeenLastCalledWith(dialogEl());
      expect(dialogEl()).toBeInstanceOf(HTMLDialogElement);
    } finally {
      wrapper.unmount();
    }
    expect(elementRef).toHaveBeenLastCalledWith(null);
  });

  it('opens the dialog after mount and closes it when isOpen becomes false', async () => {
    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    const el = dialogEl();
    expect(el?.hasAttribute('open')).toBe(true);

    await wrapper.setProps({isOpen: false});
    await flush();
    expect(el?.hasAttribute('open')).toBe(false);
  });

  it('reports openChange(false) and update:isOpen(false) on Escape', async () => {
    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    expect(wrapper.emitted('update:isOpen')?.at(-1)).toEqual([false]);
  });

  it('closes from the Close button (aria-label="Close")', async () => {
    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    const close = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Close"]',
    );
    expect(close).not.toBeNull();
    close?.click();
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
  });

  it('returns focus to the opener on close', async () => {
    const opener = document.createElement('button');
    opener.textContent = 'open';
    document.body.appendChild(opener);
    opener.focus();

    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    expect(dialogEl()?.hasAttribute('open')).toBe(true);

    await wrapper.setProps({isOpen: false});
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  it('locks page scroll while open and releases it on close', async () => {
    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    expect(document.documentElement.style.overflow).toBe('hidden');

    await wrapper.setProps({isOpen: false});
    await flush();
    expect(document.documentElement.style.overflow).not.toBe('hidden');
  });
});

// =============================================================================
// 画廊导航（按钮 + 键盘 + RTL + 受控/非受控）
// =============================================================================
describe('Lightbox gallery navigation', () => {
  it('pages with the Next/Previous buttons (uncontrolled)', async () => {
    const wrapper = mountLightbox({isOpen: true, media: PHOTOS, defaultIndex: 1});
    await flush();
    expect(wrapper.text()).toContain('2 / 3');

    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();
    await flush();
    expect(wrapper.emitted('indexChange')?.at(-1)).toEqual([2]);
    expect(wrapper.emitted('update:index')?.at(-1)).toEqual([2]);
    expect(wrapper.text()).toContain('3 / 3');

    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Previous"]')
      ?.click();
    await flush();
    expect(wrapper.text()).toContain('2 / 3');
  });

  it('keeps a controlled index authoritative', async () => {
    const wrapper = mountLightbox({isOpen: true, media: PHOTOS, index: 1});
    await flush();
    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();
    await flush();
    expect(wrapper.emitted('indexChange')?.at(-1)).toEqual([2]);
    // 受控：父组件不更新 index，视图保持第 2 张
    expect(wrapper.text()).toContain('2 / 3');
  });

  it('navigates with ArrowRight / ArrowLeft (LTR)', async () => {
    const wrapper = mountLightbox({isOpen: true, media: PHOTOS, defaultIndex: 1});
    await flush();
    const dialog = dialogEl()!;
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('indexChange')?.at(-1)).toEqual([2]);

    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('indexChange')?.at(-1)).toEqual([1]);
  });

  it('follows the rendered direction: ArrowLeft goes next in RTL', async () => {
    const wrapper = mountLightbox({isOpen: true, media: PHOTOS, defaultIndex: 1});
    await flush();
    const dialog = dialogEl()!;
    dialog.style.direction = 'rtl';
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('indexChange')?.at(-1)).toEqual([2]);
  });

  it('does not emit beyond the gallery boundaries', async () => {
    const wrapper = mountLightbox({isOpen: true, media: PHOTOS});
    await flush();
    const dialog = dialogEl()!;
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}),
    );
    await flush();
    expect(wrapper.emitted('indexChange')).toBeUndefined();
  });
});

// =============================================================================
// Zoom（最小实现：键盘 + 双击）
// =============================================================================
describe('Lightbox zoom (minimal)', () => {
  it('toggles aria-pressed and the image scale on double-click', async () => {
    const wrapper = mountLightbox({
      isOpen: true,
      hasZoom: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    const zoomButton = document.body.querySelector<HTMLElement>(
      '[role="button"][aria-label="Zoom"]',
    );
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('false');

    const wrapperEl = document.body.querySelector<HTMLElement>(
      '.astryx-lightbox__image-wrapper',
    );
    wrapperEl?.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
    await flush();
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('true');
    const img = document.body.querySelector<HTMLImageElement>(
      '.astryx-lightbox__image',
    );
    // settle 弹簧在 rAF 上播放：等第一帧/落定后再看内联 scale。
    await vi.waitFor(() =>
      expect(parseFloat(img?.style.scale ?? '0')).toBeGreaterThan(1.9),
    );

    wrapperEl?.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
    await flush();
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('false');
    await vi.waitFor(() => expect(img?.style.scale).toBe(''));
  });

  it('zooms in/out with the keyboard and Enter on the photo', async () => {
    mountLightbox({
      isOpen: true,
      hasZoom: true,
      media: {src: '/a.png', alt: 'A photo'},
    });
    await flush();
    const dialog = dialogEl()!;
    const zoomButton = document.body.querySelector<HTMLElement>(
      '[role="button"][aria-label="Zoom"]',
    );
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: '+', bubbles: true}),
    );
    await flush();
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('true');

    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: '0', bubbles: true}),
    );
    await flush();
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('false');

    zoomButton?.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}),
    );
    await flush();
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('true');
  });

  it('exposes no zoom button for video media', async () => {
    await renderSSR({
      isOpen: true,
      hasZoom: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    const wrapper = mountLightbox({
      isOpen: true,
      hasZoom: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    await flush();
    expect(
      document.body.querySelector('[role="button"][aria-label="Zoom"]'),
    ).toBeNull();
    wrapper.unmount();
  });

  it('resets zoom when paging to another item', async () => {
    mountLightbox({
      isOpen: true,
      hasZoom: true,
      media: [
        {src: '/a.png', alt: 'A'},
        {src: '/b.png', alt: 'B'},
      ],
    });
    await flush();
    const dialog = dialogEl()!;
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: '+', bubbles: true}),
    );
    await flush();
    const zoomButton = document.body.querySelector<HTMLElement>(
      '[role="button"][aria-label="Zoom"]',
    );
    expect(zoomButton?.getAttribute('aria-pressed')).toBe('true');

    // 缩放态下方向键用于平移，不翻页；翻页用 Next 按钮。
    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();
    await flush();
    // 换页后 zoom 目标的 DOM 节点会移动，重新查询。
    const nextZoomButton = document.body.querySelector<HTMLElement>(
      '[role="button"][aria-label="Zoom"]',
    );
    expect(nextZoomButton?.getAttribute('aria-pressed')).toBe('false');
    for (const img of document.body.querySelectorAll<HTMLImageElement>(
      '.astryx-lightbox__image',
    )) {
      expect(img.style.scale).toBe('');
    }
  });
});

// =============================================================================
// Caption 开关
// =============================================================================
describe('Lightbox caption toggle', () => {
  it('wires the upstream coarse-pointer hit area to the caption toggle', () => {
    const source = readFileSync(
      join(process.cwd(), 'packages/core/src/components/Lightbox/Lightbox.vue'),
      'utf8',
    );
    // Lightbox.tsx: useTouchHitArea(hasCaptionToggle) + touchHitAreaStyles.layer。
    expect(source).toContain('useTouchHitArea(hasCaptionToggle)');
    expect(source).toContain('.astryx-lightbox__caption-toggle::after');
    expect(source).toContain('@media (pointer: coarse)');
    expect(source).toContain('content: \'\';');
    expect(source).toContain('var(--astryx-hit-inset-top, 0px)');
    expect(source).toContain('clip-path: polygon(evenodd');
  });

  it('expands and collapses the caption (aria-expanded / hidden)', async () => {
    mountLightbox({
      isOpen: true,
      media: {src: '/a.png', alt: 'A photo', caption: 'A caption'},
    });
    await flush();
    const toggle = document.body.querySelector<HTMLButtonElement>(
      '.astryx-lightbox__caption-toggle',
    );
    expect(toggle).not.toBeNull();
    expect(toggle?.hasAttribute('hidden')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(toggle?.textContent?.trim()).toBe('more');

    toggle?.click();
    await flush();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(toggle?.hasAttribute('hidden')).toBe(false);
    expect(toggle?.textContent?.trim()).toBe('less');
    // 打开后不再 clamp（Text maxLines=0 → 无内联 -webkit-line-clamp）
    const captionText = document.body.querySelector<HTMLElement>(
      '.astryx-lightbox__caption',
    );
    expect(captionText?.style.getPropertyValue('-webkit-line-clamp')).toBe('');

    toggle?.click();
    await flush();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(toggle?.hasAttribute('hidden')).toBe(true);
    expect(toggle?.textContent?.trim()).toBe('more');
  });
});

// =============================================================================
// 视频暂停 / 自动播放
// =============================================================================
describe('Lightbox video playback', () => {
  it('autoplays the current video when hasAutoPlay is set', async () => {
    const play = vi
      .spyOn(window.HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);

    mountLightbox({
      isOpen: true,
      hasAutoPlay: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    await flush();
    expect(play).toHaveBeenCalled();
    play.mockRestore();
  });

  it('pauses a playing video when the viewer closes', async () => {
    // jsdom 的 paused 恒为 true：模拟播放中，才能观察到关闭时的 pause()。
    const paused = vi
      .spyOn(window.HTMLMediaElement.prototype, 'paused', 'get')
      .mockReturnValue(false);
    const pause = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});

    const wrapper = mountLightbox({
      isOpen: true,
      media: {src: '/a.mp4', alt: 'A video', type: 'video'},
    });
    await flush();
    await wrapper.setProps({isOpen: false});
    await flush();
    expect(pause).toHaveBeenCalled();
    pause.mockRestore();
    paused.mockRestore();
  });
});

// =============================================================================
// useLightbox（官方 hook 的 Vue 适配）
// =============================================================================
describe('useLightbox', () => {
  it('manages open/close state, index and trigger props', async () => {
    let api: UseLightboxReturn | null = null;
    mount(
      defineComponent({
        setup() {
          api = useLightbox({media: PHOTOS});
          return () => h('div');
        },
      }),
      {attachTo: document.body},
    );
    await flush();
    const lightbox = api as unknown as UseLightboxReturn;
    expect(lightbox.isOpen.value).toBe(false);
    expect(lightbox.index.value).toBe(0);
    expect(lightbox.triggerProps.role).toBe('button');
    expect(lightbox.triggerProps.tabIndex).toBe(0);
    expect(lightbox.triggerProps['aria-haspopup']).toBe('dialog');

    lightbox.open(2);
    await flush();
    expect(lightbox.isOpen.value).toBe(true);
    expect(lightbox.index.value).toBe(2);

    lightbox.close();
    await flush();
    expect(lightbox.isOpen.value).toBe(false);

    // getTriggerProps 在指定索引打开；Enter 也打开并 preventDefault。
    const trigger = lightbox.getTriggerProps(1);
    const event = new KeyboardEvent('keydown', {key: 'Enter', cancelable: true});
    trigger.onKeyDown(event);
    await flush();
    expect(lightbox.isOpen.value).toBe(true);
    expect(lightbox.index.value).toBe(1);
    expect(event.defaultPrevented).toBe(true);
    // lightboxProps 同时给出受控绑定面
    expect(lightbox.lightboxProps.value.isOpen).toBe(true);
    expect(lightbox.lightboxProps.value.media).toBe(PHOTOS);
  });
});
