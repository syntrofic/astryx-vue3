# Avatar 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/Avatar/Avatar.tsx`（965 行）+ `src/Avatar/index.ts` + `Avatar.doc.mjs`
- Vue 实现：`packages/core/src/components/Avatar/`
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；6 条已批准 ⚠️）/ 行为 ✅（tooltip 为占位投影，见偏差）**
- 覆盖：fixtures 30 条；variants：回退链 7 形态（无 name / name / 单单词 / 标点 / emoji / 多空白 / 仅 alt）、src 与 fallbackSrc 分支、命名尺寸 5 值 + 数值尺寸 3 值、shape 3 值（含默认）、tooltip 开关、href/href+target+rel、调用方 ARIA/`data-testid`
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Avatar AvatarStatusDot` → fixtures 39/39 ✅（Avatar 30 + AvatarStatusDot 9）
  - `node scripts/parity/parity-css.mjs Avatar` → keys 25 · ✅ 19 · ⚠️ 6 · ❌ 0 · 多余属性 0 · `@layer astryx-base` ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Avatar` → 33/33 ✅（Avatar 23 + AvatarStatusDot 10）
  - `node scripts/audit-contract.mjs` → Avatar/AvatarGroup 无阻塞项

## DOM 一致性（SSR）

```html
<!-- name="John Doe" -->
<div role="img" aria-label="John Doe" tabindex="0" class="astryx-avatar"
     data-size="md" data-shape="circle"
     style="--astryx-avatar-width:36px;--astryx-avatar-height:36px">
  <div class="astryx-avatar__content">
    <div class="astryx-avatar-fallback" data-size="md"
         style="--astryx-avatar-font-size:14.4px;--astryx-avatar-initials:&quot;JD&quot;;--astryx-avatar-initials-alt:&quot;JD&quot; / &quot;&quot;;"></div>
  </div>
</div>
<template></template>
```

逐项对齐：
- 根：稳定类 `astryx-avatar` + `data-size` + `data-shape`（默认值也输出）✅
- 语义：有可访问名 → `role="img"` + `aria-label`；否则 `role="presentation"` + `aria-hidden="true"` ✅
- tooltip 关闭/组内不输出 `tabindex`；有名称 tooltip 时静态根 `tabindex="0"` ✅
- 官方 `useTooltip` 的 SSR `<template>` 哨兵 ✅（同一位置、每头像一个）
- 图片：`<img src alt="">`（React 19 的 `<link rel=preload>` 由 L2 归一化忽略）✅
- 状态点容器：`position:absolute` 包裹层；圆形用 `bottom/inset-inline-end` 动态变量（`size × 0.14644660940672627`）+ `translate(50%,50%)`，方形/圆角用角定位 `translate(25%,25%)` ✅
- 元素切换：`href` → `<a href>`；`onClick` → `<button type="button">`（fixtures 不含函数，单测覆盖）✅
- 调用方 `role`/`aria-*`/`data-*` 覆盖派生值 ✅

## 样式一致性（L3）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `circle` / `rounded` / `square` | ✅ | `--_avatar-radius`（theme 变量） |
| `wrapper` / `content` / `image` / `fallback` / `status` / `interactive` | ✅ | 逐条声明照抄；`interactive` 含 `cursor` 的 disabled 分支 |
| `loneFallback` | ✅ | `color` 默认 + `@media (forced-colors: active)` `currentColor` |
| `ring` / `groupStyles.overlap` / `groupDynamicStyles.overlap` | ✅ | 组内环与负 margin |
| `Avatar.dynamicStyles.size` / `fontSize` / `statusPositionCircle` | ⚠️ | ADR-4 已批准「类 + 内联变量」形态 |
| `initials` | ⚠️ | 官方动态 `content` 在 spec 中被提取为 `[object Object]`（提取器对动态样式中的条件对象未展开）；实现与官方同形（`content: var(--astryx-avatar-initials)` + `@supports` 变量） |
| `AvatarStatusDot.*`（dot/success/neutral/error/icon/size/iconSize） | ✅ / ⚠️ | 见 [AvatarStatusDot.md](AvatarStatusDot.md) |

## 已登记偏差

1. **内置 Tooltip（行为）**：官方 `useTooltip({placement:'above'})` 基于 Layer（portal + CSS anchor positioning + 触摸/焦点触发 + hoverable）；Tooltip/Layer 尚未移植。Vue 版 `AvatarTooltip.vue` 是最小投影：hover/focus 显示、Escape/滚动/缩放隐藏、above 定位、`role="tooltip"`；**表面样式为内联占位**（不写 SFC 样式块，避免污染 Avatar 的 L3 spec）。官方 tooltip 的触摸长按、aria-describedby 之外的可访问性细节、视觉主题未覆盖。
2. **i18n runtime（文案）**：`useComponentTranslator` 未移植，`@astryx.avatar.nameWithStatus` 内联官方英文目录默认值 `"{name}, {status}"`；自定义 locale 不生效。
3. **键盘焦点环（样式实现位置）**：官方 `focusOutlineProps.focusVisible(...)` 的声明来自共享 `utils/focusOutline.stylex.ts`，但当前 `docs/specs/css/Avatar.json` 的 `importedStyleModules` 只含 `theme.json`（提取器在 Avatar→AvatarGroup 环形依赖处停止记录导入），若在 SFC 写 `outline-*` 会被 L3 记为「多余属性」。Vue 版改为客户端在 `:focus-visible` 时写入等值内联 outline（tokens 不变、blur 恢复原值），视觉与可访问性等价；spec 修复后可改回纯 CSS。
4. **`Avatar.StatusDot` 复合挂载**：官方组件无静态子组件属性；Vue 版按 docs/02 契约额外挂载（不改动具名导出）。
5. **`status`/`icon` 的 ReactNode prop**：Vue 版分别为 `#status` 具名插槽 / 默认插槽（ADR-5）。

## 未覆盖/后续

- **parity:dom 限制**：fixtures harness 只把 `slots.default` 传给 React 侧的 children，不支持节点型 prop/具名插槽，因此：
  - `status={<AvatarStatusDot label>}` 的可访问名合成（"Jane Doe, Online"）不在 L2 中，改由 `Avatar.test.ts`（真实组件插槽）覆盖；
  - 自定义 tooltip 字符串的 `aria-describedby` 指向框架生成 id（React `_R_*` vs Vue `v-*`），L2 只归一化文档内 id，故不入 fixtures、由单测覆盖；
  - `onClick` / `as`（函数/组件）不可 JSON 序列化，按钮分支与自定义链接组件由单测覆盖。
- **图片加载失败回退**、**tooltip 显隐**属客户端行为，由 jsdom 单测覆盖；`AvatarStatusDot` 的 medium/large 尺寸档位通过 `<Avatar size>` 组合单测覆盖。
- 虚拟化/测量类行为：无。
