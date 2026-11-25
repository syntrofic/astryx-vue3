// Copyright (c) Meta Platforms, Inc. and affiliates.
// Lightbox fixtures：与官方 Lightbox（React）共用；props 可 JSON 序列化（禁 xstyle/函数）。

/**
 * @file Lightbox.fixtures.ts
 * @output Lightbox 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。官方 Lightbox 在服务端渲染完整 DOM
 *   （showModal 只在 layout effect 里调用），因此 fixtures 同时覆盖打开/关闭。
 *
 * 覆盖分支：单图 / 关闭 / 关闭但媒体就绪 / 画廊（首、中、末）/ defaultIndex /
 * caption（单图、混合）/ video（单、画廊、hasAutoPlay）/ hasZoom（单图、画廊）/
 * alt 为空（aria-label 回退 "Media viewer"）/ className / media 单元素数组。
 */

export interface LightboxFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly LightboxFixture[] = [
  // ---- 单图 ----------------------------------------------------------------
  {
    name: 'default',
    props: {
      isOpen: true,
      media: {src: '/template-assets/photo-1.png', alt: 'A photo'},
    },
  },
  {
    name: 'closed',
    props: {
      isOpen: false,
      media: {src: '/template-assets/photo-1.png', alt: 'A photo'},
    },
  },
  {
    name: 'no-media',
    props: {
      isOpen: true,
      media: [],
    },
  },
  {
    name: 'single-in-array',
    props: {
      isOpen: true,
      media: [{src: '/template-assets/photo-1.png', alt: 'A photo'}],
    },
  },
  {
    name: 'no-alt',
    props: {
      isOpen: true,
      media: {src: '/template-assets/photo-1.png', alt: ''},
    },
  },
  {
    name: 'className',
    props: {
      isOpen: true,
      className: 'custom-lightbox',
      media: {src: '/template-assets/photo-1.png', alt: 'A photo'},
    },
  },
  // ---- caption ------------------------------------------------------------
  {
    name: 'caption',
    props: {
      isOpen: true,
      media: {
        src: '/template-assets/photo-1.png',
        alt: 'A photo',
        caption: 'A scenic coastline with waves rolling onto a sandy beach.',
      },
    },
  },
  {
    name: 'long-caption',
    props: {
      isOpen: true,
      media: {
        src: '/template-assets/photo-1.png',
        alt: 'A photo',
        caption:
          'A scenic coastline with waves rolling onto a sandy beach beneath a clear sky, photographed at golden hour from the headland.',
      },
    },
  },
  // ---- gallery ------------------------------------------------------------
  {
    name: 'gallery',
    props: {
      isOpen: true,
      index: 1,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
        {src: '/template-assets/photo-3.png', alt: 'Third photo'},
      ],
    },
  },
  {
    name: 'gallery-first',
    props: {
      isOpen: true,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
      ],
    },
  },
  {
    name: 'gallery-last',
    props: {
      isOpen: true,
      index: 1,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
      ],
    },
  },
  {
    name: 'gallery-default-index',
    props: {
      isOpen: true,
      defaultIndex: 1,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
        {src: '/template-assets/photo-3.png', alt: 'Third photo'},
      ],
    },
  },
  {
    name: 'gallery-index-out-of-range',
    props: {
      isOpen: true,
      index: 99,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
      ],
    },
  },
  {
    name: 'gallery-captions',
    props: {
      isOpen: true,
      index: 1,
      media: [
        {
          src: '/template-assets/photo-1.png',
          alt: 'First photo',
          caption: 'The first caption.',
        },
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
        {
          src: '/template-assets/photo-3.png',
          alt: 'Third photo',
          caption: 'The third caption.',
        },
      ],
    },
  },
  // ---- video --------------------------------------------------------------
  {
    name: 'video',
    props: {
      isOpen: true,
      media: {src: '/template-assets/clip-1.mp4', alt: 'A video', type: 'video'},
    },
  },
  {
    name: 'video-autoplay',
    props: {
      isOpen: true,
      hasAutoPlay: true,
      media: {src: '/template-assets/clip-1.mp4', alt: 'A video', type: 'video'},
    },
  },
  {
    name: 'gallery-videos',
    props: {
      isOpen: true,
      hasAutoPlay: true,
      media: [
        {src: '/template-assets/clip-1.mp4', alt: 'First video', type: 'video'},
        {src: '/template-assets/clip-2.mp4', alt: 'Second video', type: 'video'},
      ],
    },
  },
  // ---- zoom ---------------------------------------------------------------
  {
    name: 'zoom',
    props: {
      isOpen: true,
      hasZoom: true,
      media: {src: '/template-assets/photo-1.png', alt: 'A photo'},
    },
  },
  {
    name: 'zoom-gallery',
    props: {
      isOpen: true,
      hasZoom: true,
      index: 1,
      media: [
        {src: '/template-assets/photo-1.png', alt: 'First photo'},
        {src: '/template-assets/photo-2.png', alt: 'Second photo'},
      ],
    },
  },
  {
    name: 'zoom-caption',
    props: {
      isOpen: true,
      hasZoom: true,
      media: {
        src: '/template-assets/photo-1.png',
        alt: 'A photo',
        caption: 'A caption on a zoomable photo.',
      },
    },
  },
];
