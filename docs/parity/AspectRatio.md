# AspectRatio 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/AspectRatio/AspectRatio.tsx`（271 行）
  + `AspectRatio.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/AspectRatio/`
  （`AspectRatio.vue` / `AspectRatio.types.ts` / `AspectRatio.fixtures.ts` / `AspectRatio.test.ts` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：动态比值的 CSS 变量间接）/ 行为 ✅**
- 覆盖：fixtures **7** 条；`shape` ∈ {rectangle（默认，含显式）, ellipse}；`fit` ∈ {省略, cover, contain, center}；
  条件分支：ellipse 裁剪、fit=center、fit=cover/contain 的子元素填充与媒体裁剪/留边、动态 ratio。
  组件单测 13 例（SSR 结构 + 枚举 + attrs 透传 + xstyle + 响应式 ratio + SFC 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs AspectRatio
#   AspectRatio（7 fixtures）✅ default / ratio-16-9 / ellipse / fit-cover /
#   fit-contain / fit-center / ellipse-cover → fixtures ✅ 7 / ❌ 0

node scripts/parity/parity-css.mjs AspectRatio
#   keys 8 · ✅ 7 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/AspectRatio/AspectRatio.test.ts
#   13 passed
```

L3 数据源：`docs/specs/css/AspectRatio.json`（W0-2 生成的 `syntrofic/css-spec@1`，取顶层 `styleKeys`）；
spec 缺失时 parity-css 会 fallback 到「即时解析官方 TSX」，本组件两种数据源结果一致
（8 keys · 7 ✅ · 1 ⚠️ · 0 ❌）。

`parity:dom` 的比较内容：标签层级 / 文本 / 全部属性（`data-*`、`aria-*`、`role`、`tabindex`…）/
稳定类 `.astryx-*` / 归一化 style 声明；忽略官方 StyleX 哈希类、内部结构类、
React 19 注入的 `<link rel="preload">`、React/Vue 注释节点、空白差异。
详见 [`scripts/parity/README.md`](../../scripts/parity/README.md)。

`parity:css` 的 8 个 style key 明细：

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `container`（position/width/overflow/minHeight/flexShrink） | 5 | ✅ |
| `ellipse`（borderRadius 50%） | 1 | ✅ |
| `child`（position/top/insetInlineStart/width/height） | 5 | ✅ |
| `childCenter`（display/alignItems/justifyContent） | 3 | ✅ |
| `childFill`（`> *` width/height） | 2 | ✅ |
| `childCover`（`> :is(img, video)` objectFit cover） | 1 | ✅ |
| `childContain`（`> :is(img, video)` objectFit contain） | 1 | ✅ |
| `ratio`（dynamic：`aspectRatio: ratio`） | 1 | ⚠️ 见下 |

### ⚠️ 明细：`ratio`（dynamic style）

官方：

```ts
const dynamicStyles = stylex.create({ratio: (ratio: number) => ({aspectRatio: ratio})});
```

编译产物是「原子类 `aspect-ratio: var(--x-aspectRatio)` + 元素内联变量」。Vue 版按 ADR-4 用
「可读变量 `--astryx-aspect-ratio` + `@layer astryx-base` 类规则 `aspect-ratio: var(--astryx-aspect-ratio)`」，
**不是**内联 `aspect-ratio`，因此消费者仍可用无层 CSS / 容器查询覆写。

parity-css 对「源码层动态值 → `var(--astryx-*)`」判定为 ⚠️（已批准模式），非缺陷；
两边都保留了「动态值通过 CSS 变量间接」的结构等价性。若未来需要声明级 ✅，可在 spec 生成器里
把该 key 标记为已批准偏差，或把本行保留为 ⚠️（当前选择，透明度更高）。

## 已登记偏差

1. **`ratio` 的 CSS 变量名**：官方 `--x-aspectRatio`（StyleX 哈希，无稳定契约）→ 我们
   `--astryx-aspect-ratio`（ADR-4）。不改变 DOM/视觉；变量是内部实现，覆写入口是 `aspect-ratio` 规则。
   parity:css ⚠️ 已解释（见上）。
2. **内层结构类 `astryx-aspect-ratio__child`**：官方内层只有 StyleX 原子类（哈希、不稳定）。
   内部类不承诺稳定，parity:dom 归一化忽略；主题面（`astryx-aspect-ratio[data-shape]`）只在根元素，无影响。
3. **`xstyle` 语义**：官方为 StyleXStyles（支持 `@media`/`@container` 条件键）；Vue 版接受普通
   CSS 属性对象/数组（ADR-5 全局偏差），不支持条件键。响应式比值请用无层 CSS 覆写。
4. **`ref` 转发**：官方 `React.Ref<HTMLDivElement>`；Vue 单根组件通过模板 ref / `$el` 等价获得根元素。
5. **fixtures 中的 `<img>`**：React 19 SSR 会自动注入 `<link rel="preload" as="image">`，
   parity:dom 将其视为框架产物忽略（不是组件 DOM 差异）。

## 未覆盖 / 后续

- **客户端视觉与响应式覆写效果**（`object-fit` 实际渲染、ellipse 裁剪、container query 改比值）：
  属 L5 视觉比对 / 浏览器测试范围；本组件为纯 CSS 组件、无 JS 交互逻辑。
- **主题 CSS 层叠**（引入官方 `theme.css` 后 `[data-shape]` 覆盖是否命中）：需在 playground/L4 主题快照中验证；
  DOM/声明层已保证 `data-shape` 与声明一致。
- **`xstyle` 的 `@media`/`@container` 条件键**：Vue 无法表达 StyleX 条件样式对象（全局 ADR-5），
  已在组件 README 提示改用无层 CSS。
- 官方 `AspectRatio.displayName` 无 Vue 等价物（`defineOptions({name})` 已对等）。

## 备注：本次试点发现的契约问题（供 Lead 更新 docs/02 / docs/06）

1. **`docs/02 §9` 范例建议补 3 个细节**：
   - `themeProps('aspect-ratio', {shape})` 在 `shape` 为默认值 `rectangle` 时**也会输出** `data-shape`（官方对非 null 值一律反射），范例应注明「始终输出」；
   - 内层包裹元素**始终渲染**，`data-astryx-aspect-ratio-override` **仅在 `fit` 有值时输出**（官方 `data-*` 值为 `undefined` 时 React 不输出属性）；
   - `fit='cover'/'contain'` 的 `> *` 填充规则与 `> :is(img, video)` 的 `object-fit` 规则是**两组独立规则**（官方 `childFill` 与 `childCover/childContain`），范例把它们合并在一条嵌套规则里，容易被误读为「cover/contain 也包含填充」。建议给平铺写法示例（本实现采用平铺，兼容不支持 CSS nesting 的后处理器）。
2. **`docs/02 §3.5`**：官方 `:not([stylex-hack])` 实际编译为 `.x:not([stylex-hack]) > :is(img, video)`，建议契约明确「翻译成 `> *` / `> :is(...)` 的**直接子选择器平铺写法**」，并声明「不使用 CSS nesting 语法」，避免 174 个组件写法不一致。
3. **`docs/02 §7 fixtures`**：目前只规定了 `slots: {default: '文本'}`；**元素 schema**（`{tag, attrs, slots}`）是 parity:dom 必需的（否则 img/video 的 fit 分支无法验证），且必须明确「fixtures 禁止 `xstyle`（不可 JSON 序列化）」。已写入 `scripts/parity/README.md §2/§7`，建议 docs/02 §7 引用该 schema。
4. **`docs/06` 的 spec 约定需补全**：`docs/specs/css/<Name>.json` 已由 W0-2 的 `scripts/extract-css-specs.mjs` 生成（format `syntrofic/css-spec@1`，含顶层 `styleKeys` 便捷视图）；建议 docs/06 注明
   parity-css **优先消费 `styleKeys`**、spec 缺失时 fallback 即时解析官方 TSX、以及两种合法「非失败」状态：
   `n/a 无自有样式`（薄包装组件）与 `⚠️ 覆盖不足`（`importedStyleModules` 共享样式），
   以免组件作者把这两类误读成实现 ❌（工具说明见 `scripts/parity/README.md §4`）。
5. **Vue attrs 合并与 stable class**：根元素统一用 `v-bind="themeProps(...)"` + `inheritAttrs` 默认 true 时，class/style 正常合并、不重复；同名 `data-*` 以调用方 attrs 为准（实测，与官方 `{...props}` 在 `mergeProps` 之后的覆盖顺序一致）。建议 docs/02 §3.10 明确「**不要手写 class 字符串拼接**，统一 `v-bind="themeProps(...)"`」，否则容易把 attrs.class 拼两次。
6. **环境**：vite/vitest 依赖可加载原生模块的 node（`.tools/node`，见 `scripts/setup-node.sh`）——建议 docs/06 的验收命令也带 PATH 前缀（docs/02 §0 已更新）。
