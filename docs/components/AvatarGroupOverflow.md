# Avatar Group Overflow

> 状态：**todo** · Tier 2 · 基础交互 · 官方分类：Content / Avatar · 官方源码 `AvatarGroup`（495 行）

Overflow indicator for AvatarGroup. Shows a compact count for hidden avatars and can render custom count text or act as a button.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `count` | `number` | ✅ | `` | The number of hidden avatars. Used for the default `+N` label and the accessible label. |
| `children` | `ReactNode` |  | `` | Optional custom count text rendered inside the indicator. Omit to use the default `+N` label. |
| `onClick` | `() => void` |  | `` | Callback fired when the overflow indicator is clicked. When provided, the indicator renders as a focusable button. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the overflow indicator element. |
| `xstyle` | `StyleXStyles` |  | `` | stylex.create() value — not an inline style object. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# AvatarGroupOverflow 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/AvatarGroup/AvatarGroupOverflow.tsx`（245 行）+ `AvatarGroupOverflow.doc.mjs` + `src/AvatarGroup/index.ts`
- Vue 实现：`packages/core/src/components/AvatarGroup/AvatarGroupOverflow.vue`（与 AvatarGroup 同目录，匹配官方 `src/AvatarGroup/` 布局）
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；2 条 ADR-4 ⚠️）/ 行为 ✅（按压动画为等价投影，见偏差）**
- 覆盖：`AvatarGroupOverflow.fixtures.ts` 7 条；variants：span/button 分支（button 由单测覆盖，因 `onClick` 不可 JSON 序列化）、count 0/负数/大数（千分位 aria-label）、自定义 children、`aria-label` 覆盖、`data-testid`；组内上下文继承由单测覆盖
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs AvatarGroupOverflow` → 7/7 ✅
  - `node scripts/parity/parity-css.mjs AvatarGroup`（同目录聚合）→ `base`/`button`/`avatar-group-overflow overlap` ✅，`size`/`fontSize` ⚠️（ADR-4 已批准）；❌ 0 / 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/AvatarGroup` → 23/23 ✅（含本组件 9 例）

## DOM 一致性（SSR）

```html
<!-- 静态（不在组内 → 默认 md/circle，overlap 0） -->
<span role="img" aria-label="2 more" class="astryx-avatar-group-overflow"
      data-size="md" data-shape="circle"
      style="--astryx-avatar-group-overflow-min-width:40px;--astryx-avatar-group-overflow-height:40px;--astryx-avatar-group-overflow-font-size:max(var(--text-supporting-size), 12.6px);--astryx-avatar-group-overlap:0px;">+2</span>

<!-- 可交互 -->
<button type="button" aria-label="2 more" data-avatar-item data-astryx-pressable
        class="astryx-avatar-group-overflow astryx-avatar-group-overflow--button" ...>+2</button>
```

逐项对齐：
- 元素切换：有 `onClick` → `<button type="button">` + `[data-avatar-item]` + `data-astryx-pressable`；否则 `<span role="img">` ✅
- `aria-label`：调用方值优先；默认 `t('@astryx.avatarGroup.overflow', {count})`（ICU `{count, number} more`，按当前 locale 做数字格式化；无 Provider 时 en = `1,234 more`）✅
- `count` clamp：`Math.max(0, count)`，负数渲染 `+0` / `0 more` ✅
- 文案：默认 `+N`；默认插槽可替换（`count` 仍决定 aria-label）✅
- 尺寸：`min-width`/`height` = 头像尺寸 + 2×2px 边框（md 36→40、lg 48→52、64→68）；字号
  `max(var(--text-supporting-size), size × 0.35)`（lg 48 → `16.799999999999997px`，与官方浮点输出逐字符一致）✅
- 组内：`data-size`/`data-shape` 继承组；内联 `--astryx-avatar-group-overlap:-Npx` 与组一致 ✅（单测覆盖）

## 样式一致性（L3，AvatarGroup 目录聚合）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `base` | ✅ | 16 条声明逐条照抄（含 `background-image` 中性层、`padding-inline`、2px 边框） |
| `button` | ✅ | `cursor` 两分支 + `padding-block: 0` |
| `AvatarGroupOverflow.styles.overlap` | ✅ | `margin-inline-start: var(--_avatar-group-overlap)` |
| `size` | ⚠️ | `min-width/height: var(--astryx-avatar-group-overflow-*)`（ADR-4 已批准） |
| `fontSize` | ⚠️ | `font-size: var(...)` + `line-height: var(--text-supporting-leading)`（ADR-4 已批准） |
| `base[data-shape]` 的 `--_avatar-radius` | ✅ | 与 Avatar 共享形状变量（官方从 `shapeStyles` 导入；Vue 在同目录声明相同映射） |

## 已登记偏差

1. **按压/hover 动画**：官方 `interactionOverlayStyles.backgroundImageOnNeutral` 用
   `--astryx-press-alpha` 注册数值 + `@keyframes` 淡出；Vue 版用等价的
   hover/pressed `background-image` 渐变层（同 token 色值），**未移植 alpha 动画时间线**
   （pressFeedback 控制器仍写 `data-astryx-press`，该属性值本身不参与视觉）。hover
   规则置于 `@media (hover: hover)` 且带 enabled guard，与官方条件一致。
2. **焦点环**：官方 `focusOutlineProps.focusVisible` → `outline-*` 令牌（AvatarGroup 的
   css-spec 允许这些声明），Vue 版照抄长写属性。
3. **`children`（ReactNode prop）→ 默认插槽**（ADR-5）；`onClick` 在 Vue 是 prop/原生
   click 监听（不声明 emits），渲染分支一致。
4. **动态变量名可读化**（`--astryx-avatar-group-overflow-*` / `--astryx-avatar-group-overlap`
   vs 官方 `--x-*`）：ADR-4 全局批准；L2 按归一化值比较、名称差异被忽略。

## 未覆盖/后续

- parity fixtures 无法构造「组内 Overflow」：React 侧 children 不能由 fixture schema 生成
  组件；组内继承与 roving 顺序由 `AvatarGroup.test.ts` / `AvatarGroupOverflow.test.ts` 覆盖。
- 触摸按压的淡出动画（见偏差 1）待 Tooltip/Layer 之外的 press 动画移植时补上。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。