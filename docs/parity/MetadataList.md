# MetadataList 一致性报告

- 官方来源：`packages/core/src/MetadataList/MetadataList.tsx`（341 行）+ `MetadataListContext.tsx`（30 行）+ `MetadataList.doc.mjs`
- Vue 实现：`packages/core/src/components/MetadataList/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`MetadataList.fixtures.ts` 20 条：默认 / columns（single、multi、数字 1/2/3）/
  label position top / label width（number、CSS 字符串）/ 数字列 + label start（side-by-side 多列）/
  multi + label start / orientation horizontal（含 columns、maxNumOfItems 被忽略）/ title（文本、空字符串、数字 0）/
  maxNumOfItems（折叠、未超出）/ data-testid / title + 折叠组合。
- 验收命令与结果（本轮）：
  - `node scripts/parity/parity-dom.mjs MetadataList MetadataListItem` → fixtures 26/26 ✅
  - `node scripts/parity/parity-css.mjs MetadataList` → keys 16 · ✅ 15 · ⚠️ 1（ADR-4 已批准）· ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/MetadataList/` → 17/17 ✅

- 类型检查：`node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` → MetadataList /
  MetadataListItem 0 错误（全量仍有其它并行代理未完成文件的错误，非本人范围）。
- 契约审计：`node scripts/audit-contract.mjs` → MetadataList ✅（无阻塞/提醒）。

## DOM 一致性

```html
<div class="astryx-metadata-list" data-columns="single" data-orientation="vertical">
  <div class="astryx-metadata-list__title">Details</div>
  <dl id="…" class="astryx-metadata-list__dl astryx-metadata-list__dl--single">
    <dt class="astryx-metadata-list-item astryx-metadata-list-item__label">Name</dt>
    <dd class="astryx-metadata-list-item__value">Ada</dd>
  </dl>
  <button type="button" aria-controls="…" aria-expanded="false"
          class="astryx-metadata-list__toggle">Show more</button>
</div>
```

- 根元素 `data-columns` 逐字符对齐（`themeProps('metadata-list', {columns: String(columns), orientation})`；
  默认 `single` / `vertical` 也输出）✅
- `<dl>` / `<dt>` / `<dd>` 语义结构、`aria-controls` 指向 `<dl id>`、`aria-expanded` 布尔字符串 ✅
- 折叠切片使用官方 `Children.toArray` 语义（Vue 侧在 VNode 层 collect/slice）✅
- `title` 为 `isRenderable`（`0` 渲染、`''`/null/布尔不渲染）✅
- 稳定类只出现在根与 `MetadataListItem` 的 `dt`/包裹 `div`；内部类严格为
  `astryx-metadata-list__*` / `astryx-metadata-list-item__*`（不参与 parity）✅

## 样式映射

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `styles.root` | `.astryx-metadata-list` | `display:flex; flex-direction:column` |
| `styles.title` | `.astryx-metadata-list__title` | `margin-bottom: var(--spacing-3)` |
| `styles.dl` | `.astryx-metadata-list__dl` | `margin:0; padding:0` |
| `styles.gridSingle` | `.astryx-metadata-list__dl--single` | grid + `auto minmax(0,1fr)` + baseline |
| `styles.gridMulti` | `…--multi` | grid + `repeat(auto-fill, minmax(280px, 1fr))` |
| `styles.gridStackedSingle` | `…--stacked-single` | grid + `1fr` |
| `styles.gridStackedMulti` | `…--stacked-multi` | 同 gridMulti |
| `styles.horizontal` | `…--horizontal` | flex row + wrap |
| `dynamicStyles.gridTemplate` | `…--template` | `grid-template-columns: var(--astryx-metadata-list-grid-template-columns)` + 内联变量 |
| `styles.toggleButton` | `.astryx-metadata-list__toggle` | 14 条声明逐条照抄（含 `:is(:disabled,[aria-disabled="true"])` cursor） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `title` 的 ReactNode → `title` prop + `#title` 插槽 | Vue 惯用法（ADR-5） | 文本渲染结果一致；任意节点用插槽 |
| `children` → 默认插槽；`maxNumOfItems` 在 VNode 层切片 | Vue 无 `Children.toArray` | 行为一致（需 MetadataListItem 子节点） |
| 折叠按钮文案 `Show more` / `Show less` | ✅ 已接线共享 i18n（2026-11-25，`@astryx.metadataList.showMore/showLess` + `generated-english/MetadataList`） | 与官方英文目录逐字一致；Provider 切换 locale 时随 translator 生效 |
| `columns` 数字经 `String()` 反射 | 契约 §3.14 | 与官方字符串化一致 |
| `xstyle` 接受普通 CSS 对象；调用方 class/style 经 attrs 合并 | ADR-5 / ADR-1 | 语义等价 |

## L3 ⚠️ 说明

`gridTemplate` entry：官方是 StyleX 动态样式函数（`gridTemplateColumns` 运行时值），Vue 版按
ADR-4 的已批准形态「内联 CSS 变量 + 类规则」实现；parity:css 判定为已批准模式。

## 未覆盖 / 后续

- `MetadataList` 与 `MetadataListItem` 组合后的 **stacked / side-by-side 上下文布局** 无法由
  parity fixtures 表达（fixtures 的元素 schema 只能渲染原生元素，不能渲染 Vue 组件），由
  `MetadataList.test.ts` 的 mount 用例覆盖（stacked 包裹 div、horizontal 强制 stacked、icon 槽、xstyle）。
- `title` / `icon` 传 VNode / 组件（非文本）的 SSR 形态由 `NodeContent` 覆盖，未进入 parity fixtures
  （fixtures 禁止非 JSON 可序列化值）。
