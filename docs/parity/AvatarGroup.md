# AvatarGroup 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/AvatarGroup/AvatarGroup.tsx`（200 行）+ `AvatarGroup.doc.mjs` + `src/AvatarGroup/index.ts`
- Vue 实现：`packages/core/src/components/AvatarGroup/`
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；2 条 ADR-4 ⚠️）/ 行为 ✅（useListFocus 子集 + i18n 已接线，见偏差）**
- 覆盖：fixtures 15 条；variants：size 5 命名 + 1 数值、shape 3 值（含默认）、空组/单子/多子、`aria-label`/`aria-describedby` 覆盖、`data-testid`
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs AvatarGroup AvatarGroupOverflow` → fixtures 22/22 ✅（AvatarGroup 15 + Overflow 7）
  - `node scripts/parity/parity-css.mjs AvatarGroup` → keys 8 · ✅ 6 · ⚠️ 2 · ❌ 0 · 多余属性 0 · `@layer astryx-base` ✅
  - `node_modules/.bin/vitest run packages/core/src/components/AvatarGroup` → 23/23 ✅（AvatarGroup 14 + Overflow 9）

## DOM 一致性（SSR）

```html
<div role="group" aria-label="Avatars" class="astryx-avatar-group"
     data-size="md" data-shape="circle" style="--astryx-avatar-group-overlap:-9px">
  <!-- children -->
</div>
```

逐项对齐：
- 根：`role="group"` + 稳定类 `astryx-avatar-group` + `data-size` + `data-shape`（默认值也输出）✅
- 重叠：`overlap = Math.round(numericSize × 0.25)`（xsm 20→5、sm 24→6、md 36→9、lg 48→12、xl 128→32、64→16），根内联 `--astryx-avatar-group-overlap:-Npx`；组根与每个成员都写该变量（成员在 HoverCard/Tooltip 包裹下仍重叠）✅
- `aria-label` 默认 `t('@astryx.avatarGroup.label')` = `"Avatars"`（`AvatarGroup.generated` 英文回退），调用方值优先；`aria-describedby` 与键盘提示（`@astryx.avatarGroup.keyboardHint`）id 合并 ✅
- 空组不渲染键盘提示、静态组不产生 tab 停靠点 ✅
- 组尺寸/形状通过上下文覆盖子 Avatar（含默认值），子元素 `data-size`/内联尺寸/重叠变量随之改变 ✅（单测覆盖）

## 样式一致性（L3）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `root` | ✅ | `inline-flex` + `align-items` + `padding-inline-start: calc(-1 * var(--_avatar-group-overlap))` + `:empty → 0` |
| `AvatarGroup.dynamicStyles.overlap` | ✅ | `--_avatar-group-overlap`（内联变量在类规则中映射为局部变量） |
| `base` / `button` / `AvatarGroupOverflow.styles.overlap` | ✅ | 见 [AvatarGroupOverflow.md](AvatarGroupOverflow.md) |
| `size` / `fontSize` | ⚠️ | ADR-4 已批准「类 + 内联变量」形态（min-width/height/font-size） |

## 行为

- **单一 Tab 停靠点 + roving tabindex**（WAI-ARIA APG）：组内存在 `[data-avatar-item]`
  （可交互 Avatar / 带 onClick 的 Overflow）时，只有当前停靠点 `tabindex="0"`，其余 `-1`；
  `ArrowLeft/Right`（RTL 自动反向）、`Home`/`End` 移动焦点；`focusin` 同步停靠点。
- **键盘提示**：交互组渲染视觉隐藏文本 `"Use arrow keys to move between avatars"`，
  并通过 `aria-describedby` 关联到组根（`useId` 生成 id，L2 按文档顺序归一化）。
- **调用方 keydown 优先**：消费者 handler 先运行，`preventDefault()` 取消内建导航
  （等价官方 `composeEventHandlers(onKeyDown, handleKeyDown)`）。
- 纯静态组不可聚焦、无提示。

## 关于「max 显示数」

官方 `@astryxdesign/core@0.7.17` 的 `AvatarGroupProps` **没有 `max` 属性**：组只渲染传入的
children，绝不自动切片；「最大显示数」由调用方 `slice` + `AvatarGroupOverflow` 的 `count`
组合实现（官方 doc.mjs 明示）。Vue 版保持同一 API，未新增 `max`（新增会改变官方契约）。

## 已登记偏差

1. **`useListFocus`**：官方 hook（890 行）仅移植 AvatarGroup 用到的子集——横向方向键 +
   Home/End + roving tabindex + focus 同步 + RTL 自动检测；未移植：caret guard、
   `boundarySelector`（嵌套列表）、`wrap/onEscape/hasPaging/focusItem` 等未使用分支。
   对 AvatarGroup 的可观察行为等价（单测覆盖方向键、绕回、Home/End、preventDefault）。
2. **i18n**：已接线。`registerEnglishFallback(AvatarGroup.generated)` + `useComponentTranslator()`；默认名 `@astryx.avatarGroup.label`、键盘提示 `@astryx.avatarGroup.keyboardHint`。`AvatarGroupOverflow` 用 `@astryx.avatarGroup.overflow`（ICU `{count, number} more`，见该报告）。
3. **`AvatarGroup.Overflow` 复合挂载**：官方组件无静态子组件属性；Vue 版按 docs/02
   契约额外挂载（不改动具名导出）。
4. **动态变量名可读化**（`--astryx-avatar-group-overlap` vs 官方 `--x---_avatar-group-overlap`）：
   ADR-4 全局批准；官方预构建 CSS 用 `@property ... inherits:false` 注册全局变量，Vue 版
   在每个消费元素上直接写局部变量（同值），不依赖继承，行为等价。
5. **焦点环**：Overflow 按钮的 `focusOutlineProps` 以 `outline-*` 令牌照抄（AvatarGroup
   的 css-spec 允许）。

## 未覆盖/后续

- **parity:dom 限制**：fixtures schema 只能构造原始元素，组内 `Avatar`/`AvatarGroupOverflow`
  组合无法进入 L2（React 侧 children 与 Vue 默认插槽同 schema，但组件不能由 schema 构造）；
  组根 DOM 与子元素是否真是 Avatar 无关，因此 fixtures 用普通 `span` 占位，真实组合、
  上下文继承、roving focus 均由单测覆盖。
- 组的 `React.memo`/渲染性能等价物：无。
