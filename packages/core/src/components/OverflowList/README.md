# OverflowList（溢出收起列表）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/OverflowList/)
> `OverflowList.tsx`（~470 行）、`OverflowList.doc.mjs`、`index.ts`。
> 一致性报告：[docs/parity/OverflowList.md](../../../../../docs/parity/OverflowList.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `OverflowList.vue` | 隐藏测量容器 + 可见容器 + 溢出指示器插槽 + 全部样式声明 |
| `OverflowList.types.ts` | `OverflowListProps` / `OverflowItem` |
| `OverflowList.fixtures.ts` | parity:dom 输入（8 条，子项用元素 schema） |
| `OverflowList.test.ts` | 3 用例：双容器 SSR、gap 类、`#overflow` 测量副本 |
| `index.ts` | 导出组件/类型 |

## DOM 契约

```html
<div aria-hidden="true" inert class="<内部 measure 类>">全部子项 + 指示器测量副本</div>
<div class="astryx-overflow-list">
  可见子项 …
  <!-- 溢出指示器：collapseFrom='start' 时在最前，'end' 时在最后 -->
</div>
```

- 稳定类 `astryx-overflow-list`（官方 `themeProps('overflow-list')`，无 data 属性）。
- 隐藏测量容器：`aria-hidden="true"` + `inert`，渲染全部子项（与官方逐字符一致）；
  提供 `#overflow` 时额外渲染一个指示器测量副本（官方 `measureIndicator`）。
- `gap` 反射为内部 gap 类（`.astryx-overflow-list__<step>`）；
  `behavior='observeParent'` 且有溢出时加 `fill-parent` 类；`maxRows>1` 时加
  `height` 类（`max-height: var(--astryx-overflow-list-max-height)`，运行时写入）。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `children: ReactNode` | 默认插槽 |
| `gap` / `minVisibleItems` / `maxVisibleItems` / `maxRows` / `collapseFrom` / `behavior` | 同名 |
| `overflowRenderer(overflowItems)` | `#overflow` 作用域插槽，槽参数为 `OverflowItem[]`（与官方回调参数一致） |
| `onOverflowChange(items)` | `onOverflowChange` prop（`@overflow-change`） |
| `ref` | `defineExpose({el, refresh})` |
| `xstyle` / attrs | `xstyle` → 普通 CSS 对象；其余透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 溢出测量 | 已接源码 | 共享尺寸观察器测量隐藏副本、指示器和多行行高，并按配置观察容器或父容器。 |
| 溢出变化回调 | 已接源码 | 溢出集合变化时调用当前回调。 |
| 动态 `inlineSizes`（floor/preferred 宽度） | 未覆盖 | 官方用测量结果写入 flex-basis；Vue 版靠 `overflow:hidden` + 截断子项。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/OverflowList   # 3 passed
node scripts/parity/parity-dom.mjs OverflowList                           # ✅ 8 / ❌ 0
node scripts/parity/parity-css.mjs OverflowList                           # keys 19 · ✅ 16 · ⚠️ 3 · ❌ 0
```
