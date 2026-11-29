# @syntrofic/theme-chocolate

官方 [`@astryxdesign/theme-chocolate@0.7.17`](https://www.npmjs.com/package/@astryxdesign/theme-chocolate) 主题资产的**逐字节 vendor**（MIT 许可）。
CSS/字体资产由 [`scripts/vendor-theme.mjs`](../../scripts/vendor-theme.mjs) 生成；`built`/dist 包装入口是 Vue 迁移版新增的发布层。

| 项 | 值 |
| --- | --- |
| 主题名 | `chocolate` |
| 显示名 | Chocolate |
| 官方描述 | Warm chocolate theme for Astryx - rich brown palette with Fraunces headings, Albert Sans body, and Lucide icons |
| 来源包 | `@astryxdesign/theme-chocolate@0.7.17` |
| 许可 | MIT（字体文件自带许可，随 `src/fonts/` vendor） |
| 颜色模式 | `light` / `dark` |
| 官方入口 | `./built`（Vue 数据主题对象 + 图标注册表）、`./theme.css`、`./fonts.css` |

## 文件（sha256 与官方完全一致）

| 文件 | 字节 | sha256 |
| --- | --- | --- |
| `src/theme.css` | 27546 | `30d22b67f8fd626f8da09c17bb138289eb234ddd1146c8e8f62d4decbdfb07cb` |
| `src/fonts.css` | 13218 | `1d1ce45766b9067aeaf392a2f96ac805be4169161175f073eb44ea2180fd6b42` |
| `src/fonts/` | 38 个文件 / 407055 字节 | 见 `packages/core/src/styles/VENDORED.json` |
| `src/index.ts` / `src/source.js` | 生成 | 主题元信息（name / displayName / colorModes / CSS 入口） |
| `src/built.js` / `src/icons.mjs` | 生成 | Vue 兼容 built 主题描述符与纯数据图标注册表 |

> vendor 采用**逐字节复制**（不添加任何头注释），因此上表 sha256 可直接与官方包对比；
> 重新运行 `node scripts/vendor-theme.mjs` 会逐文件复核 sha256。

## theme.css 概况

- 层顺序：`@layer reset, astryx-base, astryx-theme;`（4 个 layer 块，与官方一致）
- 主题作用域：`@scope ([data-astryx-theme="chocolate"])` → 容器需输出 `data-astryx-theme="chocolate"`
- CSS 变量定义：280 处（去重 199 个）
- 颜色模式：`html[data-theme="light|dark"]` + `prefers-color-scheme` 兜底（与官方一致）

## built 主题用法

```ts
import {Theme} from '@syntrofic/core/theme';
import {chocolateTheme} from '@syntrofic/theme-chocolate/built';
import '@syntrofic/theme-chocolate/theme.css';
```

`<Theme :theme="chocolateTheme">` 可直接消费该描述符；`__built` 会跳过运行时主题 CSS 注入，
主题视觉效果由上面的 `theme.css` 提供。

## 导入顺序

```bash
import '@syntrofic/core/reset.css';          // @layer reset
import '@syntrofic/core/astryx.css';         // @layer astryx-base（基础令牌 + 组件样式）
import '@syntrofic/theme-chocolate/fonts.css';   // @font-face（需要官方字体时）
import '@syntrofic/theme-chocolate/theme.css';   // @layer astryx-theme（令牌 + 主题覆盖）
```

每个官方样式表自身注册 `@layer reset, astryx-base, astryx-theme;`，因此导入顺序不影响优先级；
消费者的无层 CSS 永远胜过所有 Astryx layer。详情见 [`packages/core/src/styles/README.md`](../../packages/core/src/styles/README.md)。

## 结构说明

- `src/theme.css`：官方 `dist/theme.css` 逐字节副本（令牌定义 + 组件主题覆盖）。
- `src/fonts.css`：官方 `fonts.css` 逐字节副本，`url('./fonts/...')` 指向本包字体。
- `src/fonts/*`：官方 `fonts/` 目录逐字节副本（woff2 与许可文件），保证 `fonts.css` 可直接使用。
- `src/index.ts` / `src/source.js`：导出主题元信息；发布包 `.` 入口解析到 `dist/source.mjs`。
- `src/built.js`：官方 `dist/chocolate.js` 的 Vue 等价物。它携带完整 `__built` 主题描述符
  （tokens、components、onDark/onLight、adaptations、axes），并通过 `src/icons.mjs` 的纯数据
  IconGlyph 注册表替代官方 React/lucide JSX；视觉令牌与覆盖仍由同名 `theme.css` 提供。
- `src/built.d.ts`： built 入口类型；上游有组件 variant augmentation 的主题也在此声明
  （例如 neutral 的 Badge `gray`、ProgressBar `disabled`）。
- `build.mjs`：把上述运行时代码、d.ts 与 `theme.css` 复制到 `dist/`；发布包是 0.7.17、非 private，
  `./built` 解析到 `dist/chocolate.js`，`./theme.css` 解析到 `dist/theme.css`。

## 幂等重建

```bash
# .tools/node 缺失时先运行：bash scripts/setup-node.sh
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
export PNPM=/Users/fengyuchen/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs

node scripts/setup-reference.mjs    # 安装/复核 .reference 官方包（已就位则跳过）
node scripts/vendor-theme.mjs       # 重新 vendor（幂等，未变化的文件不重写）
node scripts/vendor-theme.mjs --check  # 只校验 sha256，不写入；有差异 exit 1
```
