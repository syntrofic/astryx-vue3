// Copyright (c) Meta Platforms, Inc. and affiliates.
// MediaPlayer 方向性（LTR/RTL）验收测试。
//
// 对照固定版 /tmp/astryx-pinned-0b48882/packages/lab/src/MediaPlayer 的方向契约：
// - 时间轴、时间读数、视频控制条、音频 times/controls 行强制 dir="ltr"
//   （MediaPlayerControls.tsx:925/1146、VideoPlayer.tsx:490、AudioPlayer.tsx:415/419），
//   因为媒体时间方向与阅读方向无关；
// - MediaVolume / MediaPlaybackRate 的分组不固定方向（固定版源码无 dir 属性），
//   滑块落点与滑块键盘/几何随页面方向按核心 Slider 的逻辑镜像；
// - 键盘映射固定：ArrowLeft=-5s、ArrowRight=+5s、PageDown=-10s、PageUp=+10s，
//   j=-10s、l=+10s，不随书写方向翻转（MediaPlayerControls.tsx:747-754、
//   MediaPlayer.tsx:455-474）；
// - 媒体图标（play/skipBack/skipForward/replay/previousTrack/nextTrack 等）
//   不做 RTL 镜像（固定版 mediaIcons.tsx 无任何 mirror 接线）；
// - 时间轴几何（段落/已播放/缓冲/标记/拇指/预览）沿媒体时间方向物理定位，
//   在 LTR 与 RTL 页面中完全一致。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick, type Component, type VNodeChild} from 'vue';
import {mount} from '@vue/test-utils';

import AudioPlayer from './AudioPlayer.vue';
import MediaPlayer from './MediaPlayer.vue';
import MediaPlayerElement from './MediaPlayerElement.vue';
import MediaPlaybackRate from './MediaPlaybackRate.vue';
import MediaPlayButton from './MediaPlayButton.vue';
import MediaSeekButton from './MediaSeekButton.vue';
import MediaTime from './MediaTime.vue';
import MediaTimeSlider from './MediaTimeSlider.vue';
import MediaVolume from './MediaVolume.vue';
import VideoPlayer from './VideoPlayer.vue';

interface FakePlaybackOptions {
  duration?: number;
  volume?: number;
}

/**
 * jsdom 没有播放能力。按固定版 MediaPlayer.test.tsx 的 fakePlayback 移植：
 * 给一个媒体元素挂上可读的播放状态，并在写入时派发浏览器会有的事件。
 */
function fakePlayback(
  element: HTMLMediaElement,
  {duration = 120, volume = 1}: FakePlaybackOptions = {},
) {
  let paused = true;
  let ended = false;
  let currentTime = 0;
  let volumeLevel = volume;
  let muted = false;
  let playbackRate = 1;
  const fire = (type: string) => element.dispatchEvent(new Event(type));
  const play = vi.fn(() => {
    paused = false;
    ended = false;
    fire('play');
    fire('playing');
    return Promise.resolve();
  });
  const pause = vi.fn(() => {
    paused = true;
    fire('pause');
  });
  Object.defineProperties(element, {
    paused: {configurable: true, get: () => paused},
    ended: {configurable: true, get: () => ended},
    duration: {configurable: true, get: () => duration},
    currentTime: {
      configurable: true,
      get: () => currentTime,
      set: (value: number) => {
        currentTime = value;
        fire('timeupdate');
      },
    },
    volume: {
      configurable: true,
      get: () => volumeLevel,
      set: (value: number) => {
        volumeLevel = value;
        fire('volumechange');
      },
    },
    muted: {
      configurable: true,
      get: () => muted,
      set: (value: boolean) => {
        muted = value;
        fire('volumechange');
      },
    },
    playbackRate: {
      configurable: true,
      get: () => playbackRate,
      set: (value: number) => {
        playbackRate = value;
        fire('ratechange');
      },
    },
    play: {configurable: true, value: play},
    pause: {configurable: true, value: pause},
    load: {configurable: true, value: vi.fn()},
  });
  fire('loadedmetadata');
  return {
    play,
    pause,
    getCurrentTime: () => currentTime,
    getVolume: () => volumeLevel,
    getPlaybackRate: () => playbackRate,
    setTime: (time: number) => {
      element.currentTime = time;
    },
  };
}

