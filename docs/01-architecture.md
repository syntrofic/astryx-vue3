# 架构决策（ADR）

## ADR-1：CSS 契约照搬，而非引入 StyleX

**背景**：官方组件用 `@stylexjs/stylex` 编写样式，编译为**原子类**（`.x1abc{...}`）。
StyleX 无 Vue 编译器支持（只支持 React 的编译期转换）。

**决策**：不引入 StyleX。Vue 版把官方 `stylex.create()` 的**声明逐条翻译**成普通 CSS，
选择器使用官方本就存在的**稳定类名 + data 属性契约**：

```html
<!-- 官方 themeProps('button', {variant:'primary', size:'sm'}) 产出 -->
<button class="astryx-button" data-variant="primary" data-size="sm">
```

我们的组件**必须**在根元素上产出完全相同的 `class="astryx-<kebab-name>"` 与 `data-*` 反射属性。
这样带来三个直接收益：

1. **官方主题 CSS 可直接复用**（它只依赖令牌变量与 `.astryx-*[data-*]` 选择器）。
2. 消费者用 `className` / CSS 覆写组件时的行为与官方一致（官方文档承诺的覆写方式）。
3. 视觉一致性可通过「声明级」校验验证，不需要人肉比对截图。

**代价**：失去 StyleX 的原子化去重与编译期优化（CSS 体积略大）。对本项目不影响正确性。

## ADR-2：令牌与主题 CSS 逐字节 vendor

官方 `theme-*/dist/theme.css` 是纯 CSS（令牌定义 + 组件主题覆盖），MIT 许可。
我们**原样复制**，不重写：

- `packages/theme-neutral/src/theme.css` ← 官方 `@astryxdesign/theme-neutral/dist/theme.css`
- 其余 6 套主题（butter / chocolate / gothic / matcha / stone / y2k）各自一个包，同样 vendor（共 7 套）
- `packages/core/src/styles/reset.css` ← 官方 `src/reset.css`
- `packages/core/src/styles/fonts.css` ← 官方字体定义（如主题包提供）

复制文件首行保留版权声明，并在 `packages/*/README.md` 注明来源与版本（0.7.17）与许可（MIT）。

**理由**：令牌值（114 个颜色变量 + 间距/字号/圆角/阴影/动效）与 `defineTheme` 派生逻辑是官方设计的核心，
重写即引入偏差；vendor 让「换主题 = 换一个 CSS 文件」与官方行为完全一致。

## ADR-3：级联层（@layer）与官方保持同一顺序

官方三张样式表：`reset` → `astryx-base` → `astryx-theme`，每个文件自己注册顺序。
我们的分发保持一致：

```
@syntrofic/core/reset.css     → @layer reset
@syntrofic/core/styles.css    → @layer astryx-base   （组件样式，由 SFC 构建产出）
@syntrofic/theme-<name>/theme.css → @layer astryx-theme （主题覆盖）
```

每个 SFC 的 `<style>` 必须用 `@layer astryx-base { ... }` 包裹，选择器从 `.astryx-<name>` 起，
尽量单类/`data-`属性选择器；需要后代选择器时用 `:where()` 降特异度，保证消费者的无层 CSS 依然胜出。

## ADR-4：动态样式「镜像官方编译形态」

官方 StyleX 动态样式（`stylex.create({ratio: (n) => ({aspectRatio: n})})`）的编译产物**不总是同一种形态**：

- 大多数属性 → 「类声明 + 内联 CSS 变量」：`class` 内 `aspect-ratio: var(--x1abc)`，元素上内联 `--x1abc: 1.777`。
- 部分属性（实测：`-webkit-line-clamp` 等浏览器前缀/特殊属性）→ **直接内联属性**：元素上 `style="-webkit-line-clamp:2"`。

Vue 版必须**逐组件镜像官方的实际形态**，因为 `parity:dom` 会比较元素 `style` 属性：

```vue
<!-- 官方形态是「类 + 变量」时（如 AspectRatio） -->
<div class="astryx-aspect-ratio" :style="{'--astryx-aspect-ratio': ratio}">
```
```css
@layer astryx-base { .astryx-aspect-ratio { aspect-ratio: var(--astryx-aspect-ratio); } }
```

```ts
// 官方形态是内联属性时（如 Text 的 maxLines），必须内联，不要包变量
const style = computed(() => (props.maxLines ? {'-webkit-line-clamp': String(props.maxLines)} : undefined));
```

判定方法：先读官方组件源码里动态样式的 key，再看 `parity:dom` 报的 `@style` 差异；两者不一致时以官方编译产物为准。
变量名可读化（`--astryx-<component>-<key>`）；变量**不**改变「内联 vs 类」的形态。

