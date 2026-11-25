# parity 工具链（L2 DOM 结构级 + L3 样式声明级 + L5 视觉回归）

> 对应 [docs/06-verification.md](../../docs/06-verification.md) 的三层校验。
> 目的：让 174 个组件的移植**可自动验收**——同一份 fixtures，官方 React 版与 Vue 版
> 归一化后 DOM 必须相同（L2）；官方 StyleX 声明集与我们的 SFC CSS 声明集必须一致（L3）；
> 浏览器实际绘制结果必须逐像素一致（L5）。三层是互补关系：L2 管结构、L3 管声明、
> L5 管「渲染后的真实像素」，L5 是唯一能发现「选择器写错 / CSS 变量没接上 / 层叠与继承
> 差异」的一层。

```
scripts/parity/
  normalize.mjs         HTML → 归一化树；类名/style/属性/空白/注释归一化；树 diff
  normalize.test.mjs    归一化规则的 vitest 回归用例
  parity-dom.mjs        L2：React SSR vs Vue SSR（vite ssrLoadModule + react-dom/server）
  parity-css.mjs        L3：官方 StyleX 声明集 vs Vue SFC <style> 声明集
  parity-visual.mjs     L5 首帧：Playwright 截图 + 逐像素 diff（官方 React SSR vs Vue SSR，同一主题）
  parity-visual-states.mjs  L5 交互态：hover / focus-visible / active / disabled / open（同交互脚本、同帧）
  stylex-spec.mjs       官方 TSX 源码 → stylex.create 声明集合（docs/specs/css 缺失时的 fallback）
  run-all.mjs           串行跑 L2 + L3 并汇总（L5 需显式调用，见 §5）
  README.md             本文件
```

## 0. 环境要求（重要）

本仓库的 parity 工具会启动 **vite**（其原生 rolldown binding 是 ad-hoc 签名的 Mach-O）。
DSH 自带的 node 是 Developer ID + hardened runtime 签名的，macOS 的 library validation 会拒绝加载
这类原生模块（`different Team IDs`），导致 vite/vitest 直接启动失败。

因此**必须**使用仓库内 ad-hoc 重签过的 node（`.tools/node/bin/node`，见 `scripts/setup-node.sh`）：

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
export PNPM=/Users/fengyuchen/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs
node -v   # v24.x（来自 .tools）