type Mounted = ReturnType<typeof mount>;

const mounted: Mounted[] = [];

afterEach(() => {
  while (mounted.length) {
    mounted.pop()?.unmount();
  }
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

/**
 * 在指定书写方向的容器里挂载一个自定义 MediaPlayer 布局。
 * children 在 MediaPlayer 默认插槽里渲染；媒体元素由调用方自行放入。
 */
function mountPlayer(
  children: () => VNodeChild,
  {dir, attach = true, playerProps = {}}: {dir?: 'ltr' | 'rtl'; attach?: boolean; playerProps?: Record<string, unknown>} = {},
): Mounted {
  const wrapper = mount(
    {
      render() {
        return h('div', dir != null ? {dir} : {}, [
          h(MediaPlayer as Component, {label: 'Clip', ...playerProps}, {default: children}),
        ]);
      },
    },
    attach ? {attachTo: document.body} : {},
  );
  mounted.push(wrapper);
  return wrapper;
}

function mountVideoInDirection(dir: 'ltr' | 'rtl'): Mounted {
  const wrapper = mount(
    {
      render() {
        return h('div', {dir}, [
          h(VideoPlayer as Component, {src: '/clip.mp4', label: 'Clip'}),
        ]);
      },
    },
    {attachTo: document.body},
  );
  mounted.push(wrapper);
  return wrapper;
}

function mediaElement(wrapper: Mounted): HTMLMediaElement {
  const media = wrapper.element.querySelector('video,audio');
  if (!(media instanceof HTMLMediaElement)) {
    throw new Error('player rendered no media element');
  }
  return media as HTMLMediaElement;
}

/** Slider 的 thumb 用 aria-labelledby 引用 label 节点（不是 aria-label），按容器类名 scoped 查询。 */
function sliderIn(wrapper: Mounted, containerClass: string): HTMLElement {
  const container = wrapper.element.querySelector(containerClass);
  if (container == null) {
    throw new Error(`no container ${containerClass}`);
  }
  const slider = container.querySelector('[role="slider"]');
  if (!(slider instanceof HTMLElement)) {
    throw new Error(`no slider inside ${containerClass}`);
  }
  return slider;
}

function timelineSlider(wrapper: Mounted): HTMLElement {
  return sliderIn(wrapper, '.astryx-media-time-slider');
}

function volumeSlider(wrapper: Mounted): HTMLElement {
  return sliderIn(wrapper, '.astryx-media-volume');
}

async function keydown(target: HTMLElement, key: string): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  await nextTick();
}

/** jsdom 的 getComputedStyle 不解析 direction；按官方 isRtlElement 的读取面打桩。 */
function stubComputedDirection(direction: 'ltr' | 'rtl') {
  return vi
    .spyOn(window, 'getComputedStyle')
    .mockReturnValue({direction} as unknown as CSSStyleDeclaration);
}

describe('方向契约：dir="ltr" 落点', () => {
  it('时间轴在 RTL 页面里保持 ltr（固定版：slider.closest([dir]) 为 ltr）', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'video', src: '/clip.mp4'}),
      h(MediaTimeSlider as Component),
    ], {dir: 'rtl'});
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    const slider = timelineSlider(wrapper);
    const closest = slider.closest('[dir]');
    expect(closest).not.toBeNull();
    expect(closest?.getAttribute('dir')).toBe('ltr');
    expect(closest?.classList.contains('astryx-media-time-slider')).toBe(true);
  });

  it('MediaTime 在 RTL 页面里保持 ltr', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaTime as Component),
    ], {dir: 'rtl'});
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    const time = wrapper.element.querySelector('.astryx-media-time');
    expect(time).not.toBeNull();
    expect(time?.getAttribute('dir')).toBe('ltr');
  });

  it('视频控制条与时间读数在 RTL 页面里保持 ltr（固定版同名单测）', async () => {
    const wrapper = mountVideoInDirection('rtl');
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    const bar = wrapper.element.querySelector('[data-visible]');
    expect(bar).not.toBeNull();
    expect(bar?.getAttribute('dir')).toBe('ltr');
    expect(wrapper.element.querySelector('.astryx-media-time')?.getAttribute('dir')).toBe('ltr');
  });

  it('音频播放器 times 与 controls 行在 RTL 页面里保持 ltr（固定版 AudioPlayer.tsx:415/419）', async () => {
    const wrapper = mount(
      {
        render() {
          return h('div', {dir: 'rtl'}, [
            h(AudioPlayer as Component, {src: '/episode.mp3', title: 'Episode'}),
          ]);
        },
      },
      {attachTo: document.body},
    );
    mounted.push(wrapper);
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    expect(wrapper.element.querySelector('.astryx-audio-player__times')?.getAttribute('dir')).toBe('ltr');
    expect(wrapper.element.querySelector('.astryx-audio-player__controls')?.getAttribute('dir')).toBe('ltr');
  });

  it('MediaVolume / MediaPlaybackRate 分组不固定方向（固定版无 dir 属性）', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaVolume as Component),
      h(MediaPlaybackRate as Component),
    ], {dir: 'rtl'});
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    const volume = wrapper.element.querySelector('.astryx-media-volume');
    const rate = wrapper.element.querySelector('.astryx-media-playback-rate');
    expect(volume).not.toBeNull();
    expect(rate).not.toBeNull();
    // 固定版 MediaVolume / MediaPlaybackRate 的分组 div 没有 dir 属性：
    // 滑块落点按书写方向逻辑镜像，滑块键盘/几何随核心 Slider 的方向处理。
    expect(volume?.hasAttribute('dir')).toBe(false);
    expect(rate?.hasAttribute('dir')).toBe(false);
    // 因此分组的方向继承自页面：最近的 dir 祖先是 RTL 容器。
    expect(volume?.closest('[dir]')).toBe(wrapper.element);
    expect(rate?.closest('[dir]')).toBe(wrapper.element);
  });
});

