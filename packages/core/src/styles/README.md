# packages/core/src/styles — 基础 CSS（官方逐字节 vendor）

本目录存放从官方 `@astryxdesign/core@0.7.17` vendor 的基础样式，由
[`scripts/vendor-theme.mjs`](../../../scripts/vendor-theme.mjs) 生成，**请勿手工编辑**。

| 文件 | 来源 | 版本 | 字节 | sha256 |
| --- | --- | --- | --- | --- |
| `reset.css` | `@astryxdesign/core/src/reset.css` | 0.7.17 | 11928 | `67b522022e4d8cb144f8541b65f900db22712ff63fedf9b127861bcf1bbae232` |
| `README.md` | 本文件（生成） | — | — | — |
| `VENDORED.json` | 全部 vendor 文件清单（含每套主题与字体） | — | — | — |

> 官方 `@astryxdesign/core@0.7.17` **不提供** `fonts.css`：字体定义由各主题包提供，
> 已 vendor 到 `packages/theme-<slug>/src/fonts.css`（字体文件在其同目录 `fonts/`）。

## 级联层顺序（与官方一致，ADR-3）

```text
reset → astryx-base → astryx-theme
```

| 层 | 分发入口 | 文件 | 内容 |
| --- | --- | --- | --- |
| `reset` | `@syntrofic/core/reset.css` | 本目录 `reset.css` | 元素默认值 reset（`:where()` 零特异度） |
| `astryx-base` | `@syntrofic/core/styles.css` | `packages/core/src/styles/component-styles.css`（后续组件波次构建产出，本任务不生成） | 组件样式（SFC `<style>` 构建结果） |
| `astryx-theme` | `@syntrofic/theme-<slug>/theme.css` | `packages/theme-<slug>/src/theme.css` | 令牌定义 + `.astryx-*[data-*]` 主题覆盖 |

每个官方样式表**自己注册层顺序**（`@layer reset, astryx-base, astryx-theme;`），因此导入顺序
不影响优先级；**消费者的无层（unlayered）CSS 永远胜过所有 Astryx layer**。组件 SFC 的 `<style>`
必须包在 `@layer astryx-base { ... }` 内，选择器从 `.astryx-<name>` 起（02-porting-conventions §3）。

## 导入顺序（应用入口）

```bash
// 1) reset — @layer reset
import '@syntrofic/core/reset.css';
// 2) 组件样式 — @layer astryx-base
import '@syntrofic/core/styles.css';
// 3) 主题 — @layer astryx-theme（以 neutral 为例；需要官方字体时先导入 fonts.css）
import '@syntrofic/theme-neutral/fonts.css';
import '@syntrofic/theme-neutral/theme.css';
```

## 主题作用域

官方 `theme.css` 用 `@scope ([data-astryx-theme="<slug>"]) to ([data-astryx-theme])` 限定令牌与覆盖
的作用域，颜色模式通过 `html[data-theme="light"|"dark"]` 切换（`prefers-color-scheme` 兜底）。
Vue 版 `Theme` 组件需要在容器上输出 `data-astryx-theme="<slug>"`，否则主题不生效。

## 来源与许可

- `@astryxdesign/core@0.7.17` — MIT（`reset.css` 首行保留官方版权声明）。
- `@astryxdesign/theme-<slug>@0.7.17` — MIT（每套主题的字体文件随包自带许可，见 `src/fonts/*.LICENSE.txt`）。
- 复制过程**不做任何改写**：逐字节 vendor，不添加头注释，sha256 与官方完全一致；来源/版本/许可记录在
  `packages/theme-<slug>/README.md` 与本目录 `VENDORED.json`。

## 幂等重建

```bash
# .tools/node 缺失时先运行：bash scripts/setup-node.sh
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
export PNPM=/Users/fengyuchen/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs

node scripts/setup-reference.mjs       # 安装官方包到 .reference（已就位则跳过）
node scripts/vendor-theme.mjs          # vendor reset.css + 7 套主题（重复执行结果稳定）
node scripts/vendor-theme.mjs --check  # 只校验，不写入；有缺失/差异时 exit 1
```

`VENDORED.json` 是机器可读的全部 vendor 文件清单（路径、来源、sha256、字节数、主题变量统计），
可直接用于 CI 或 parity 脚本复核。
