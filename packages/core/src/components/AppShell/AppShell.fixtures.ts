// Copyright (c) Meta Platforms, Inc. and affiliates.
// AppShell parity fixtures（parity-dom 输入）。props 必须可 JSON 序列化。

/**
 * @file AppShell.fixtures.ts
 * @output AppShell 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs AppShell` 的输入。
 *
 * 槽位（topNav/sideNav/banner）在 Vue 中是命名插槽；fixtures 只能用 JSON props，
 * 因此这里传**字符串**（官方 ReactNode 接受字符串，Vue 侧同名 prop 回退渲染为文本）。
 * 移动布局的自动 drawer（TopNav 的 drawer 形态 = MobileNav）在 SSR 下不产出 DOM
 * （官方 React Activity hidden），因此 SSR fixtures 覆盖不到打开态抽屉；该分支在
 * 单测覆盖（见 docs/parity/AppShell.md）。移动 sideNav-only 的自动顶栏 + 正式
 * MobileNavToggle 的 SSR DOM 已纳入 fixtures：官方此处输出的 `aria-controls` 指向
 * 未挂载抽屉（悬空 id 引用），`normalize.mjs` 现按文档出现顺序把悬空引用归一化为
 * `#ref-N`，React `_R_*` 与 Vue `v-*` 形态因此可比。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Main'}},
  {
    name: 'topnav-sidenav-banner',
    props: {topNav: 'Top', sideNav: 'Side', banner: 'Banner'},
    slots: {default: 'Main'},
  },
  {name: 'topnav-only', props: {topNav: 'Top'}, slots: {default: 'Main'}},
  {name: 'sidenav-only', props: {sideNav: 'Side'}, slots: {default: 'Main'}},
  {name: 'banner-only', props: {banner: 'Banner'}, slots: {default: 'Main'}},
  {
    name: 'variant-wash',
    props: {variant: 'wash', topNav: 'Top', sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'variant-surface',
    props: {variant: 'surface', topNav: 'Top', sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'variant-section',
    props: {variant: 'section', topNav: 'Top', sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'variant-section-auto',
    props: {variant: 'section', height: 'auto', topNav: 'Top', sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'height-auto',
    props: {height: 'auto', topNav: 'Top', sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'content-padding-4',
    props: {contentPadding: 4, sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'content-padding-0',
    props: {contentPadding: 0, sideNav: 'Side'},
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-topnav-banner',
    props: {
      topNav: 'Top',
      banner: 'Banner',
      mobileNav: {defaultIsMobile: true},
    },
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-topnav-sidenav',
    props: {
      topNav: 'Top',
      sideNav: 'Side',
      mobileNav: {defaultIsMobile: true},
    },
    slots: {default: 'Main'},
  },
  {
    // 移动 sideNav-only：自动顶栏（role=banner）+ 正式 MobileNavToggle，
    // toggle 的 aria-controls 指向未挂载抽屉（悬空引用）。
    name: 'mobile-sidenav-only',
    props: {
      sideNav: 'Side',
      mobileNav: {defaultIsMobile: true},
    },
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-no-nav',
    props: {mobileNav: {defaultIsMobile: true}},
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-nav-disabled',
    props: {
      topNav: 'Top',
      sideNav: 'Side',
      mobileNav: false,
    },
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-config-content',
    props: {
      topNav: 'Top',
      mobileNav: {defaultIsMobile: true, content: 'Drawer'},
    },
    slots: {default: 'Main'},
  },
  {
    name: 'mobile-nav-none-breakpoint',
    props: {
      topNav: 'Top',
      sideNav: 'Side',
      mobileNav: {breakpoint: 'none', defaultIsMobile: true},
    },
    slots: {default: 'Main'},
  },
] as const;