describe('键盘方向：时间方向固定，不随书写方向翻转', () => {
  async function mountTimeline(dir: 'ltr' | 'rtl') {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'video', src: '/clip.mp4'}),
      h(MediaTimeSlider as Component),
    ], {dir});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    await nextTick();
    return {wrapper, playback, slider: timelineSlider(wrapper)};
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    it(`时间轴方向键在 ${dir.toUpperCase()} 页面固定映射：右/上 +5s、左/下 -5s、PageUp/Down ±10s`, async () => {
      // 即使计算方向是 rtl（核心 Slider 此时会翻转水平箭头语义），时间轴的
      // 捕获处理器仍以固定的时间方向映射拦截箭头键并 stopPropagation：
      // 落点精确到 ±5s 整（而非 Slider 自处理的一步 0.01s），证明拦截生效。
      stubComputedDirection('rtl');
      const {playback, slider} = await mountTimeline(dir);
      await keydown(slider, 'ArrowRight');
      expect(playback.getCurrentTime()).toBe(5);
      await keydown(slider, 'ArrowRight');
      expect(playback.getCurrentTime()).toBe(10);
      await keydown(slider, 'PageUp');
      expect(playback.getCurrentTime()).toBe(20);
      await keydown(slider, 'ArrowLeft');
      expect(playback.getCurrentTime()).toBe(15);
      await keydown(slider, 'ArrowDown');
      expect(playback.getCurrentTime()).toBe(10);
      await keydown(slider, 'PageDown');
      expect(playback.getCurrentTime()).toBe(0);
      await keydown(slider, 'ArrowUp');
      expect(playback.getCurrentTime()).toBe(5);
    });
  }

  it('播放器根快捷键在 RTL 页面固定：右 +5s、左 -5s、j -10s、l +10s、数字按比例跳转', async () => {
    stubComputedDirection('rtl');
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'video', src: '/clip.mp4'}),
    ], {dir: 'rtl'});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    await nextTick();
    const root = wrapper.element.querySelector('.astryx-media-player') as HTMLElement;
    expect(root).not.toBeNull();
    await keydown(root, 'ArrowRight');
    expect(playback.getCurrentTime()).toBe(5);
    await keydown(root, 'l');
    expect(playback.getCurrentTime()).toBe(15);
    await keydown(root, 'ArrowLeft');
    expect(playback.getCurrentTime()).toBe(10);
    await keydown(root, 'j');
    expect(playback.getCurrentTime()).toBe(0);
    await keydown(root, '5');
    expect(playback.getCurrentTime()).toBe(60);
  });

  it('播放器根 ArrowUp/ArrowDown 调节音量（垂直方向，与书写方向无关）', async () => {
    stubComputedDirection('rtl');
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
    ], {dir: 'rtl'});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120, volume: 0.5});
    await nextTick();
    const root = wrapper.element.querySelector('.astryx-media-player') as HTMLElement;
    await keydown(root, 'ArrowUp');
    expect(playback.getVolume()).toBeCloseTo(0.55, 5);
    await keydown(root, 'ArrowDown');
    expect(playback.getVolume()).toBeCloseTo(0.5, 5);
  });
});