node scripts/parity/parity-dom.mjs AspectRatio
node scripts/parity/parity-css.mjs AspectRatio
node scripts/parity/run-all.mjs AspectRatio
# 或：node $PNPM parity:dom -- AspectRatio
```

`.tools/node` 丢失时：`bash scripts/setup-node.sh`（脚本会复制 DSH node 并用
`com.apple.security.cs.disable-library-validation` + `allow-unsigned-executable-memory`
entitlement 做 ad-hoc 重签）。

官方 React 侧依赖 `.reference/node_modules`（`react@19.3.1` / `react-dom@19.3.1` /
`@astryxdesign/core@0.7.17`，见 `pnpm run setup:reference`）。parity-dom 用
`createRequire(.reference/package.json)` 解析官方包，与根依赖隔离。

L5（`parity-visual.mjs`）额外需要根 devDependency `playwright` 与 Chromium：

```bash
node_modules/.bin/playwright install chromium   # 只需一次（Lead 统一维护依赖）
node -e "import('playwright').then(()=>console.log('ok'))"
```

缺 `playwright` 时脚本以退出码 2 给出安装提示，不会尝试自行安装。

## 1. 命令与过滤

```bash
node scripts/parity/parity-dom.mjs                    # 全量（所有带 fixtures 的组件）
node scripts/parity/parity-dom.mjs AspectRatio        # 指定组件（可多个）
node scripts/parity/parity-dom.mjs AspectRatio --verbose   # 打印归一化树
node scripts/parity/parity-css.mjs                    # 全量（所有带 .vue 的组件）
node scripts/parity/parity-css.mjs AspectRatio --verbose
node scripts/parity/run-all.mjs AspectRatio           # 串行 L2 + L3
node scripts/parity/parity-visual.mjs AspectRatio     # L5（另见 §5）
```

退出码：`0` 全部通过；`1` 存在 ❌；`2` harness 失败（依赖缺失、vite 启动失败、fixtures 无法加载等）。
CI 只需要判断非 0。

## 2. fixtures 契约（`<Name>.fixtures.ts`）

parity-dom 的输入，React 官方版与 Vue 版**加载同一份**：

```ts
export const fixtures: readonly AspectRatioFixture[] = [
  {
    name: 'default',
    props: {ratio: 16 / 9},                    // 组件 props，必须可 JSON 序列化
    slots: {default: '16:9'},                  // 文本插槽 = 文本节点
  },
  {
    name: 'fit-cover',
    props: {ratio: 16 / 9, fit: 'cover'},
    slots: {default: {tag: 'img', attrs: {src: '/x.jpg', alt: 'x'}}}, // 元素 schema
  },
];
```

规则：

- `fixtures` 必须是**数组**，每项 `{name, props, slots?}`；`name` 用于失败定位。
- `props` 必须可 JSON 序列化：禁止函数、StyleX 对象（`stylex.create()` 结果）、`Date` 等。
- `slots.default` 可以是 `'文本'`、元素 schema `{tag, attrs?, slots?}`、或它们的数组。
  harness 在 React 侧转 `createElement`、Vue 侧转 `h()`，保证两侧 DOM 同源。
- **不支持 `xstyle`**（StyleX 对象无法 JSON 序列化，且其原子类与我们的内联样式无法在 DOM 层等价比较）；
  `xstyle` 行为请在组件 `*.test.ts` 里单测。fixture 里出现 `xstyle` 会直接报错。
- props 用官方 React 命名（`className` 等）；harness 在 Vue 侧自动映射 `className → class`。
- 覆盖要求（契约 §7）：每个枚举值至少一例；每个条件渲染分支至少一例。
- **悬空生成 id 不再需要排除**：关闭态 Layer/Popover 让 trigger 的 `aria-controls`/
  `aria-describedby` 指向未渲染 id 的分支，只要其余 DOM 一致就能进 fixtures（见 §3）；
  若仍报 ❌，应先判断是真实实现差异还是归一化缺口，**不要**为了消错改 fixtures/normalize。
- 插槽里放 `<img>` 会触发 React 19 SSR 的自动资源预加载 `<link rel="preload">`——归一化时已忽略，
  这是已知的框架差异，不是组件差异。

## 3. L2 归一化规则（`normalize.mjs`）

两侧 HTML 都用 jsdom 解析成归一化树后逐节点比较，比较内容：

| 内容 | 规则 |
| --- | --- |
| 标签层级/顺序 | 必须完全一致（不允许增加/减少包裹元素） |
| 文本 | 折叠连续空白、去首尾空白；纯空白文本节点丢弃 |
| 属性 | 全部属性参与比较（`data-*`、`aria-*`、`role`、`disabled`、`tabindex`、`src`…），按属性名排序 |
| class | 丢弃官方 StyleX 原子类 `/^x[0-9a-z]+$/`、我们的内部 BEM 类 `astryx-<name>__*` 与 `astryx-<name>--*`；保留基础稳定类 `.astryx-<name>` 与调用方普通类；排序去重 |
| style | 解析为声明集：自定义属性**忽略变量名差异、保留存在性/数量/值**（按值排序后记作 `--custom-0…`）；普通声明按属性名排序，值做等价归一化 |
| 注释 | 全部忽略（React `<!-- -->`、Vue `<!--[-->` 片段标记） |
| React 预加载 | 忽略 React 19 SSR 注入的 `<link rel="preload">` |
| 生成 id | 只对**已知生成形态**做顺序归一化：`_R_[0-9A-Za-z]+`（React 19 `useId`：`_R_0_`/`_R_0H1_`/`_R_2ddH1_`）与 `v-[0-9]+`（Vue `useId`）→ 按文档顺序记作 `id-0`、`id-1`…；语义前缀里的生成段也替换（`astryx-hint-_R_0_` ≡ `astryx-hint-v-0` → `astryx-hint-id-0`）。**其它 id 保持字面值严格比较** |
| 引用型属性 | `aria-labelledby/describedby/controls/owns/activedescendant/details/errormessage/flowto`、`for/form/list/headers`、`popovertarget`、`href="#…"`：指向已存在 id 时用同一张 id 映射；**悬空引用**（目标不在文档内，典型是关闭态 Layer 的 id）按文档出现顺序记作 `#ref-0`、`#ref-1`…（同 token 复用编号，两侧独立计数） |

id / 引用的归一化细节（`normalize.mjs` 的 `collectIdMap` / `createReferenceNormalizer`）：

- **为什么需要**：React 19 `useId()` 产出 `_R_0_`（嵌套组件还可能是 `_R_0H1_`/`_R_2ddH1_`），
  Vue `useId()` 产出 `v-0`；这是框架产物、不是组件契约，字面值不可比。
- **已存在 id**：文档顺序扫描 `id` 属性，把识别到的生成段映射为 `id-N`；引用型属性的 token
  按同一张表解析。因此「有 id / 有几个 id / 引用是否指向存在的元素」仍然参与比较。
- **悬空引用**：引用 token 在文档中找不到对应 `id` 时（例如 popover/tooltip 关闭态只渲染
  `<template>` 哨兵，trigger 的 `aria-controls`/`aria-describedby` 指向未挂载的层 id），
  按**文档出现顺序**（元素先序；同一元素内属性名排序）映射为 `#ref-N`。两侧计数器独立，
  所以 React 的第一个悬空引用与 Vue 的第一个悬空引用都归一化为 `#ref-0`。
- **严格边界**：不匹配生成形态的 id（调用方 `id="email"`、`aria-labelledby` 指向的显式 id）
  保持字面值——两侧拼写不同会报 ❌；引用 token 数量、所在属性/节点、以及「已存在 id 与悬空
  token 的相对位置」仍参与比较（例如一侧 `known unknown`、另一侧 `unknown known` 会报差异，
  见 `normalize.test.mjs` 的「顺序敏感性」用例）。
- **残留盲区**：悬空引用只保留「第几个/是否同一 token」的结构信息；若两侧悬空目标在完全相同
  的位置且数量一致，其字面值差异不会被发现（悬空目标本来就不存在，无法可靠配对语义）。

值等价归一化（DOM 与 L3 共用 `normalizeCssValue`）：`8` ≡ `8px`、`0` ≡ `0px`、引号/空白差异；
无单位属性（`flex-shrink`、`aspect-ratio`…）不补 `px`；自定义属性保留单位语义（`--x:0` ≠ `--x:0px`）。

diff 输出**首个差异路径**，例如：

```
    ❌ fit-cover
       首个差异位置: root > child[0] > child[1]@data-astryx-aspect-ratio-override (attribute)
       react(官方): "cover"
       vue(我们)  : (absent)
```

## 4. L3 判定规则（`parity-css.mjs`）

数据源优先级：

1. **`docs/specs/css/<Name>.json`**（由 `scripts/extract-css-specs.mjs`（W0-2）生成，Lead 维护；
   format `syntrofic/css-spec@1`）。parity-css 只**读取**，不写 spec（避免覆盖生成器产物）。
   优先消费其中的顶层 `styleKeys` 便捷视图（每个 style key → 声明集合；动态值记
   `{"unresolved": true, "expression": "ratio"}`）。没有 `styleKeys` 时回退解析 `scopes`。
2. 缺失时**即时从官方源码提取**（`stylex-spec.mjs` 解析 `.reference/.../src/<Name>/` 下所有
   `.ts/.tsx` 的 `stylex.create`），输出标注 `spec: live-extract`。这是工具链的兜底，
   不替代 spec：令牌表达式/共享模块这类只能由 gen:css-specs 解析。

> 任务书的 `docs/specs/css/*.json` 现由 W0-2 的 `scripts/extract-css-specs.mjs` 产出（174 个组件 +
> `tokens.json`/`utils.json`/`theme.json` 等共享模块 spec）；spec 缺失时 fallback 仍保证可运行。

判定（对齐 docs/06）：

| 情况 | 结果 |
| --- | --- |
| 官方有、我们的 CSS 没有该属性 | ❌ 缺少属性 |
| 我们有、官方 StyleX 没有该属性 | ❌ 多余属性 |
| 两边都有、值不等价 | ⚠️（需在 `docs/parity/<Name>.md` 解释） |
| 官方动态样式值（如 `ratio: (ratio) => ({aspectRatio: ratio})`）对应我们的 `var(--astryx-*)` | ⚠️（ADR-4 已批准模式，报告里自动标注原因） |
| 官方有、我们的 CSS 也有，但声明只出现在**任何 `.vue` 模板都不会渲染**的选择器里 | ⚠️ 声明面占位（无实现）→ 必须按 §4.3 登记 n/a 或修实现 |
| 完全一致 | ✅ |

契约检查（同一次运行内）：

- `<style scoped>` → ❌（契约 §3.3 要求非 scoped）；
- 样式未包在 `@layer astryx-base` → ❌（ADR-3 / §3.3）；
- 我们用了 `!important` 而官方源码没有 → ⚠️（§3.9）；
- `parity-css.config.json` 非法（schema/未命中 key）→ 登记提示（未命中）或 ❌ 契约（非法 schema）。

### 4.1 spec JSON schema（`syntrofic/css-spec@1`）

实际由 W0-2 生成的 spec 结构（节选；parity-css 主要消费 `styleKeys`）：

```jsonc
{
  "format": "syntrofic/css-spec@1",
  "component": "AspectRatio",
  "sources": ["src/AspectRatio/AspectRatio.tsx", "src/AspectRatio/index.ts"],
  "importedStyleModules": [
    {"module": "src/utils/themeProps.ts", "names": ["themeProps"], "spec": "utils.json"}
  ],
  "scopes": [ /* 每个 stylex.create 变量一组：styles / selectors / media / dynamic / keyframes */ ],
  "styleKeys": {
    // 便捷视图：每个 style key → 声明集合（parity-css 优先用这个）
    "container": {"file": "…", "group": "styles", "declarations": {"position": "relative"}},
    "ratio": {
      "group": "dynamicStyles",
      "dynamic": true,
      "params": ["ratio"],
      "declarations": {"aspect-ratio": {"unresolved": true, "expression": "ratio"}}
    }
  }
}
```

- `declarations` 值：字符串/数字（归一化后比较），或
  `{"unresolved": true, "expression": "ratio"}`（源码层无法求值的动态值/令牌表达式 → ⚠️）。
- parity-css 也兼容「每个 key 带 `selector`」的 spec：selector 存在时先按选择器定位我们的
  规则再比较（selector 是 advisory：未匹配时降级为聚合声明集比较并标 ⚠️——内部结构类名
  不承诺与 spec 一致）。
- `stylex-spec.mjs` 的 fallback 输出与 `styleKeys` 形状等价（不含 selector）。

### 4.2 覆盖状态（避免把「无样式/共享样式」误判为 ❌）

| 状态 | 触发条件 | 是否失败 |
| --- | --- | --- |
| ✅ 声明级比较 | spec/fallback 能给出 style key | 按 §4 判定 |
| ✅ n/a 无自有样式 | 官方无 StyleX 声明 **且** 我们的 `<style>` 也无声明（薄包装组件，如 HStack/VStack） | 否 |
| ⚠️ 覆盖不足 | spec 无本地 `styleKeys`，样式来自 `importedStyleModules`（如 Heading 复用 Text 的 `.stylex.ts`）；L3 无法把声明归属到本组件 | 否（需在 parity 文档登记，建议 gen:css-specs 展开到使用点） |
| ❌ 多余声明 | 官方无样式、我们的 `<style>` 有声明 | 是 |

另有两条「不算多余」的规则：

- 官方 `importedStyleModules`（共享 `.stylex.ts`）里的属性名允许出现在我们的 SFC 中
  （Vue 无法像 StyleX 那样跨模块复用原子类，只能在组件 CSS 里内联）；
- 组件没有 `<style>` 块时跳过 `@layer`/scoped 契约检查（无声明可检查）。

## 5. L5 视觉回归（`parity-visual.mjs`）

L2/L3 都证明不了「浏览器实际画出来是不是一样」——选择器写错但声明齐全（L3 漏）、
自定义变量名换了但 L2 把它归一化掉（L2 漏）、层叠/继承/@scope/@layer 求值差异（两者都漏），
只有真实渲染 + 逐像素比较能发现。L5 就是这一层。

### 5.1 原理：两侧 SSR + 各自的样式表 + 同一份主题

不依赖网络与官方 Storybook，两侧都**当场 SSR 渲染**成静态 HTML（与 parity-dom 相同的
fixtures / slot 解释器 / props 映射），再各自套上自己的样式表，在同一 Chromium 里截图比较：

| 侧 | 渲染 | 注入的 CSS |
| --- | --- | --- |
| 官方 React | `react-dom/server.renderToStaticMarkup` | `.reference` 的 `core/src/reset.css` + `core/dist/astryx.css`（全部编译后 StyleX）+ **官方运行时注入样式**（见下）+ `theme-neutral/dist/theme.css` + `fonts.css` |
| Vue | `@vue/server-renderer.renderToString` | 我们的 `reset.css` + `tokens.css`（= astryx.css 的 `:root`/`@property`）+ **全部组件样式**（`src/components/**` 与 `src/theme/*.vue` 的 SFC `<style>` + `index.ts` import 的独立 CSS，如 `Layout/layout.css`、`Card/container.css`）+ **同一份** `theme-neutral/dist/theme.css` + `fonts.css` |

**官方运行时注入样式**：有一部分官方 CSS 不在 `dist/astryx.css` 里，而是组件在**客户端 mount 时**
用 `document.createElement('style')` 注入（目前已知：`CodeBlock/highlightStyles.ts` 的
`.astryx-token-*` 语法高亮颜色 + `::highlight()` 规则）。L5 的 React 侧只做 SSR、不执行 JS，
不补这一步会让官方截图缺这些规则（实测 CodeBlock 高亮 fixtures 假差异 2–6%）。
harness 用 jsdom 造最小 document 调官方 dist 的 `ensure*Styles()`，把注入的 CSS **只补到 React 侧**
（`REACT_RUNTIME_STYLE_MODULES`；Vue 侧继续用自己的静态等价规则，否则会掩盖两侧声明差异）。
新增此类官方运行时样式时往该数组加编译产物路径即可。

两侧 html 主题属性、`#theme` 继承面（官方 Theme wrapper 的 `display:contents` + 字体/字号/
行高/颜色）、800px 舞台、视口（1280×1200 / DPR=1）、字体（主题 Figtree woff2，同源）完全一致，
因此像素差异只可能来自组件实现本身。

截图：`element` 外接矩形（跳过 `<template>` 等无盒子节点）作为 clip；
`animations:'disabled'`、`caret:'hide'`，等待 `document.fonts.ready` 与图片就绪；
fixtures 里的 `<img>` 请求统一替换为 1×1 占位 PNG（两侧一致）。

diff：PNG 交给浏览器 canvas 解码（**零新增依赖**），RGBA 任一通道差 > `channel`（默认 8）
记为差异像素；差异像素占比 ≤ `threshold`（默认 0.1%）且尺寸一致判通过。差异像素再按
`Δ > strong-delta`（默认 32）分「强差异（真差异）/软差异（抗锯齿噪声）」，并输出差异图
（软=橙、强=红）。尺寸不同直接 ❌（布局真差异）。

### 5.2 命令

```bash
# 跑指定组件（组件名 = <Name>.fixtures.ts 的名字；支持 `--` 分隔写法）
node scripts/parity/parity-visual.mjs Text Button Card
node scripts/parity/parity-visual.mjs -- Text Button

# 全量（所有带 fixtures 的组件；当前 176 个）
node scripts/parity/parity-visual.mjs

# 列可跑组件 / 帮助
node scripts/parity/parity-visual.mjs --list
node scripts/parity/parity-visual.mjs --help

# 更新基线（把当前通过校验的 Vue 截图写成 docs/visual/baselines/）
node scripts/parity/parity-visual.mjs Text Button --update
node scripts/parity/parity-visual.mjs Text --update --force   # 校验失败项也写（谨慎）

# 调阈值 / 看逐 fixture 明细
node scripts/parity/parity-visual.mjs Text --threshold=0.2 --channel=12 --verbose
```

退出码：`0` 全部通过；`1` 存在 ❌；`2` harness 失败（缺 playwright / Chromium / 参考包 /
样式装配失败）。`--update` 不改变判定语义（仍按阈值报 ✅/❌），只是额外写基线。

### 5.3 输出

- `docs/visual/report.md` — 运行环境、摘要表、逐组件逐 fixture 明细（尺寸/差异率/强软差异像素/
  最大差异区域/归因/基线漂移/证据链接）、差异归因统计、容差建议、限制与后续建议。
- `docs/visual/report.json` — 机器可读结果（`format: syntrofic/parity-visual@2`）。
- `docs/visual/artifacts/<Component>/<fixture>.{react,vue,diff}.png` — **仅差异项**的三张证据图。
- `docs/visual/baselines/<Component>/<fixture>.png` — `--update` 生成的「已接受 Vue 状态」基线。

**组件级结果口径（2026-11-25 收口，report.md / report.json / 控制台三者共用）**：

| 状态 | 触发 | 报告判定 | 计入「通过组件」 | 退出码 |
| --- | --- | --- | --- | --- |
| `pass` | 全部 fixture ✅/➖，至少一条 ✅ | ✅ 通过 | 是 | 0 |
| `skip` | 全部 fixture ➖（无可截图内容，如 Table 子部件/Provider） | ➖ 跳过 | 是（历史口径：无 ❌ 即可） | 0 |
| `na` | 官方无对应 React 组件导出（Chat / Indicator / Layer 等）**或** fixtures 为空 | ➖ 跳过（n/a） | **否**（也不进「未通过」列表） | 0 |
| `fail` | 任一 fixture ❌（尺寸不同 / 超阈值 / 渲染异常） | ❌ 未通过 | 否 | 1 |
| `error` | Vue 模块或 fixtures **真的加载失败**（语法/导入/SSR 错误） | ❌ 未通过（加载失败） | 否 | 1 |

- n/a 是**合法跳过**，不是失败：摘要行显示 `（跳过 n/a：Chat, Indicator, Layer）`，
  并在摘要下方单列 skipped 组件名单；这些组件不再以 `❌ 未通过`/`fixtures: undefined` 出现在表里。
- `report.json` 的 `summary` 字段区分语义：`summary.fixtures` 是 fixtures 的
  `total/passed/failed/skipped` 计数；`summary.components` 的 `failed`（有 ❌）、
  `skipped`（n/a 组件名）、`errored`（加载失败组件名）是**三个独立数组**；
  `skippedAllFixtures` 单列「全部 fixture 均 ➖」的组件（它们仍计入 `passed` 口径，便于核对）。
- 判定阈值与 `--update` 语义不受该口径影响：n/a 组件没有 fixture，不产生基线/截图。

基线语义：一致性判定**始终**以当场渲染的官方 React 截图为基准；基线只用于检测「Vue 实现
自身随时间漂移」。默认运行时若基线存在，会额外报告 `基线漂移` 列（信息项，不改变 ✅/❌）。
基线对 Chromium 版本/系统字体/DPR 敏感，升级浏览器后应重新 `--update`。

### 5.4 判定与阈值建议

| 阈值 | 默认 | 含义 |
| --- | --- | --- |
| `--channel` | 8 | 单像素 RGBA 最大通道差 > 8 才算差异像素（吸收 8-bit 量化抖动） |
| `--threshold` | 0.1% | 差异像素占比上限（同尺寸前提下） |
| `--strong-delta` | 32 | 强/软差异分界；只有软差异时报告建议按抗锯齿噪声复核 |

实测噪声地板为 **0**：同一 Chromium + 同一字体 + 两套等价 CSS 下，正确移植的组件截图逐像素
完全相同（本次 18 个组件 / 464 条 fixtures 全部 `0.000%`）。因此默认阈值不是"放水"，
而是给不同渲染批次留的极小余量：**建议保持 `channel=8` / `threshold=0.1%`**。
若某条差异只集中在文字边缘 1px 且 `maxΔ ≤ 32`，按抗锯齿噪声处理；出现红色（强差异）
或尺寸不同，按真差异排查。真正确认的偏差应写进 `docs/parity/<Name>.md`，**不要**靠提高
全局阈值掩盖。

### 5.5 已知限制

- **只覆盖 SSR 首帧 / 静态 DOM**：不做 hydration，不模拟 hover/focus/click/键盘/滚动/动画结束态。
  浮层类组件（Tooltip/Popover/Dialog/Menu…）只比较首帧触发器；气泡/遮罩/弹出内容不在覆盖内
  —— 交互态维度由 **§5.8 `parity-visual-states.mjs`** 覆盖（本脚本不冒充覆盖）。
- **组件样式按 SFC `<style>` 原文 + `index.ts` import 的独立 CSS 装配**（等价 Vite 构建的
  `styles.css`）；SFC 扫描范围是 `src/components/**` **和 `src/theme`**（`Theme.vue` /
  `MediaTheme.vue` 的 `display:contents`/`color` 是 Overlay/Toast/Lightbox 等媒体上下文
  绘制的前提，早期漏扫会造成假差异）。出现 `<style scoped>` / `<style module>` / CSS
  `v-bind()` / 预处理器时脚本显式报错（退出码 2），不会静默给出错误结论。
- **图片内容不参与比较**：fixtures 的 `src`（如 `/a.png`）被替换为 1×1 占位图，只比较图片元素的
  尺寸/圆角/裁切等样式。
- **动态样式形态**（官方内联属性 vs CSS 变量，ADR-4）由 L2 负责；L5 只回答"看起来是否一样"。
- **官方运行时注入样式只覆盖已登记的模块**（见 §5.1）；未登记的按「官方 SSR 首帧」比较。
- 首个基线运行前没有「基线漂移」列；`--update` 默认只写通过项。
- **调试快照**：`PARITY_VISUAL_DEBUG=1`（或逗号分隔的组件名/fixture 名子串）会把每个 fixture 的
  React/Vue SSR HTML、`#stage` 子树逐元素的标签/类/属性/外接盒/关键计算样式/滚动尺寸
  dump 到 `docs/visual/.debug/<Component>__<fixture>.json`（不参与判定；定位「尺寸不同」这类
  L2/L3 看不出来的布局差异时非常有用）。

### 5.6 当前覆盖状态（2026-11-25 收口，Playwright 1.65.1 / Chromium 159）

- **全量 L5（最新）**：176 个带 fixtures 的组件、2422 条 fixtures →
  **✅ 2371 / ❌ 0 / ➖ 51**，**组件 173/176 通过**（0 个未通过；3 个 n/a 跳过：
  Chat / Indicator / Layer）。所有非 ➖ fixture 差异率均为 `0.000%`。
  报告：`docs/visual/report.md` / `report.json`（`format: syntrofic/parity-visual@2`）。
  - 51 条 ➖ = 两侧都不渲染 DOM 的合法 n/a（Icon 未注册图标、CheckIndicator 未选中、
    Chat 空态、Table 子部件等），不是失败；其中 9 个组件全部 fixture 为 ➖
    （`report.json` 的 `summary.components.skippedAllFixtures`）。
  - 3 个 n/a 组件（官方无对应 React 导出）：记 `➖ 跳过（n/a）`，不进「未通过」，见 §5.3 口径。
- **历史基线（2026-11-24）**：10 个代表组件（Text / Button / Card / Badge / Field / Table / Avatar /
  Stack / Icon / Tooltip）334 条 fixtures：✅ 332 / ❌ 0 / ➖ 2，差异率 `0.000%`；
  基线：`docs/visual/baselines/` 下 332 张 PNG（约 1.5MB）。
- **交互态基线（2026-11-25）**：`parity-visual-states.mjs` 的 10 个代表组件
  （Button / TextInput / CheckboxInput / Switch / Card / Table / Tooltip / DropdownMenu /
  Dialog / Badge）状态矩阵结果见 [docs/visual/report-states.md](../../docs/visual/report-states.md)；
  通过项差异率均为 `0.000%`，失败项全部对应 §5.8.6 登记的真差异/已知缺口。
- **修复历程**（快照归档：[docs/visual/archive/full-suite-2026-11-24.md](../../docs/visual/archive/full-suite-2026-11-24.md)）：
  首次全量 2403 条 fixtures 为 ✅ 2148 / ❌ 204 / ➖ 51（147/176 组件），29 个
  「L2/L3 通过但真实绘制不同」的组件按 `docs/02` §15 的覆盖方向/漏组合模式分波修复；
  2026-11-25 Wave 11 收口后为上述全绿状态。
  日常 CI 建议：先跑 10 个基线组件（约 30 秒），全量（约 5–8 分钟）作为夜间/发布前门禁。

### 5.7 与 CI / 根 package.json 的衔接

脚本自身不修改根 `package.json`。建议由 Lead 增加（二选一即可）：

```json
"parity:visual": "node scripts/parity/parity-visual.mjs",
"parity:visual:states": "node scripts/parity/parity-visual-states.mjs"
```

并可选地把 `parity:visual` / `parity:visual:states` 追加到 `parity` / `check` 链路（顺序：
typecheck → test → parity:css → parity:dom → parity:visual → parity:visual:states）。
基线文件（`docs/visual/baselines/`）建议入库；`docs/visual/artifacts/` 与
`docs/visual/artifacts-states/` 仅失败时产生、可按需入库或忽略。

### 5.8 L5 交互态（`parity-visual-states.mjs`）

首帧 L5 证明不了「交互之后画出来是不是一样」——hover / focus-visible / active 的伪类样式、
按下反馈、以及只在客户端挂载后存在的浮层（Tooltip 气泡、DropdownMenu 菜单、Dialog 模态 + 遮罩）
都不在首帧 DOM 里。`parity-visual-states.mjs` 补这一层，**不替代**首帧 L5。

**两侧可比性协议**（报告 §2 会复述）：

1. 同一份 `*.fixtures.ts` + 同一套 slot/props 解释器（与 L2 / 首帧 L5 共用）。
2. 所有状态（hover / focus-visible / active / open）都跑在**两侧客户端挂载页面**上：
   真实交互发生在 mount 之后，部分组件把状态接线在 `onMounted`（例如 CheckboxInput 的
   `data-astryx-indicator-scope` hover 通道只在挂载后写入），SSR 静态 DOM 上比较会产生实现无关的假差异。
   两侧用**同配置的 Vite build** 打包、同一组合方式注入页面；CSS / 主题 / 视口 / DPR / 字体 /
   locale / timezone 完全一致（1280×1200、DPR=1、neutral/light）。SSR 首帧一致性由 `parity-visual.mjs` 负责。
3. **交互计划单侧计算、双侧执行**：目标元素结构路径 + 屏幕坐标 + Tab 行为只在 React 侧计算一次，
   两侧使用**同一坐标、同一延迟、同一动画禁用策略**（`animations:'disabled'` + `caret:'hide'`，
   截图前等待两侧 transition 时长的较大值，封顶 700ms）。
4. **每一步都有可比性断言**（失败记 ❌ 并写明原因，不静默放过）：`elementFromPoint` 必须命中目标子树；
   Tab 后的 `activeElement` 身份（tag / 稳定类 / role / type / name）两侧一致且 `:focus-visible` 为真；
   打开态要求两侧在**同一超时**内都出现浮层。
5. **同一帧**：截图 clip = 两侧外接盒的**并集**（打开态再并上浮层；Dialog 取整视口以包含 `::backdrop`），
   元素位置/尺寸差异也会被逐像素抓到。
6. 判定与首帧完全一致：同尺寸 + 差异像素占比 ≤ 0.1%（通道差 > 8 记差异像素；> 32 记强差异）。**不放宽阈值**。

状态矩阵（列顺序固定）：

| 状态 | 施加的交互 |
| --- | --- |
| `hover` | 鼠标移到组件主交互区中心（`#stage` 首个有盒子的顶层元素）；0×0 目标记 ➖ |
| `focus-visible` | 从无焦点状态按 Tab（键盘模态）到首个焦点停靠点；两侧断言落点身份一致 |
| `active` | 同一坐标 `mouse.down` 后截图，再 `mouse.up` |
| `disabled` | fixtures 已覆盖禁用态时由首帧 L5 比较并在此登记（不重复截图） |
| `open` | 浮层打开态：Tooltip=hover、DropdownMenu=click（另有 keyboard 变体）、Dialog=`props.isOpen` 挂载后自动打开 |

**打开态注册表**：`OPEN_REGISTRY`（组件名 → trigger/target/overlay/waitMs/clip）。当前登记：
Tooltip、HoverCard、DropdownMenu、Popover、Dialog。未登记组件的 `open` 记 ➖，**不冒充覆盖**；
新增浮层组件时在注册表加一条即可。`auto` 打开组件（Dialog，`isOpen` 由 props 驱动）没有独立的
「默认 hover 态」，静态交互态记 ➖ 并由 `open` 覆盖；其焦点环取决于最后输入模态，harness 在两侧
执行同一中性按键把模态固定为键盘。

```bash
# 默认 = 10 个代表组件（Button / TextInput / CheckboxInput / Switch / Card / Table /
#                    Tooltip / DropdownMenu / Dialog / Badge）
node scripts/parity/parity-visual-states.mjs
node scripts/parity/parity-visual-states.mjs Button Dialog
node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible
node scripts/parity/parity-visual-states.mjs --fixtures=default --verbose
node scripts/parity/parity-visual-states.mjs --report-only   # 只由 report-states.json 重写 md（不跑浏览器）
```

退出码：`0` 全部通过；`1` 存在 ❌（尺寸不同 / 超阈值 / 状态不可比）；`2` harness 失败
（缺 playwright / Chromium / 样式装配 / 客户端 bundle 构建失败）。

**输出**：`docs/visual/report-states.md`（方法 + 组件 × 状态矩阵 + 逐组件逐状态明细 + 真差异/登记 +
覆盖与跳过口径 + 限制）、`report-states.json`（`format: syntrofic/parity-visual-states@1`）、
`docs/visual/artifacts-states/<Component>/<fixture>__<state>[–variant].{react,vue,diff}.png`（仅差异项）。

**客户端 bundle 的两点约定**（都在报告 §2 / §7 写明）：

- Vue 侧运行时注入样式（Tooltip/Popover 焦点环、Layer `@position-try` 规则）由 harness 用 jsdom
  预注入成静态等价规则；React 侧补官方运行时注入（与首帧 L5 的 `REACT_RUNTIME_STYLE_MODULES` 同思路）。
- 客户端 bundle 显式 `treeshake:false`：仓库 `packages/core/package.json` 的
  `sideEffects` 未声明 `**/*.ts`，会摇掉 i18n 的副作用模块（组件英文变原始 key，见 docs/09 G30）——
  这是打包元数据问题，不应混入「组件视觉是否一致」的逐像素判定，问题本身已单独登记。

**基线结果（2026-11-25，10 个代表组件）** —— **w12 收口后**：975 条「fixture × 状态」记录 →
**✅ 609 / ❌ 14 / ➖ 352，组件 9/10 通过**（仅 CheckboxInput 未通过）。通过项差异率 0.000%。
失败项**全部**对应已登记缺口，没有放宽阈值：

| 组件 | 失败 | 归因（docs/09） |
| --- | ---: | --- |
| CheckboxInput | 14 | **G29**：fine-pointer 按压漆未移植（active 态少一层按压漆，软差异 0.14–9.48%，maxΔ≈26） |

收口前（w11 基线）为 ✅ 458 / ❌ 165 / ➖ 352、组件 7/10：TextInput **104**（G31：Field 组合
输入在客户端丢失 `.astryx-field` 根稳定类）、DropdownMenu **47**（G27 指针按压后立即关闭 +
G28 菜单未锚定）、CheckboxInput **14**（G29）。w12-bugfix 后 TextInput/DropdownMenu 均为 0 ❌，
明细与修法见 `docs/09-known-gaps.md` §3.1。

另：**Dialog 打开态**曾发现并当场修复 1 处真实 CSS 缺陷（打开态选择器特异性被基础规则压过导致弹窗不可见 +
缺失官方共享焦点环，见 `Dialog/dialog-extra.css` 与报告 §5）；打包元数据问题 **G30**
（`sideEffects` 摇掉 i18n 副作用，客户端组件英文变原始 key）在客户端 bundle 首次暴露并已登记
（harness 用 `treeshake:false` 隔离，不混入逐像素判定）。

**本轮（w12）交互态新增证据（非默认 10 组件，按需跑）**：TextArea `-- TextArea` 90 条 0 ❌；
Selector ❌ 11（`variant-secondary/secondary-sm/ghost` 的 hover/active 叠层与 focus-visible 差异，
与 G28/G31 无关，属该组件既有视觉缺口）、DateInput ❌ 5（`loading`/`disabled` 的状态图标与焦点环），
后两者建议由对应组件维护者另立条目。

日常建议：默认 10 组件作为交互态门禁（约 8–10 分钟），全量组件可按需用 `--states=hover` 增量扩面；
首帧 `parity:visual` 与交互态 `parity:visual:states` 是互补门禁，都不能替代对方。

## 6. 输出示例（AspectRatio）

```
parity:dom (L2) — React 官方 SSR vs Vue SSR（归一化后逐节点比较）
  AspectRatio（7 fixtures）
    ✅ default
    ✅ ellipse
    ...
结果: fixtures ✅ 7 / ❌ 0 · 组件 1/1 通过
```

```
parity:css (L3) — 官方 StyleX 声明集 vs Vue SFC <style> 声明集
  AspectRatio  [spec: docs/specs/css/AspectRatio.json]
    ✅ container — 5 decls
    ...
    ⚠️ ratio (dynamic) — 1 decls
         ⚠️ aspect-ratio: 官方动态值 ratio → var(--astryx-aspect-ratio)（ADR-4：CSS 变量 + 类规则；已批准模式）
    ── 汇总: keys 8 · ✅ 7 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅
结果: 组件 1/1 通过 · 0 个存在 ❌
```

## 7. 给后续组件施工的最小 checklist

1. `components/<Name>/` 含 `<Name>.vue`、`<Name>.fixtures.ts`（导出 `fixtures` 数组）；
2. fixtures 覆盖所有枚举值与条件分支，props 可 JSON 序列化，插槽用文本/元素 schema；
3. SFC `<style>` 非 scoped、包 `@layer astryx-base`、选择器以 `.astryx-<name>` 起；
4. 跑 `node scripts/parity/parity-dom.mjs <Name>` 与 `node scripts/parity/parity-css.mjs <Name>`；
5. 所有 ⚠️ 与豁免写进 `docs/parity/<Name>.md`。

## 8. 已知限制（会漏检/误报的边界）

**L2（DOM）**

- **只看 SSR 首帧**：客户端交互后的状态、事件、焦点、measure 类行为不在 parity-dom 覆盖内（用组件单测）。
- **React 19 资源语义**：`<link rel="preload">` 被忽略；React 会把 `<title>/<meta>` 等 hoist 到 `<head>`，
  我们的 jsdom 只比较 `<body>`——组件若渲染这类标签会漏检（L2 只覆盖常规组件输出）。
- **自定义 CSS 变量名不可配对**：归一化只保留「数量 + 值 + 存在性」。若两侧变量名语义互换但值恰好排序相同，
  不会报错（哈希变量名本身无稳定语义，无法可靠配对）。
- **id 归一化只覆盖已知生成形态**：`_R_…`/`v-N` 及含它们的语义前缀会归一化；调用方传入的
  字面 id 仍逐字符比较。若组件把有语义的 id 暴露给消费者，其字面值不在「可忽略」范围内。
- **悬空引用按位置归一化**：关闭态 Layer/Popover 的 `aria-controls`/`aria-describedby` 指向
  未渲染的 id 时按出现顺序记作 `#ref-N`。两侧悬空目标在相同位置时，其字面值差异不会被发现
  （目标本身不存在，无法可靠配对）；引用位置/数量/顺序不同仍会报差异。
- **官方内联动态属性 vs 我们的 CSS 变量**：例如官方 `style="-webkit-line-clamp:2"`、Vue 版用
  `--astryx-…-lines` + 类规则（ADR-4 间接）。这种结构差异会在 L2 报 ❌ 并给出 hint：
  要么组件镜像官方内联声明，要么在 `docs/parity/<Name>.md` 登记为已批准偏差（L2 本身没有 ⚠️ 档）。
- **空白文本节点**被丢弃：依赖行内空白字符布局的极端场景不比较。
- 组件必须能在 **SSR 环境**渲染；浏览器专属组件（依赖 `window`/测量）需要 fixtures 侧规避或登记未覆盖。
- 官方目录名 ≠ 导出名（如复合组件）时 parity-dom 默认按目录名找导出；需要时在组件 `index.ts`
  或 harness 的 `loadReactComponent` 里加映射（当前 `Avatar` 等复合目录尚未施工到该阶段）。

**L3（CSS）**

- **共享样式模块（`importedStyleModules`）**：若 spec 没有把被 import 的 `.stylex.ts` 声明
  归属到本组件（如 Heading 复用 Text 的样式），L3 只能标 ⚠️ 覆盖不足；建议 gen:css-specs
  按组件实际使用点展开（当前 HStack/VStack 这类薄包装为 n/a，Heading 为 ⚠️ 覆盖不足）。
- **我们的 SFC 内联了共享模块声明时**：允许这些属性出现（不计「多余」），但也意味着
  同名属性的实现差异可能被放宽——需要 spec 完整归属才能收紧。
- fallback 提取只覆盖 `stylex.create`；`stylex.keyframes`、`@property`、共享 `.stylex.ts` 中
  以别的方式定义的动画/变量不提取（动画声明清单需人工核对）。
- 令牌表达式（`spacing[4]`、`color.text`）在源码层无法求值，记为 unresolved → ⚠️，
  需要 spec 生成器（gen:specs）解析令牌模块后才能精确比值。
- 条件样式（`{default: ..., ':hover': ...}`）按「同属性多值」聚合比较，不校验条件选择器是否完全一致
  （选择器层由 `@layer` 契约 + 人工 review 保证）。
- 我们 CSS 中针对内部结构类的选择器名不参与比较（只比较声明集合），因此「选择器写错但声明齐全」会漏检；
  选择器正确性由 `docs/parity/<Name>.md` 人工核对清单兜底。
- 值归一化不处理颜色格式等价（`#fff` vs `rgb(255,255,255)`）——官方源码与我们的翻译应使用同一 `var(--token)`，
  出现字面色值差异按 ⚠️ 报告。

**L5 交互态**

- **只覆盖 CSS 伪类 / 已登记浮层触发**：hover/focus-visible/active 由真实指针/键盘事件驱动；
  键盘方向键导航、右键菜单、拖拽、长列表滚动中段的行等复杂交互不在覆盖内。
- **打开态只覆盖 `OPEN_REGISTRY` 登记的组件**（Tooltip / HoverCard / DropdownMenu / Popover /
  Dialog）；未登记组件 `open` 记 ➖，不冒充覆盖。
- **所有状态在客户端挂载页面执行**（见 §5.8）：若组件在 `onMounted` 前就有可见差异（hydration
  相关），由首帧 L5 负责；本工具不执行 hydration，只做 CSR 挂载。
- **harness 只清焦点/鼠标/滚动，不复位浏览器键盘模态**：连续状态之间用显式 blur + 中性按键
  统一模态；个别组件若依赖「上一次交互类型」的持久状态，可能需要在 fixtures 或注册表里显式声明。
- **差异归因需要人工确认**：软差异（maxΔ ≤ 32）先按抗锯齿噪声复核；强差异/尺寸不同对照
  `artifacts-states/*.diff.png` 与组件 parity 文档判断是登记缺口还是新缺陷。

## 9. 故障排查

| 现象 | 原因/处理 |
| --- | --- |
| `different Team IDs` / `Cannot find module '@rolldown/binding-*'` | 用了 DSH 原版 node；改用 `.tools/node/bin/node`（见 §0） |
| `加载官方 React 运行时失败` | `.reference/node_modules` 未安装；`node $PNPM setup:reference` |
| `官方包 ... 中找不到导出 <Name>` | 官方目录名与导出名不同；在 harness 里加映射 |
| `fixtures 不支持 xstyle` | 从 fixtures 移除 xstyle，改在组件单测覆盖 |
| `spec 文件中没有可解析的 style key` | spec schema 不符合 §4.1；修 spec 或删掉让 fallback 接管 |
| `未能从官方源码提取 stylex.create` | 组件无自有样式（薄包装）且没有 spec；让 gen:css-specs 生成 spec 即可转为 n/a |
| `⚠️ 覆盖不足` | 样式来自共享 `.stylex.ts`（spec 未归属到组件）；在 parity 文档登记，勿当实现缺陷 |
| `缺少 playwright` / `启动 Chromium 失败` | L5 依赖根 devDependency + 浏览器；`node node_modules/.bin/playwright install chromium`（Lead 统一维护） |
| L5 报「页面在注入组件前已出现正文文本」 | 某段 CSS 里出现未转义的 `</style`（HTML rawtext 会提前闭合样式表）。检查新增 CSS 的注释/内容；脚本已对 `</style` 做转义，若仍触发说明有其他 HTML 敏感序列 |
| L5 尺寸不同 / 大面积差异 | 先看 `docs/visual/artifacts/<Component>/*.diff.png`（红=强差异，橙=噪声）；再对照 `docs/parity/<Name>.md` 判断是否已批准偏差 |
| L5 交互态报「交互计划不可比」 | 同坐标在 Vue 侧命中的元素身份与 React 侧不一致：先看两侧客户端 DOM 是否同构（常见根因：Field 组合输入客户端丢根类，docs/09 G31；或组件把状态接线在 mount 之后）。不要靠改 fixtures/坐标绕过 |
| L5 交互态 `open` 报「浮层仅在一侧出现」 | 打开路径本身的实现差异（如 DropdownMenu 的指针按压/锚点缺口，docs/09 G27/G28）；差异图保留两侧画面作为证据 |
| L5 交互态与首帧结论矛盾（首帧全绿、交互态大面积红） | 交互态跑在客户端 CSR：检查是否命中「只在客户端出现」的问题（G31 丢根类、G30 摇掉 i18n、只在 mount 后接线的样式） |
| L5「尺寸不同、差异率 0.000%」（外接盒不同） | 用 `PARITY_VISUAL_DEBUG=<Component> node scripts/parity/parity-visual.mjs <Component>` dump 两侧元素树逐层比对。已归因的常见机制：① Vue 模板缩进空白落在 `white-space: pre` 子树里变成真实文本行（CodeBlock）② 共享组件的**定高/密度类**被误套到不该套的消费者（TextArea 的 `--size-*` 单行盒；2026-11-25 DropdownMenuCheckboxItem：`DropdownMenuItem` 的 `itemSizeStyles` 挂在四类行共享的主题类上，把 Checkbox/Radio 行从官方 40px 压成 36px → 收窄为内部 `--sized` 修饰类，见 `docs/parity/DropdownMenu.md`）③ 官方 `stylex.props(...)` 的「同属性后者胜出」在 Vue 侧退化成样式表拼接顺序/特异性竞争（单类规则被 `[data-density]`/`[data-variant]`/`[data-size]` 反压）→ 用复合选择器（`.astryx-x.astryx-y[data-*]`）显式表达覆盖方向（docs/02 §15）④ 同名 CSS 被其它组件目录的独立 CSS 反压（TableSelectionToolbar 曾复制 `.astryx-toolbar` 规则）⑤ 官方组件从上下文输出的 `data-container` 等属性缺失（LayoutContent）⑥ 官方运行时注入样式缺失（见 §5.1） |
