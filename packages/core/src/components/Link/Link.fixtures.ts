// Copyright (c) Meta Platforms, Inc. and affiliates.
// Link 的 parity fixtures（docs/02 §7）。
// 注意：onClick 等函数无法 JSON 序列化，放在 Link.test.ts 覆盖；
// `tooltip` 分支现在渲染真实 Tooltip（关闭态 SSR 只输出惰性 marker），进入 fixtures。

export const fixtures = [
  // ---- 常规链接 / 颜色 ----
  {name: 'default', props: {href: '#docs'}, slots: {default: 'Learn more'}},
  {name: 'color-primary', props: {href: '#', color: 'primary'}, slots: {default: 'Primary'}},
  {name: 'color-secondary', props: {href: '#', color: 'secondary'}, slots: {default: 'Secondary'}},
  {name: 'color-disabled', props: {href: '#', color: 'disabled'}, slots: {default: 'Disabled color'}},
  {name: 'color-placeholder', props: {href: '#', color: 'placeholder'}, slots: {default: 'Placeholder'}},
  {name: 'color-accent', props: {href: '#', color: 'accent'}, slots: {default: 'Accent'}},
  {name: 'color-inherit', props: {href: '#', color: 'inherit'}, slots: {default: 'Inherit'}},

  // ---- 下划线 / 独立 / 标签 ----
  {name: 'underline', props: {href: '#', hasUnderline: true}, slots: {default: 'Underlined'}},
  {name: 'standalone', props: {href: '#', isStandalone: true}, slots: {default: 'Standalone'}},
  {name: 'label', props: {href: '#', label: 'Accessible name'}, slots: {default: 'Text'}},

  // ---- 字号 / 排版转发给 Text ----
  {name: 'type-inherit', props: {href: '#', type: 'inherit'}, slots: {default: 'Inherited'}},
  {name: 'type-large', props: {href: '#', type: 'large'}, slots: {default: 'Large'}},
  {name: 'size-lg', props: {href: '#', size: 'lg'}, slots: {default: 'Size lg'}},
  {name: 'weight-semibold', props: {href: '#', weight: 'semibold'}, slots: {default: 'Semibold'}},
  {name: 'display-block', props: {href: '#', display: 'block'}, slots: {default: 'Block'}},
  {name: 'max-lines-1', props: {href: '#', maxLines: 1}, slots: {default: 'A very long label that is clamped'}},
  {name: 'max-lines-2', props: {href: '#', maxLines: 2}, slots: {default: 'A very long label that is clamped after two lines'}},

  // ---- 外链 ----
  {name: 'external', props: {href: 'https://example.com', isExternalLink: true}, slots: {default: 'External'}},
  {
    name: 'external-custom-label',
    props: {href: 'https://example.com', isExternalLink: true, newTabLabel: '(new tab)'},
    slots: {default: 'External'},
  },
  {name: 'external-in-clamped-text', props: {href: 'https://example.com', isExternalLink: true, maxLines: 1}, slots: {default: 'External clamped'}},

  // ---- target / rel / download ----
  {name: 'target-blank', props: {href: 'https://example.com', target: '_blank'}, slots: {default: 'Blank'}},
  {
    name: 'target-blank-with-rel',
    props: {href: 'https://example.com', target: '_blank', rel: 'nofollow'},
    slots: {default: 'Blank + rel'},
  },
  {name: 'download-name', props: {href: '/file.pdf', download: 'file.pdf'}, slots: {default: 'Download'}},
  {name: 'download-boolean', props: {href: '/file.pdf', download: true}, slots: {default: 'Download'}},
  {name: 'referrer-policy', props: {href: 'https://example.com', referrerPolicy: 'no-referrer'}, slots: {default: 'Policy'}},

  // ---- tooltip（真实 Tooltip；关闭态 SSR 只输出惰性 marker） ----
  {name: 'tooltip', props: {href: '/docs', tooltip: 'Open the docs'}, slots: {default: 'Docs'}},

  // ---- 禁用 ----
  {name: 'disabled', props: {href: '#', isDisabled: true}, slots: {default: 'Disabled'}},
  {name: 'disabled-external', props: {href: 'https://example.com', isExternalLink: true, isDisabled: true}, slots: {default: 'Disabled external'}},

  // ---- 无 href → <button> ----
  {name: 'button-no-href', props: {}, slots: {default: 'Action'}},
  {name: 'button-disabled', props: {isDisabled: true}, slots: {default: 'Disabled action'}},
] as const;