describe('音量/速率滑块：方向继承页面并按 APG 翻转', () => {
  async function mountVolume(dir: 'ltr' | 'rtl') {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaVolume as Component),
    ], {dir});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120, volume: 0.5});
    await nextTick();
    return {wrapper, playback, slider: volumeSlider(wrapper)};
  }

  it('LTR：音量滑块 ArrowRight 增大、ArrowLeft 减小', async () => {
    stubComputedDirection('ltr');
    const {playback, slider} = await mountVolume('ltr');
    await keydown(slider, 'ArrowRight');
    expect(playback.getVolume()).toBeCloseTo(0.51, 5);
    await keydown(slider, 'ArrowLeft');
    expect(playback.getVolume()).toBeCloseTo(0.5, 5);
  });

  it('RTL：音量滑块 ArrowLeft 增大、ArrowRight 减小（分组不强制 ltr 的回归锁）', async () => {
    // 固定版的分组没有 dir 属性，RTL 页面里水平滑块的值朝左增长（APG Slider）。
    // 若分组重新带上 dir="ltr"，本用例的两行断言会互换失败。
    stubComputedDirection('rtl');
    const {playback, slider} = await mountVolume('rtl');
    await keydown(slider, 'ArrowLeft');
    expect(playback.getVolume()).toBeCloseTo(0.51, 5);
    await keydown(slider, 'ArrowRight');
    expect(playback.getVolume()).toBeCloseTo(0.5, 5);
  });

  it('音量分组在 RTL 页面保持 DOM 逻辑顺序：placement=start 时滑块在 Mute 之前', async () => {
    const {wrapper} = await mountVolume('rtl');
    const group = wrapper.element.querySelector('.astryx-media-volume') as HTMLElement;
    const slider = group.querySelector('[role="slider"]') as HTMLElement;
    const mute = group.querySelector('button[aria-label="Mute"]') as HTMLElement;
    expect(slider).not.toBeNull();
    expect(mute).not.toBeNull();
    // 与固定版同名单测一致：DOM 顺序即逻辑顺序，视觉镜像由网格布局的方向性完成。
    expect(
      slider.compareDocumentPosition(mute) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('时间轴几何：沿媒体时间方向物理定位，两个方向一致', () => {
  const WIDTH = 420;

  function stubTimelineWidth() {
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
    Object.defineProperty(Element.prototype, 'clientWidth', {
      configurable: true,
      get(this: Element) {
        return this.classList?.contains('astryx-media-time-slider') ? WIDTH : 0;
      },
    });
    return () => {
      if (original) {
        Object.defineProperty(Element.prototype, 'clientWidth', original);
      }
    };
  }

  async function mountMeasuredTimeline(dir: 'ltr' | 'rtl') {
    const restore = stubTimelineWidth();
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'video', src: '/clip.mp4'}),
      h(MediaTimeSlider as Component, {
        markers: [{time: 60, label: 'Ana: love this'}],
      }),
    ], {dir});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    playback.setTime(30);
    await nextTick();
    await nextTick();
    return {wrapper, playback, restore};
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    it(`拇指/已播放/标记在 ${dir.toUpperCase()} 页面落在同一时间方向的物理位置`, async () => {
      const {wrapper, restore} = await mountMeasuredTimeline(dir);
      try {
        // width=420 → travel=400；time=30/120 → x = 10 + 0.25*400 = 110。
        const thumb = wrapper.element.querySelector('.astryx-media-time-slider__thumb') as HTMLElement;
        expect(thumb).not.toBeNull();
        expect(thumb.style.left).toBe('110px');
        // marker time=60/120 → x = 10 + 0.5*400 = 210。
        const dot = wrapper.element.querySelector('[data-media-marker]') as HTMLElement;
        expect(dot).not.toBeNull();
        expect(dot.style.left).toBe('210px');
        // 已播放填充从inline起点向时间前进方向增长到拇指位置。
        const played = wrapper.element.querySelector('.astryx-media-time-slider__played') as HTMLElement;
        expect(played).not.toBeNull();
        expect(played.style.width).toBe('110px');
        // 单段落铺满整个轨道。
        const segment = wrapper.element.querySelector('.astryx-media-time-slider__segment') as HTMLElement;
        expect(segment.style.left).toBe('0px');
        expect(segment.style.width).toBe('420px');
      } finally {
        restore();
      }
    });
  }

  it('RTL 与 LTR 的几何输出逐项相同（媒体时间方向与阅读方向无关）', async () => {
    const ltr = await mountMeasuredTimeline('ltr');
    const rtl = await mountMeasuredTimeline('rtl');
    try {
      for (const selector of [
        '.astryx-media-time-slider__thumb',
        '[data-media-marker]',
        '.astryx-media-time-slider__played',
        '.astryx-media-time-slider__segment',
      ]) {
        const inLtr = ltr.wrapper.element.querySelector(selector) as HTMLElement;
        const inRtl = rtl.wrapper.element.querySelector(selector) as HTMLElement;
        expect(inLtr).not.toBeNull();
        expect(inRtl).not.toBeNull();
        expect(inRtl.getAttribute('style')).toBe(inLtr.getAttribute('style'));
      }
    } finally {
      ltr.restore();
      rtl.restore();
    }
  });
});

