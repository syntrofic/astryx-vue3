# Avatar Status Dot

> 状态：**todo** · Tier 2 · 基础交互 · 官方分类：Content / Avatar · 官方源码 `Avatar`（1470 行）

Size-aware status indicator dot that reads avatar size from context and scales proportionally. Each variant pairs a colour with a distinct built-in shape (filled, ring, minus) so status is never conveyed by colour alone (WCAG 1.4.1).

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `'success' \| 'neutral' \| 'error'` |  | `'success'` | Semantic variant pairing colour with a distinct shape: success = filled green dot, neutral = grey ring, error = red dot with a minus bar. |
| `label` | `string` |  | `` | Accessible label describing the status. Inside an Avatar it is composed into the avatar's accessible name (e.g. "Jane Doe, Online"); the Avatar root is role="img", which prunes child semantics, so the composed name is how the status reaches assistive tech. Standalone dots expose role="img" with this label directly. |
| `icon` | `ReactNode` |  | `` | Icon centered inside the dot (hidden at tiny sizes). A rendered icon replaces the built-in shape glyph, so use a different icon per status. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# AvatarStatusDot 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/Avatar/AvatarStatusDot.tsx`（381 行）+ `AvatarStatusDot.doc.mjs` + `src/Avatar/index.ts`
- Vue 实现：`packages/core/src/components/Avatar/AvatarStatusDot.vue`（与 Avatar 同目录，匹配官方 `src/Avatar/` 布局）
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；动态尺寸为 ADR-4 已批准 ⚠️）/ 行为 ✅**
- 覆盖：`AvatarStatusDot.fixtures.ts` 9 条；variants：success/neutral/error（含默认）、label/空 label、`data-testid`；尺寸档位 small/medium/large 由 `AvatarStatusDot.test.ts` 用 `<Avatar size>` 组合覆盖（独立渲染为默认 36px → small 档）
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs AvatarStatusDot` → 9/9 ✅
  - `node scripts/parity/parity-css.mjs Avatar`（同目录聚合）→ `dot/success/neutral/error/icon` ✅，`AvatarStatusDot.dynamicStyles.size` / `iconSize` ⚠️（ADR-4 已批准）；❌ 0 / 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Avatar` → 33/33 ✅（含本组件 10 例）

## DOM 一致性（SSR）

```html
<!-- <Avatar size="lg" status={<AvatarStatusDot variant="neutral" label="Away" />}> -->
<div role="img" aria-label="Away" class="astryx-avatar-status-dot" data-variant="neutral"
     style="--astryx-avatar-status-dot-width:20px;--astryx-avatar-status-dot-height:20px;--astryx-avatar-status-dot-border-width:2px">
  <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none"
       class="astryx-avatar-status-dot-glyph" data-shape="ring">
    <circle cx="8" cy="8" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"></circle>
  </svg>
</div>
```

逐项对齐：
- 稳定类 `astryx-avatar-status-dot` + `data-variant`；独立使用时 `role="img"` + `aria-label`（空字符串 label 不输出 ARIA）✅
- 尺寸分档（官方常量）：≤36 → 10/1/无 icon/内域 8；40–72 → 20/2/12/内域 16；≥96 → 32/4/18/内域 24 ✅
- 内置 glyph：`ring`（圆环，半径 = (内域 − 描边)/2）、`minus`（横杠，端点按描边内缩、`stroke-linecap="round"`）、success 无 glyph ✅
- glyph 外壳：`class="astryx-avatar-status-dot-glyph"` + `data-shape` + `fill="none"` + `aria-hidden="true"`，`viewBox` 与内域一致 ✅
- icon 分支：`<span aria-hidden="true" class="astryx-avatar-status-dot__icon">` + 宽高内联变量；large 档渲染、small 档隐藏（iconSize=0），icon 存在时替换内置 glyph（medium/large 的 small tier 例外见官方 `glyphShape` 逻辑）✅
- 可访问名：Avatar 内合成 `"{name}, {status}"`（由 Avatar 测试覆盖）✅

## 样式一致性（L3，Avatar 目录聚合）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `dot` | ✅ | border/radius/box-sizing/flex 居中 |
| `success` / `neutral` / `error` | ✅ | 每个 variant 同时设置底色与墨色（`currentColor` 供 glyph/icon） |
| `icon` | ✅ | `display:flex` / 居中 / `line-height:0` |
| `AvatarStatusDot.dynamicStyles.size` | ⚠️ | `width/height/border-width: var(--astryx-avatar-status-dot-*)`（ADR-4 已批准「类 + 内联变量」） |
| `iconSize` | ⚠️ | 同上（`--astryx-avatar-status-dot-icon-*`） |

## 已登记偏差

1. **`icon`（ReactNode prop）→ 默认插槽**（ADR-5 的 props/slots 映射）；parity fixtures 不含 icon（fixtures schema 无法构造节点 prop），由 `AvatarStatusDot.test.ts` 覆盖，包含 "icon 替换 glyph" 与 "small 档不渲染 icon" 两个分支。
2. **label 上报机制**：官方用 `AvatarStatusLabelContext`（ref 盒子 + commit 阶段写 DOM）；Vue 版用 `shallowReactive` 盒子 + `watch` 上报（写入后 Avatar 重算可访问名）。SSR 行为一致（首帧均来自插槽内省）。
3. **动态尺寸变量名可读化**（`--astryx-avatar-status-dot-*` vs 官方 `--x-*`）：ADR-4 全局批准；L2 按归一化值比较、名称差异被忽略。

## 未覆盖/后续

- 自定义 variant（module augmentation）：结构与官方一致（无内置颜色/形状），但主题侧填充色/非颜色标记属主题包职责，未做视觉快照。
- `icon` 的触摸/焦点/动画：无（纯展示）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。