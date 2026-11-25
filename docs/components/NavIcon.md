# Nav Icon

> 状态：**ported** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `NavIcon`（106 行）

NavIcon is a circular icon container with an accent-colored background. Use it in navigation headers such as TopNavHeading and PageNavHeader to visually identify a section or application.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `icon` | `ReactNode` | ✅ | `` | The icon element to render inside the circular background. Should be an Icon or similar icon component. |

**关键词**：`navicon`、`iconbutton`、`toolbar icon`、`appbar icon`、`nav button`

## Vue 用法

# NavIcon（圆形导航图标）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/NavIcon/)
> `NavIcon.tsx`（~70 行）、`index.ts`、`NavIcon.doc.mjs`。
> 一致性报告：[docs/parity/NavIcon.md](../../../../../docs/parity/NavIcon.md)。

圆形强调色背景的图标容器，用于 TopNav/SideNav 的标题或 logo 区。

## 文件

| 文件 | 内容 |
| --- | --- |
| `NavIcon.vue` | 单根 `<span class="astryx-nav-icon">` + 内部 base 类 + 默认插槽 |
| `NavIcon.types.ts` | `NavIconProps` |
| `NavIcon.fixtures.ts` | parity:dom 输入（2 条） |
| `NavIcon.test.ts` | SSR 结构 + 插槽优先级 |
| `index.ts` | 导出组件/类型 |

## DOM 契约

```html
<span class="astryx-nav-icon astryx-nav-icon__base">…icon…</span>
```

- 稳定类 `astryx-nav-icon`（官方 `themeProps('nav-icon')`，无 data 属性）。
- 官方样式全部在 `styles.base`（`NavIcon.vue` 的 `<style>` 逐条照抄）：
  `display:flex; align-items:center; justify-content:center; border-radius:50%;
  background-color:var(--color-accent); color:var(--color-on-accent); flex-shrink:0;
  width/height:var(--size-element-md)`。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `icon: ReactNode` | `icon` prop（字符串）或默认插槽（元素） |
| `ref` | `defineExpose({el})` |
| `xstyle` | 普通 CSS 对象（ADR-5） |
| `className`/`style`/原生事件 | attrs 透传 |

## 已登记偏差

- 无（`icon` 的 ReactNode → 插槽映射遵循 ADR-5；parity fixtures 用字符串 prop，
  因 React 侧不接收 Vue 插槽内容）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/NavIcon   # 2 passed
node scripts/parity/parity-dom.mjs NavIcon                           # ✅ 2 / ❌ 0
node scripts/parity/parity-css.mjs NavIcon                           # keys 1 · ✅ 1 · ❌ 0
```

## 一致性

# NavIcon 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/NavIcon/NavIcon.tsx`（~70 行）
  + `NavIcon.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/NavIcon/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅
- 覆盖：fixtures 2 条（字符串 icon、空内容）。
- 已登记偏差：无。
  - 官方 `themeProps('nav-icon')` 只输出稳定类 `astryx-nav-icon`（无 data 属性），Vue 逐字符一致。
  - 官方 `styles.base` 的 9 条声明逐条翻译（含 `border-radius: 50%` 硬编码，官方源码同样硬编码）。
  - `icon: ReactNode` 在 Vue 中映射为默认插槽（ADR-5）；parity fixtures 用字符串
    prop 回退（React 侧不渲染插槽内容，因此不使用插槽 fixtures）。
- 未覆盖/后续：无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。