describe('方向性图标：不做 RTL 镜像、不交换', () => {
  async function mountTransport(dir: 'ltr' | 'rtl') {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaSeekButton as Component, {offset: -15}),
      h(MediaPlayButton as Component),
      h(MediaSeekButton as Component, {offset: 30}),
    ], {dir});
    fakePlayback(mediaElement(wrapper), {duration: 600});
    await nextTick();
    return wrapper;
  }

  function iconHtml(wrapper: Mounted, label: string): string {
    const button = wrapper.element.querySelector(`button[aria-label="${label}"]`);
    const svg = button?.querySelector('svg');
    if (svg == null) {
      throw new Error(`no icon svg in button ${label}`);
    }
    return svg.outerHTML;
  }

  it('skipBack/skipForward/play 的 SVG 在 LTR 与 RTL 渲染完全一致', async () => {
    const ltr = await mountTransport('ltr');
    const rtl = await mountTransport('rtl');
    for (const label of ['Back 15 seconds', 'Play', 'Forward 30 seconds']) {
      expect(iconHtml(rtl, label)).toBe(iconHtml(ltr, label));
    }
  });

  it('RTL 下回退按钮仍是指向媒体时间起点的 skipBack 字形（不交换、不镜像）', async () => {
    const rtl = await mountTransport('rtl');
    // 固定版 mediaIcons.tsx 的 skipBack 第一个 path（双左尖括号）。
    expect(iconHtml(rtl, 'Back 15 seconds')).toContain('M12 6a2 2 0 0 0-3.414-1.414l-6 6');
    // skipForward 第一个 path（双右尖括号）。
    expect(iconHtml(rtl, 'Forward 30 seconds')).toContain('M12 6a2 2 0 0 1 3.414-1.414l6 6');
    // play 三角朝右（时间前进方向）。
    expect(iconHtml(rtl, 'Play')).toContain('M5 5a2 2 0 0 1 3.008-1.728');
  });

  it('媒体控件树内不出现 RTL 镜像类', async () => {
    const rtl = await mountTransport('rtl');
    expect(rtl.element.querySelector('.astryx-rtl-mirror')).toBeNull();
    // 图标自身及其祖先不带 scaleX 镜像内联变换。
    const svg = rtl.element.querySelector('button[aria-label="Play"] svg');
    expect(svg?.getAttribute('style') ?? '').not.toMatch(/scaleX/);
  });
});