## ADR-5：API 形状

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| props 名与类型 | 同名同类型（`<script setup lang="ts">` + 显式 `withDefaults`） | 类型定义放 `*.types.ts`，与官方 `.d.ts` 对齐 |
| `children` | 默认插槽（slot） | 内容型组件 |
| 函数型 children / render prop | 作用域插槽（scoped slot），槽参数与 React 回调参数一致 | 如 `renderItem` 类 API |
| 复合组件（`Card.Header`） | 独立命名导出 `CardHeader`，同时挂到 `Card.Header` | 保持官方用法可迁移 |
| 原生 DOM 事件（`onClick` 等） | 不声明 emits，靠 attrs 透传到根元素（Vue 会把 `onClick` 绑为原生监听） | 与 React 行为等价 |
| 非原生回调（`onOpenChange`/`onChange(value)` 等） | `emit('openChange', ...)` —— **emit 名与官方回调名去掉 `on` 前缀后完全一致**，载荷与官方签名一致 | 模板里 `@open-change`、JSX 里 `onOpenChange` 都可用 |
| 受控值（`value` + `onChange`） | 保留 `value` prop 与 `update:value` 事件（支持 `v-model:value`）；单值组件同时支持 `v-model`（`modelValue`） | 每个组件在 README 写明 |
| `ref` 转发 | `defineExpose({...})`，暴露与官方 `ref` 相同的方法（`focus`/`blur`/`open`…） | 必要时 `expose` 根元素 |
| `xstyle` | 接受普通 CSS 属性对象/数组，合并进根元素内联样式 | 官方是 StyleX 编译产物，Vue 无对应物；语义等价 |
| Context | `provide`/`inject` + 类型化 `InjectionKey` | 放组件目录 `context.ts` |
| Portal | `<Teleport>` | Layer/Popover/Dialog 等 |
| `useId` | `useId()`（Vue 3.5+） | |

## ADR-6：hooks / composables 的移植

官方内部 hooks 目录：`src/hooks/*`、`Layer/useLayer.tsx`、`Interaction/*` 等。移植原则：

- 纯逻辑 hooks（useControllableState、useFocusTrap、useLayer、useRovingTabIndex…）→ `packages/core/src/composables/*.ts`，
  **一份实现全库共享**，接口与官方 hook 参数/返回值同名同义。
- 依赖 React 渲染模型的（`useSyncExternalStore`、`useTransition`）→ 用 Vue 等价物（`shallowRef`/`watchEffect`），
  在 `docs/parity/<Name>.md` 记录语义差异。
- 依赖 DOM 测量的（`useResizeObserver`、`useIntersectionObserver`）→ composable 内自管理生命周期，SSR 安全（`onMounted` 内才访问 DOM）。

## ADR-7：质量门禁

每个组件合入必须同时满足：

1. `pnpm typecheck` 通过（strict + `noUncheckedIndexedAccess`）。
2. `pnpm test` 中该组件的 SSR 冒烟用例 + 变体快照用例通过。
3. `pnpm parity:css -- <Name>` 声明级一致（或 `docs/parity/<Name>.md` 中登记并说明已批准偏差）。
4. `pnpm parity:dom -- <Name>` DOM 归一化一致（同上）。
5. 组件目录 `README.md` 写明：官方来源文件、API 映射（含 slots/events/model）、已登记偏差、示例。

## 已知偏差（全局，登记在此，勿重复登记）

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 编译期原子类 | Vue 无 StyleX 编译器 | 类名可读化；CSS 总体积略增；不影响视觉与主题 |
| `xstyle` 接受普通 CSS 对象而非 StyleXStyles | 语义等价替代 | 迁移时 `xstyle={stylex.create(...)}` 需改为对象 |
| 类名可读化（`.astryx-button__icon` 等内部类） | 官方内部原子类名不稳定、文档不建议依赖 | 文档化的稳定类名与 data 属性保持完全一致 |
| 官方 `createLayerScopedContext`（Layer 边界上下文复位）未移植 | Vue provide/inject 无等价边界复位钩子 | 嵌套 Layer 边界的上下文不重置，逐组件在 parity 文档登记 |
| 触摸手势/测量运行时（`gestures`、`utils/hitArea`、`useMenuPress`、安全三角 hover 等）未作为共享子系统移植 | 官方为 ~1.2 万行手势内核 + 测量层 | 相关组件退化为 pointer/click 等价实现并登记 TEMP-PENDING；**见 [09-known-gaps.md](09-known-gaps.md)** |
| 部分子系统已移植但组件未接线（Tooltip、i18n、Indicator、List、Item 等） | 先按组件批次落地、后续接线 | 组件 README / parity 文档按「子系统已移植，组件未接线」登记；**不是子系统缺失** |
| 复杂虚拟化/测量组件的残余（Table 首帧窗口化、Chat 软键盘、Item Swipe、Lightbox pager 等） | 依赖 React 渲染模型或尚未移植的子系统 | 逐条在 parity 文档与 [09-known-gaps.md](09-known-gaps.md) 登记 |
