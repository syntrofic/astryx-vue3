/**
 * 官网 Themes 页数据：7 套官方发行主题（CSS 已逐字节 vendor 进 packages/theme-*）。
 *
 * 每套主题的 theme.css 选择器是 `@scope ([data-astryx-theme="<slug>"])`，
 * 因此页面里只需要让 `<Theme :theme="{name, __built:true}">` 输出对应 slug，
 * 主题覆盖就会生效（与官方站点用法一致）。
 *
 * 包的子路径没有在 playground 的 vite alias 里注册（只有 core 与 theme-neutral），
 * 所以这里用相对路径 import 各 theme 包的 CSS 与元信息 —— 不新增依赖、不改共享文件。
 */
import '@syntrofic/theme-neutral/theme.css';
import '../../../../../packages/theme-butter/src/theme.css';
import '../../../../../packages/theme-butter/src/fonts.css';
import '../../../../../packages/theme-chocolate/src/theme.css';
import '../../../../../packages/theme-chocolate/src/fonts.css';
import '../../../../../packages/theme-matcha/src/theme.css';
import '../../../../../packages/theme-matcha/src/fonts.css';
import '../../../../../packages/theme-stone/src/theme.css';
import '../../../../../packages/theme-stone/src/fonts.css';
import '../../../../../packages/theme-gothic/src/theme.css';
import '../../../../../packages/theme-gothic/src/fonts.css';
import '../../../../../packages/theme-y2k/src/theme.css';
import '../../../../../packages/theme-y2k/src/fonts.css';

import {
  themeColorModes as neutralModes,
  themeDescription as neutralDescription,
  themeDisplayName as neutralDisplayName,
  themeName as neutralName,
} from '../../../../../packages/theme-neutral/src/index.ts';
import {
  themeColorModes as butterModes,
  themeDescription as butterDescription,
  themeDisplayName as butterDisplayName,
  themeName as butterName,
} from '../../../../../packages/theme-butter/src/index.ts';
import {
  themeColorModes as chocolateModes,
  themeDescription as chocolateDescription,
  themeDisplayName as chocolateDisplayName,
  themeName as chocolateName,
} from '../../../../../packages/theme-chocolate/src/index.ts';
import {
  themeColorModes as matchaModes,
  themeDescription as matchaDescription,
  themeDisplayName as matchaDisplayName,
  themeName as matchaName,
} from '../../../../../packages/theme-matcha/src/index.ts';
import {
  themeColorModes as stoneModes,
  themeDescription as stoneDescription,
  themeDisplayName as stoneDisplayName,
  themeName as stoneName,
} from '../../../../../packages/theme-stone/src/index.ts';
import {
  themeColorModes as gothicModes,
  themeDescription as gothicDescription,
  themeDisplayName as gothicDisplayName,
  themeName as gothicName,
} from '../../../../../packages/theme-gothic/src/index.ts';
import {
  themeColorModes as y2kModes,
  themeDescription as y2kDescription,
  themeDisplayName as y2kDisplayName,
  themeName as y2kName,
} from '../../../../../packages/theme-y2k/src/index.ts';

export interface SiteTheme {
  name: string;
  displayName: string;
  description: string;
  colorModes: readonly string[];
  /** 主题卡片预览用的背景/前景色（取自官方主题展示） */
  swatch: string;
  swatchFg: string;
}

export const SITE_THEMES: SiteTheme[] = [
  {
    name: neutralName,
    displayName: neutralDisplayName,
    description: neutralDescription,
    colorModes: neutralModes,
    swatch: '#f3efe7',
    swatchFg: '#1c1a17',
  },
  {
    name: butterName,
    displayName: butterDisplayName,
    description: butterDescription,
    colorModes: butterModes,
    swatch: '#fbe7a2',
    swatchFg: '#4a3410',
  },
  {
    name: chocolateName,
    displayName: chocolateDisplayName,
    description: chocolateDescription,
    colorModes: chocolateModes,
    swatch: '#4a2c1d',
    swatchFg: '#f7e6d6',
  },
  {
    name: matchaName,
    displayName: matchaDisplayName,
    description: matchaDescription,
    colorModes: matchaModes,
    swatch: '#d8e8c8',
    swatchFg: '#24401a',
  },
  {
    name: stoneName,
    displayName: stoneDisplayName,
    description: stoneDescription,
    colorModes: stoneModes,
    swatch: '#d9d9d6',
    swatchFg: '#2c2c2a',
  },
  {
    name: gothicName,
    displayName: gothicDisplayName,
    description: gothicDescription,
    colorModes: gothicModes,
    swatch: '#1a1a1f',
    swatchFg: '#efe9df',
  },
  {
    name: y2kName,
    displayName: y2kDisplayName,
    description: y2kDescription,
    colorModes: y2kModes,
    swatch: '#cfe8ff',
    swatchFg: '#1d2b6b',
  },
];