describe('时间顺序与控件顺序：DOM 逻辑顺序两个方向一致', () => {
  it('MediaTime 的 current/duration 文本顺序在 RTL 下不变', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaTime as Component),
    ], {dir: 'rtl'});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    playback.setTime(30);
    await nextTick();
    const time = wrapper.element.querySelector('.astryx-media-time') as HTMLElement;
    expect(time.textContent).toBe('0:30 / 2:00');
  });

  it('音频 times 行：current 在前、remaining 在后（dir=ltr 行内视觉同序）', async () => {
    const wrapper = mount(
      {
        render() {
          return h('div', {dir: 'rtl'}, [
            h(AudioPlayer as Component, {src: '/episode.mp3', title: 'Episode'}),
          ]);
        },
      },
      {attachTo: document.body},
    );
    mounted.push(wrapper);
    fakePlayback(mediaElement(wrapper));
    await nextTick();
    const times = wrapper.element.querySelectorAll('.astryx-audio-player__times .astryx-media-time');
    expect(times).toHaveLength(2);
    expect(times[0]?.getAttribute('data-display')).toBe('current');
    expect(times[1]?.getAttribute('data-display')).toBe('remaining');
  });

  it('传输键 DOM 顺序在 RTL 下不变：skipBack → play → skipForward', async () => {
    const wrapper = mount(
      {
        render() {
          return h('div', {dir: 'rtl'}, [
            h(AudioPlayer as Component, {src: '/episode.mp3', title: 'Episode'}),
          ]);
        },
      },
      {attachTo: document.body},
    );
    mounted.push(wrapper);
    fakePlayback(mediaElement(wrapper), {duration: 600});
    await nextTick();
    const transport = wrapper.element.querySelector('.astryx-audio-player__transport') as HTMLElement;
    const labels = Array.from(transport.querySelectorAll('button')).map(button =>
      button.getAttribute('aria-label'),
    );
    expect(labels).toEqual(['Back 15 seconds', 'Play', 'Forward 30 seconds']);
  });

  it('音频 controls 行顺序：速率在 start、音量在 end（dir=ltr 行内 = 物理左右）', async () => {
    const wrapper = mount(
      {
        render() {
          return h('div', {dir: 'rtl'}, [
            h(AudioPlayer as Component, {src: '/episode.mp3', title: 'Episode'}),
          ]);
        },
      },
      {attachTo: document.body},
    );
    mounted.push(wrapper);
    fakePlayback(mediaElement(wrapper), {duration: 600});
    await nextTick();
    const controls = wrapper.element.querySelector('.astryx-audio-player__controls') as HTMLElement;
    const rate = controls.querySelector('.astryx-media-playback-rate') as HTMLElement;
    const transport = controls.querySelector('.astryx-audio-player__transport') as HTMLElement;
    const volume = controls.querySelector('.astryx-media-volume') as HTMLElement;
    expect(rate).not.toBeNull();
    expect(
      rate.compareDocumentPosition(transport) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      transport.compareDocumentPosition(volume) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('seek 播报值文本方向', () => {
  it('aria-valuetext 在 RTL 下保持 "current of duration" 顺序', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'video', src: '/clip.mp4'}),
      h(MediaTimeSlider as Component),
    ], {dir: 'rtl'});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    playback.setTime(30);
    await nextTick();
    const slider = timelineSlider(wrapper);
    expect(slider.getAttribute('aria-valuetext')).toMatch(/ of /);
  });
});


describe('播放控制与 root keydown 的消费者事件契约（固定版回归）', () => {
  function button(named: string): HTMLButtonElement {
    const node = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(candidate => candidate.getAttribute('aria-label') === named);
    if (!node) throw new Error(`button not found: ${named}`);
    return node;
  }

  async function click(node: HTMLElement) {
    node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
    await nextTick();
  }

  it('MediaPlayButton 先执行消费者 onClick，再执行内部 togglePaused；preventDefault 抑制内部行为', async () => {
    const consumer = vi.fn();
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaPlayButton as Component, {onClick: consumer}),
    ]);
    const playback = fakePlayback(mediaElement(wrapper));
    await nextTick();
    await click(button('Play'));
    expect(consumer).toHaveBeenCalledTimes(1);
    expect(playback.play).toHaveBeenCalledTimes(1);
    expect(consumer.mock.invocationCallOrder[0]!).toBeLessThan(playback.play.mock.invocationCallOrder[0]!);
    wrapper.unmount();

    const prevented = vi.fn((event: MouseEvent) => event.preventDefault());
    const preventedWrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaPlayButton as Component, {onClick: prevented}),
    ]);
    const preventedPlayback = fakePlayback(mediaElement(preventedWrapper));
    await nextTick();
    await click(button('Play'));
    expect(prevented).toHaveBeenCalledTimes(1);
    expect(preventedPlayback.play).not.toHaveBeenCalled();
  });

  it('MediaSeekButton 先执行消费者 onClick，再 seek；preventDefault 抑制 seek', async () => {
    const consumer = vi.fn();
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaSeekButton as Component, {offset: 15, onClick: consumer}),
    ]);
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    playback.setTime(20);
    await nextTick();
    await click(button('Forward 15 seconds'));
    expect(consumer).toHaveBeenCalledTimes(1);
    expect(playback.getCurrentTime()).toBe(35);
    wrapper.unmount();

    const prevented = vi.fn((event: MouseEvent) => event.preventDefault());
    const preventedWrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h(MediaSeekButton as Component, {offset: 15, onClick: prevented}),
    ]);
    const preventedPlayback = fakePlayback(mediaElement(preventedWrapper), {duration: 120});
    preventedPlayback.setTime(20);
    await nextTick();
    await click(button('Forward 15 seconds'));
    expect(prevented).toHaveBeenCalledTimes(1);
    expect(preventedPlayback.getCurrentTime()).toBe(20);
  });

  it('root 的消费者 keydown 先运行；preventDefault 后内建快捷键不生效', async () => {
    const consumer = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
    ], {playerProps: {onKeyDown: consumer}});
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    await nextTick();
    const root = wrapper.element.querySelector('.astryx-media-player') as HTMLElement;
    await keydown(root, 'ArrowRight');
    expect(consumer).toHaveBeenCalledTimes(1);
    expect(playback.getCurrentTime()).toBe(0);
  });

  it('可编辑目标内的方向键不触发 player seek 快捷键', async () => {
    const wrapper = mountPlayer(() => [
      h(MediaPlayerElement as Component, {kind: 'audio', src: '/episode.mp3'}),
      h('input', {value: 'chapter note', 'aria-label': 'Chapter note'}),
    ]);
    const playback = fakePlayback(mediaElement(wrapper), {duration: 120});
    await nextTick();
    const input = wrapper.element.querySelector('input') as HTMLInputElement;
    await keydown(input, 'ArrowRight');
    await keydown(input, '5');
    expect(playback.getCurrentTime()).toBe(0);
  });
});
