# 静默 prop 缺口审计（Silent Props Audit）

> 目标：找出「`defineProps` / `interface XxxProps` 声明了，但实现代码根本不读」的**假实现 prop**（用户可传、无效果）。
> 生成命令：`node scripts/audit-silent-props.mjs`；生成时间：2026-11-24 19:37:18 UTC。
> 性质：**只读审计**——本次唯一产物是 `scripts/audit-silent-props.mjs` 与本文件，未改动任何组件代码。
> 关联：[docs/09-known-gaps.md](09-known-gaps.md)（G#/W10-A##）、[docs/10-todo.md](10-todo.md)、[docs/02-porting-conventions.md](02-porting-conventions.md)。

## 0. 结论摘要

| 指标 | 数量 |
| --- | ---: |
| 扫描组件目录 | 107 |
| 扫描 `.vue`（含 `defineProps` 运行时声明） | 245 |
| 运行时 prop 声明总数（按「目录/prop」去重） | 2104 |
| **完全未被消费（A 类）** | **141** |
| ├─ 其中有登记（README/parity/注释点名过） | 37 |
| ├─ **真·静默未登记（官方已实现、文档未点名）** | **37** |
| ├─ Vue 机制映射 / BaseProps / 内部适配器（不算用户缺口） | 59 |
| 接受但降级（C 类：已读取 + 有登记） | 81 |
| 仅整对象透传（无法逐 prop 验证，未计入静默） | 113 |
| 类型面：成员从运行时名单丢失 | 0 |
| 非组件 props 的 `*Props` 公共类型（正常形态） | 56 |
| 官方核对（A 类）：官方已实现 / 官方也 no-op / 官方无此 prop | 178 / 2 / 12 |
| `compileScript` 解析失败 | 0 |

**一句话结论**：在 2104 个运行时 prop 中，**141 个**被接受但实现代码零读取。
经官方源码交叉核对，其中 **122 个官方真实实现而我们漏读/漏接**；
再剔除 Vue 机制映射（`children`→插槽、`handleRef`→`defineExpose`、`data-*` 别名）、BaseProps 三件套与内部适配器后，
**37 个是文档完全未登记、用户可感知的真·静默缺口**。最严重的是 **Markdown 流式/插件家族**（`isStreaming` / `plugins` / `inlinePlugins` / `codeLanguages` / `autolink`，G14），
其次是 Selector 的 `isReadOnly`/`placement`、MultiSelector `renderTrigger`、SideNavItem `selectedIcon`/`as`/`actions`、List `reorderable`、Table `contextMenuActions` 等。

**三类主缺口（用户可见 > 纯视觉 > 内部）**：

1. **状态/行为缺失**：`isStreaming`、`plugins`、`isReadOnly`、`placement`、`reorderable`、`contextMenuActions`、`renderTrigger`、`presentation` —— prop 直接决定行为/交互，传了等于没传；
2. **渲染内容缺失**：`selectedIcon`、`labelIcon`、`startIcon`、`actions`、`as`、`children`（映射类除外）—— 用户能看到「少了一块」；
3. **样式别名静默失效**：`style`/`className`/`xstyle`、`controlXstyle`/`controlClassName` 等 —— 官方 BaseProps/Field 家族承诺的样式入口在部分组件无效。

## 1. 审计口径与方法

### 1.1 「消费」判定（任一证据即视为已实现）

1. 脚本显式读取：`props.x` / `props['x']` / `toRef(props, 'x')`；
2. 解构读取：`const {x} = props` / `const {x} = toRefs(props)` / `const {x, ...rest} = props`（`rest` 再展开 → 整对象透传）；
3. 模板表达式引用：`{{ x }}`、`:foo="x"`、`v-if="x"`、`@click="x()"`、模板里的 `props.x` / `props['x']`；
4. 事件通道：`emit('x')` 命中声明的 `onX` 回调 prop（Vue 的 `emit` 会调用 vnode props 上的 `onX`，不是死 prop）；
5. 整对象透传：`<Child v-bind="props">` / `v-bind="$props"` / `{...props}` / `useXxx(props)`（标注为 passthrough，不判静默）。

**不计为消费**：JSDoc / 注释、`interface`/`type` 声明、`*.types.ts`、测试、fixtures、props 声明本身、`withDefaults` 默认值表、纯字符串。

### 1.2 运行时 prop 名单来源

用 `vue/compiler-sfc` 的 `compileScript({inlineTemplate: true})` 编译每个 `.vue`，从产物 `_defineComponent({props: {...}})` 取**真实运行时 prop 名**；`extends BaseProps` / `Omit<>` / 交叉类型 / `withDefaults` 都按 Vue 实际行为展开（不是手写类型解析）。
模板证据在 `compileScript` **之前**采集——编译会就地改写模板 AST 表达式（`label` → `__props.label`），改写后的 AST 不能当作用户模板的引用依据。

### 1.3 分类

| 类别 | 定义 | 处理 |
| --- | --- | --- |
| **A. 完全未被消费** | `defineProps` 接受、运行时可传，但同目录实现零读取 | 真缺口，§2 全量 + §3 未登记重点 |
| **B. 只在类型里出现** | `*Props` 成员从未进入任何 `defineProps` 链 | 只用 defineProps 链判定；render-prop/配置类型不算缺口（§8.3） |
| **C. 接受但降级** | 有读取证据，但 README/parity/注释登记其语义不完整 | §4 按编号列出 |
| 映射 / BaseProps / 内部适配器 | `children`→插槽、`handleRef`→`defineExpose`、`data-*` React 别名、`style/className/xstyle`、内部 `*Field` 适配器套装 | 不算用户缺口，但单独审计（§5–§7） |

### 1.4 官方交叉核对

对每个 A 类 prop，在官方 `src/<Name>/*.tsx` 用同一套 TS AST 引用检测判定：

- `✅ 官方已实现`：官方在表达式位置读取该 prop（我们侧是真缺口 / 漏接）；
- `↪️ 官方整对象透传`：官方靠 `{...props}`/`{...rest}` 委派（需确认 Vue 侧也委派）；
- `⚠️ 官方也仅声明 / 解构未读`：官方也只声明不读 → **不算 parity 缺口**；
- `➖ 官方无此 prop`：Vue 映射形态 / 内部实现 prop / 跨文件通用 prop，需人工确认。

## 2. 完全未被消费的 props（A 类 · 全量）

共 **141** 个（按「目录/prop」去重）。「家族」列用于区分真缺口与 Vue 机制映射/内部适配器；按严重度排序（用户可见行为 > 视觉 > 内部）。

| # | 组件 | prop | 声明处 | 家族 | 登记（TEMP-PENDING/G#） | 官方 |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | CheckboxInput | `labelIcon` | packages/core/src/components/CheckboxInput/CheckboxInput.vue | 未归类 | 已登记 @ docs/parity/CheckboxInput.md:69<br>已登记 @ docs/parity/CheckboxInput.md:74<br>已登记 @ packages/core/src/components/CheckboxInput/README.md:79<br>📌 人工核定 | ✅ 官方已实现 |
| 2 | DateTimeInput | `controlXstyle` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | Field 样式别名 | 📌 人工核定 | ✅ 官方已实现 |
| 3 | BottomSheet | `onCancel` | packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue | 事件回调 prop | — | ✅ 官方已实现 |
| 4 | Chat | `onClick` | packages/core/src/components/Chat/ChatSendButton.vue | 事件回调 prop | — | ✅ 官方已实现 |
| 5 | DateInput | `onEntryErrorChange` | packages/core/src/components/DateInput/TouchDateField.vue | 事件回调 prop | — | ✅ 官方已实现 |
| 6 | Chat | `debounceMs` | packages/core/src/components/Chat/ChatComposerInput.vue | 未归类 | — | ✅ 官方已实现 |
| 7 | CheckboxList | `controlClassName` | packages/core/src/components/CheckboxList/CheckboxList.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 8 | ComplexSelector | `controlClassName` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 9 | ComplexSelector | `controlStyle` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 10 | ComplexSelector | `controlXstyle` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 11 | DateInput | `nativePicker` | packages/core/src/components/DateInput/NativeDateField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 12 | DateInput | `nativePicker` | packages/core/src/components/DateInput/TouchDateField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 13 | DateInput | `presentation` | packages/core/src/components/DateInput/NativeDateField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 14 | DateInput | `presentation` | packages/core/src/components/DateInput/TouchDateField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 15 | DateRangeInput | `controlXstyle` | packages/core/src/components/DateRangeInput/DateRangeInput.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 16 | ComplexSelector | `disabledMessage` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | Tooltip 未接线 | 已登记 @ packages/core/src/components/ComplexSelector/README.md:36 | ✅ 官方已实现 |
| 17 | ContextMenu | `presentation` | packages/core/src/components/ContextMenu/ContextMenu.vue | 自适应呈现未接线 | 已登记 @ packages/core/src/components/ContextMenu/README.md:42 | ✅ 官方已实现 |
| 18 | DateRangeInput | `autoCapitalize` | packages/core/src/components/DateRangeInput/DateRangeInput.vue | 未归类 | — | ➖ 官方无此 prop |
| 19 | DateRangeInput | `enterKeyHint` | packages/core/src/components/DateRangeInput/DateRangeInput.vue | 未归类 | — | ➖ 官方无此 prop |
| 20 | DateRangeInput | `inputMode` | packages/core/src/components/DateRangeInput/DateRangeInput.vue | 未归类 | — | ➖ 官方无此 prop |
| 21 | Calendar | `handleRef` | packages/core/src/components/Calendar/Calendar.vue | Vue 映射：ref 回调→defineExpose | 📌 G15 | ✅ 官方已实现 |
| 22 | BottomSheet | `children` | packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 23 | DateInput | `calendar` | packages/core/src/components/DateInput/NativeDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 24 | DateInput | `entryErrorBehavior` | packages/core/src/components/DateInput/NativeDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 25 | DateInput | `entryErrorBehavior` | packages/core/src/components/DateInput/TouchDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 26 | DateInput | `isLooping` | packages/core/src/components/DateInput/PickerWheel.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 27 | DateInput | `numberOfMonths` | packages/core/src/components/DateInput/NativeDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 28 | DateInput | `numberOfMonths` | packages/core/src/components/DateInput/TouchDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 29 | DateInput | `weekStartsOn` | packages/core/src/components/DateInput/NativeDateField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 30 | Chat | `className` | packages/core/src/components/Chat/ChatComposerInput.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 31 | Chat | `className` | packages/core/src/components/Chat/ChatSendButton.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 32 | Chat | `style` | packages/core/src/components/Chat/ChatComposerInput.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 33 | CheckboxInput | `className` | packages/core/src/components/CheckboxInput/CheckboxInput.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 34 | CheckboxInput | `style` | packages/core/src/components/CheckboxInput/CheckboxInput.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 35 | CheckboxList | `className` | packages/core/src/components/CheckboxList/CheckboxList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 36 | CheckboxList | `style` | packages/core/src/components/CheckboxList/CheckboxList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 37 | CheckboxList | `style` | packages/core/src/components/CheckboxList/CheckboxListItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 38 | CheckboxList | `xstyle` | packages/core/src/components/CheckboxList/CheckboxList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 39 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteEmpty.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 40 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteFooter.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 41 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteGroup.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 42 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteInput.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 43 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 44 | CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 45 | DateInput | `keptDay` | packages/core/src/components/DateInput/MonthYearWheels.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 46 | DateInput | `nativePicker` | packages/core/src/components/DateInput/DateInputPointerField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 47 | DateInput | `presentation` | packages/core/src/components/DateInput/DateInputPointerField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 48 | DateTimeInput | `controlXstyle` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | Field 样式别名 | 📌 人工核定 | ✅ 官方已实现 |
| 49 | DateTimeInput | `controlXstyle` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | Field 样式别名 | 📌 人工核定 | ✅ 官方已实现 |
| 50 | DateTimeInput | `disabledMessage` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | Tooltip 未接线 | 已登记 @ docs/parity/DateTimeInput.md:43<br>已登记 @ packages/core/src/components/DateTimeInput/README.md:90<br>📌 W10-A01 | ✅ 官方已实现 |
| 51 | DateTimeInput | `disabledMessage` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | Tooltip 未接线 | 已登记 @ docs/parity/DateTimeInput.md:43<br>已登记 @ packages/core/src/components/DateTimeInput/README.md:90<br>📌 W10-A01 | ✅ 官方已实现 |
| 52 | DropdownMenu | `onClick` | packages/core/src/components/DropdownMenu/DropdownMenu.vue | 事件回调 prop | — | ✅ 官方已实现 |
| 53 | DateTimeInput | `onEntryErrorChange` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 事件回调 prop | 已登记 @ docs/parity/DateTimeInput.md:58 | ✅ 官方已实现 |
| 54 | DateTimeInput | `nativeMode` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 55 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 56 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 57 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 58 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 59 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 60 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 61 | DropdownMenu | `aria-labelledby` | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue | 未归类 | — | ✅ 官方已实现 |
| 62 | DropdownMenu | `menuWidth` | packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue | 未归类 | — | ✅ 官方已实现 |
| 63 | DropdownMenu | `presentation` | packages/core/src/components/DropdownMenu/DropdownMenu.vue | 自适应呈现未接线 | 已登记 @ docs/parity/DropdownMenu.md:116<br>已登记 @ packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue:118 | ✅ 官方已实现 |
| 64 | DropdownMenu | `presentation` | packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue | 自适应呈现未接线 | 已登记 @ docs/parity/DropdownMenu.md:116<br>已登记 @ packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue:118 | ✅ 官方已实现 |
| 65 | DropdownMenu | `ariaLabelledby` | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue | 未归类 | — | ↪️ 官方整对象透传 |
| 66 | DateTimeInput | `calendar` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 67 | DateTimeInput | `numberOfMonths` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 68 | DateTimeInput | `numberOfMonths` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 69 | DateTimeInput | `timeIncrement` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 70 | DateTimeInput | `timeIncrement` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 71 | DateTimeInput | `timeOptionInterval` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 72 | DateTimeInput | `timeOptionInterval` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 73 | DateTimeInput | `weekStartsOn` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 74 | DropdownMenu | `children` | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 75 | DropdownMenu | `children` | packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 76 | DateTimeInput | `entryErrorBehavior` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 内部适配器 props | 已登记 @ docs/parity/DateTimeInput.md:41<br>已登记 @ packages/core/src/components/DateTimeInput/README.md:88 | ✅ 官方已实现 |
| 77 | DateTimeInput | `entryErrorBehavior` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | 内部适配器 props | 已登记 @ docs/parity/DateTimeInput.md:41<br>已登记 @ packages/core/src/components/DateTimeInput/README.md:88 | ✅ 官方已实现 |
| 78 | DateTimeInput | `entryErrorBehavior` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 内部适配器 props | 已登记 @ docs/parity/DateTimeInput.md:41<br>已登记 @ packages/core/src/components/DateTimeInput/README.md:88 | ✅ 官方已实现 |
| 79 | Dialog | `style` | packages/core/src/components/Dialog/Dialog.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 80 | Dialog | `style` | packages/core/src/components/Dialog/DialogHeader.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 81 | Drawer | `style` | packages/core/src/components/Drawer/Drawer.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 82 | Drawer | `style` | packages/core/src/components/Drawer/DrawerHeader.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 83 | DropdownMenu | `className` | packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 84 | DropdownMenu | `className` | packages/core/src/components/DropdownMenu/DropdownMenuItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 85 | DropdownMenu | `className` | packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 86 | Field | `style` | packages/core/src/components/Field/InputClearButton.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 87 | DropdownMenu | `data-testid` | packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 88 | DropdownMenu | `data-testid` | packages/core/src/components/DropdownMenu/DropdownMenuItem.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 89 | DropdownMenu | `data-testid` | packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 90 | Dialog | `data-testid` | packages/core/src/components/Dialog/Dialog.vue | React 别名：data-* | — | ↪️ 官方整对象透传 |
| 91 | Drawer | `data-testid` | packages/core/src/components/Drawer/Drawer.vue | React 别名：data-* | — | ➖ 官方无此 prop |
| 92 | Markdown | `plugins` | packages/core/src/components/Markdown/Markdown.vue | 未归类 | 已登记 @ packages/core/src/components/Markdown/README.md:76<br>已登记 @ packages/core/src/components/Markdown/README.md:111<br>📌 G14 | ✅ 官方已实现 |
| 93 | Markdown | `inlinePlugins` | packages/core/src/components/Markdown/Markdown.vue | 未归类 | 已登记 @ packages/core/src/components/Markdown/README.md:76<br>📌 G14 | ✅ 官方已实现 |
| 94 | Markdown | `codeLanguages` | packages/core/src/components/Markdown/Markdown.vue | 未归类 | 已登记 @ docs/parity/Markdown.md:58<br>已登记 @ docs/parity/Markdown.md:94<br>已登记 @ packages/core/src/components/Markdown/README.md:76<br>已登记 @ packages/core/src/components/Markdown/README.md:114<br>📌 G14 | ✅ 官方已实现 |
| 95 | Markdown | `autolink` | packages/core/src/components/Markdown/Markdown.vue | 未归类 | 已登记 @ docs/parity/Markdown.md:58<br>已登记 @ packages/core/src/components/Markdown/README.md:76<br>📌 G14 | ✅ 官方已实现 |
| 96 | List | `reorderable` | packages/core/src/components/List/List.vue | 未归类 | 已登记 @ packages/core/src/components/List/README.md:53<br>已登记 @ packages/core/src/components/List/List.vue:41<br>📌 W10-A11 | ✅ 官方已实现 |
| 97 | MultiSelector | `renderTrigger` | packages/core/src/components/MultiSelector/MultiSelector.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 98 | NumberInput | `labelIcon` | packages/core/src/components/NumberInput/NumberInput.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 99 | Pagination | `as` | packages/core/src/components/Pagination/Pagination.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 100 | Selector | `isReadOnly` | packages/core/src/components/Selector/SelectorControl.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 101 | Selector | `placement` | packages/core/src/components/Selector/SelectorControl.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 102 | SideNav | `actions` | packages/core/src/components/SideNav/SideNavItem.vue | 未归类 | 已登记 @ packages/core/src/components/SideNav/README.md:87<br>已登记 @ packages/core/src/components/SideNav/SideNavItem.vue:44<br>📌 W10-A10 | ✅ 官方已实现 |
| 103 | SideNav | `as` | packages/core/src/components/SideNav/SideNavItem.vue | 未归类 | 已登记 @ docs/parity/SideNav.md:17<br>已登记 @ packages/core/src/components/SideNav/README.md:87<br>📌 W10-A10 | ✅ 官方已实现 |
| 104 | SideNav | `selectedIcon` | packages/core/src/components/SideNav/SideNavItem.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 105 | Table | `contextMenuActions` | packages/core/src/components/Table/TableCell.vue | 未归类 | 已登记 @ packages/core/src/components/Table/README.md:129<br>已登记 @ packages/core/src/components/Table/TableCell.vue:28<br>📌 W10-A09 | ✅ 官方已实现 |
| 106 | Table | `contextMenuActions` | packages/core/src/components/Table/TableHeaderCell.vue | 未归类 | 已登记 @ packages/core/src/components/Table/README.md:129<br>已登记 @ packages/core/src/components/Table/TableCell.vue:28<br>📌 W10-A09 | ✅ 官方已实现 |
| 107 | TimeInput | `presentation` | packages/core/src/components/TimeInput/TimeInput.vue | 自适应呈现未接线 | 已登记 @ packages/core/src/components/TimeInput/README.md:33<br>已登记 @ packages/core/src/components/TimeInput/TimeInput.vue:99<br>📌 W10-A03 | ✅ 官方已实现 |
| 108 | Typeahead | `menu` | packages/core/src/components/Typeahead/Typeahead.vue | 未归类 | 已登记 @ packages/core/src/components/Typeahead/BaseTypeahead.vue:122<br>📌 人工核定 | ✅ 官方已实现 |
| 109 | Typeahead | `startIcon` | packages/core/src/components/Typeahead/Typeahead.vue | 未归类 | 📌 人工核定 | ✅ 官方已实现 |
| 110 | OverflowList | `onOverflowChange` | packages/core/src/components/OverflowList/OverflowList.vue | 事件回调 prop | 已登记 @ packages/core/src/components/OverflowList/README.md:50 | ✅ 官方已实现 |
| 111 | MultiSelector | `controlClassName` | packages/core/src/components/MultiSelector/MultiSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 112 | MultiSelector | `controlStyle` | packages/core/src/components/MultiSelector/MultiSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 113 | MultiSelector | `controlXstyle` | packages/core/src/components/MultiSelector/MultiSelector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 114 | MultiSelector | `indicatorPosition` | packages/core/src/components/MultiSelector/MultiSelector.vue | 未归类 | — | ✅ 官方已实现 |
| 115 | OverflowList | `overflowRenderer` | packages/core/src/components/OverflowList/OverflowList.vue | 未归类 | — | ✅ 官方已实现 |
| 116 | Popover | `presentation` | packages/core/src/components/Popover/PopoverSurface.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 117 | PowerSearch | `config` | packages/core/src/components/PowerSearch/PowerSearchToken.vue | 未归类 | — | ✅ 官方已实现 |
| 118 | PowerSearch | `presentation` | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue | 自适应呈现未接线 | — | ✅ 官方已实现 |
| 119 | Selector | `controlClassName` | packages/core/src/components/Selector/Selector.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 120 | Table | `scrollWrapper` | packages/core/src/components/Table/Table.vue | 未归类 | — | ✅ 官方已实现 |
| 121 | Tokenizer | `controlClassName` | packages/core/src/components/Tokenizer/Tokenizer.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 122 | Tokenizer | `renderToken` | packages/core/src/components/Tokenizer/Tokenizer.vue | 未归类 | — | ✅ 官方已实现 |
| 123 | TreeList | `aria-labelledby` | packages/core/src/components/TreeList/TreeList.vue | 未归类 | — | ✅ 官方已实现 |
| 124 | Typeahead | `controlClassName` | packages/core/src/components/Typeahead/Typeahead.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 125 | Typeahead | `controlStyle` | packages/core/src/components/Typeahead/Typeahead.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 126 | Typeahead | `controlXstyle` | packages/core/src/components/Typeahead/Typeahead.vue | Field 样式别名 | — | ✅ 官方已实现 |
| 127 | Typeahead | `disabledMessage` | packages/core/src/components/Typeahead/Typeahead.vue | Tooltip 未接线 | — | ✅ 官方已实现 |
| 128 | Typeahead | `group` | packages/core/src/components/Typeahead/TypeaheadItem.vue | 未归类 | — | ✅ 官方已实现 |
| 129 | Typeahead | `hasAutoFocus` | packages/core/src/components/Typeahead/BaseTypeahead.vue | 未归类 | — | ✅ 官方已实现 |
| 130 | MultiSelector | `disabledMessage` | packages/core/src/components/MultiSelector/MultiSelector.vue | Tooltip 未接线 | 已登记 @ docs/parity/MultiSelector.md:40 | ✅ 官方已实现 |
| 131 | MultiSelector | `hasCreate` | packages/core/src/components/MultiSelector/MultiSelector.vue | 未归类 | 已登记 @ packages/core/src/components/MultiSelector/README.md:40<br>已登记 @ packages/core/src/components/MultiSelector/MultiSelector.vue:171 | ✅ 官方已实现 |
| 132 | SegmentedControl | `disabledMessage` | packages/core/src/components/SegmentedControl/SegmentedControl.vue | Tooltip 未接线 | 已登记 @ docs/parity/SegmentedControl.md:26<br>已登记 @ packages/core/src/components/SegmentedControl/README.md:38<br>已登记 @ packages/core/src/components/SegmentedControl/README.md:65<br>已登记 @ packages/core/src/components/SegmentedControl/SegmentedControl.vue:47 | ✅ 官方已实现 |
| 133 | Selector | `disabledMessage` | packages/core/src/components/Selector/Selector.vue | Tooltip 未接线 | 已登记 @ packages/core/src/components/Selector/README.md:63 | ✅ 官方已实现 |
| 134 | SideNav | `collapsible` | packages/core/src/components/SideNav/SideNavCollapseButton.vue | 未归类 | 已登记 @ docs/parity/SideNav.md:17<br>已登记 @ packages/core/src/components/SideNav/README.md:87 | ✅ 官方已实现 |
| 135 | SideNav | `collapsible` | packages/core/src/components/SideNav/SideNavItem.vue | 未归类 | 已登记 @ docs/parity/SideNav.md:17<br>已登记 @ packages/core/src/components/SideNav/README.md:87 | ✅ 官方已实现 |
| 136 | TimeInput | `nativePicker` | packages/core/src/components/TimeInput/TimeInput.vue | 自适应呈现未接线 | 已登记 @ packages/core/src/components/TimeInput/README.md:33<br>已登记 @ packages/core/src/components/TimeInput/TimeInput.vue:99 | ✅ 官方已实现 |
| 137 | TreeList | `animatedLayout` | packages/core/src/components/TreeList/TreeList.vue | 未归类 | W10-A06 @ docs/parity/TreeList.md:38<br>W10-A06 @ docs/parity/TreeList.md:44<br>已登记 @ packages/core/src/components/TreeList/README.md:75 | ✅ 官方已实现 |
| 138 | TreeList | `aria-label` | packages/core/src/components/TreeList/TreeList.vue | 未归类 | W10-A02 @ docs/parity/TreeList.md:48 | ✅ 官方已实现 |
| 139 | Layer | `returnFocus` | packages/core/src/components/Layer/Layer.vue | 未归类 | — | ➖ 官方无此 prop |
| 140 | MultiSelector | `contentXstyle` | packages/core/src/components/MultiSelector/MultiSelector.vue | Field 样式别名 | — | ➖ 官方无此 prop |
| 141 | MultiSelector | `placement` | packages/core/src/components/MultiSelector/MultiSelector.vue | 未归类 | — | ➖ 官方无此 prop |
| 142 | NumberInput | `changeAction` | packages/core/src/components/NumberInput/NumberInput.vue | 未归类 | — | ➖ 官方无此 prop |
| 143 | NumberInput | `isLoading` | packages/core/src/components/NumberInput/NumberInput.vue | 未归类 | — | ➖ 官方无此 prop |
| 144 | TopNav | `dialogLabel` | packages/core/src/components/TopNav/TopNavHeading.vue | 未归类 | — | ↪️ 官方整对象透传 |
| 145 | Typeahead | `contentXstyle` | packages/core/src/components/Typeahead/Typeahead.vue | Field 样式别名 | — | ➖ 官方无此 prop |
| 146 | SideNav | `dialogLabel` | packages/core/src/components/SideNav/SideNavHeading.vue | 未归类 | 已登记 @ packages/core/src/components/SideNav/README.md:91 | ↪️ 官方整对象透传 |
| 147 | NumberInput | `entryErrorBehavior` | packages/core/src/components/NumberInput/NumberInput.vue | 未归类 | — | ⚠️ 官方解构未读 |
| 148 | Indicator | `size` | packages/core/src/components/Indicator/CheckIndicator.vue | 未归类 | — | ✅ 官方已实现 |
| 149 | Layout | `children` | packages/core/src/components/Layout/LayoutContent.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 150 | Layout | `children` | packages/core/src/components/Layout/LayoutFooter.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 151 | Layout | `children` | packages/core/src/components/Layout/LayoutHeader.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 152 | Layout | `children` | packages/core/src/components/Layout/LayoutPanel.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 153 | MobileNav | `children` | packages/core/src/components/MobileNav/MobileNavToggle.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 154 | PowerSearch | `config` | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 155 | PowerSearch | `fieldLabel` | packages/core/src/components/PowerSearch/PowerSearchBottomSheet.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 156 | PowerSearch | `fieldLabel` | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 157 | PowerSearch | `maxOperatorMenuItems` | packages/core/src/components/PowerSearch/PowerSearchBottomSheet.vue | 内部适配器 props | — | ✅ 官方已实现 |
| 158 | SideNav | `children` | packages/core/src/components/SideNav/SideNav.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 159 | SideNav | `children` | packages/core/src/components/SideNav/SideNavCollapseButton.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 160 | SideNav | `children` | packages/core/src/components/SideNav/SideNavSection.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 161 | SideNav | `handleRef` | packages/core/src/components/SideNav/SideNavCollapseButton.vue | Vue 映射：ref 回调→defineExpose | — | ✅ 官方已实现 |
| 162 | Table | `children` | packages/core/src/components/Table/Table.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 163 | Table | `children` | packages/core/src/components/Table/TableBody.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 164 | Table | `children` | packages/core/src/components/Table/TableCell.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 165 | Table | `children` | packages/core/src/components/Table/TableFooter.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 166 | Table | `children` | packages/core/src/components/Table/TableHeader.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 167 | Table | `children` | packages/core/src/components/Table/TableHeaderCell.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 168 | Table | `children` | packages/core/src/components/Table/TableRow.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 169 | ToggleButton | `children` | packages/core/src/components/ToggleButton/ToggleButton.vue | Vue 映射：children→插槽 | — | ✅ 官方已实现 |
| 170 | MobileNav | `xstyle` | packages/core/src/components/MobileNav/MobileNavToggle.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 171 | Pagination | `xstyle` | packages/core/src/components/Pagination/Pagination.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 172 | RadioList | `className` | packages/core/src/components/RadioList/RadioList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 173 | RadioList | `style` | packages/core/src/components/RadioList/RadioList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 174 | RadioList | `style` | packages/core/src/components/RadioList/RadioListItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 175 | RadioList | `xstyle` | packages/core/src/components/RadioList/RadioList.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 176 | Selector | `xstyle` | packages/core/src/components/Selector/Selector.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 177 | SideNav | `xstyle` | packages/core/src/components/SideNav/SideNav.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 178 | SideNav | `xstyle` | packages/core/src/components/SideNav/SideNavCollapseButton.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 179 | SideNav | `xstyle` | packages/core/src/components/SideNav/SideNavItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 180 | SideNav | `xstyle` | packages/core/src/components/SideNav/SideNavSection.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 181 | Switch | `className` | packages/core/src/components/Switch/Switch.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 182 | Switch | `style` | packages/core/src/components/Switch/Switch.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 183 | ToggleButton | `xstyle` | packages/core/src/components/ToggleButton/ToggleButton.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 184 | TopNav | `style` | packages/core/src/components/TopNav/TopNavHeading.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 185 | TopNav | `xstyle` | packages/core/src/components/TopNav/TopNav.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 186 | TopNav | `xstyle` | packages/core/src/components/TopNav/TopNavItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 187 | TopNav | `xstyle` | packages/core/src/components/TopNav/TopNavMegaMenu.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 188 | TopNav | `xstyle` | packages/core/src/components/TopNav/TopNavMegaMenuItem.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 189 | TopNav | `xstyle` | packages/core/src/components/TopNav/TopNavMenu.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 190 | Typeahead | `xstyle` | packages/core/src/components/Typeahead/BaseTypeahead.vue | BaseProps 三件套 | — | ✅ 官方已实现 |
| 191 | PowerSearch | `data-testid` | packages/core/src/components/PowerSearch/PowerSearch.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 192 | Timestamp | `data-testid` | packages/core/src/components/Timestamp/Timestamp.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 193 | TreeList | `data-testid` | packages/core/src/components/TreeList/TreeList.vue | React 别名：data-* | — | ✅ 官方已实现 |
| 194 | MultiSelector | `data-testid` | packages/core/src/components/MultiSelector/MultiSelector.vue | React 别名：data-* | — | ➖ 官方无此 prop |
| 195 | PowerSearch | `dataTestid` | packages/core/src/components/PowerSearch/PowerSearch.vue | React 别名：data-* | — | ↪️ 官方整对象透传 |
| 196 | Typeahead | `data-testid` | packages/core/src/components/Typeahead/Typeahead.vue | React 别名：data-* | — | ➖ 官方无此 prop |
| 197 | VisuallyHidden | `xstyle` | packages/core/src/components/VisuallyHidden/VisuallyHidden.vue | BaseProps 三件套 | 已登记 @ docs/parity/VisuallyHidden.md:45<br>已登记 @ packages/core/src/components/VisuallyHidden/README.md:46 | ⚠️ 官方解构未读 |

## 3. 真·静默未登记（官方已实现 + 文档未点名 + 非映射）

共 **37** 个：官方确实实现，我们的实现零读取，且组件 README / parity 文档 / 源码注释**没有**任何登记（含 G#/W10-A##）。这类是风险最高的「假实现」。

| # | 组件 | prop | 声明处 | 官方读取证据 | 影响面 |
| ---: | --- | --- | --- | --- | --- |
| 1 | BottomSheet | `onCancel` | packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue | 读: `() => composeEventHandlers(onCancel, handleCancel),` | 回调/事件 |
| 2 | Chat | `onClick` | packages/core/src/components/Chat/ChatSendButton.vue | 读: `onClick={onClick}` | 回调/事件 |
| 3 | DateInput | `onEntryErrorChange` | packages/core/src/components/DateInput/TouchDateField.vue | 读: `onEntryErrorChange,` | 回调/事件 |
| 4 | Chat | `debounceMs` | packages/core/src/components/Chat/ChatComposerInput.vue | 读: `debounceMs = 150,` | 行为/内容 |
| 5 | CheckboxList | `controlClassName` | packages/core/src/components/CheckboxList/CheckboxList.vue | 读: `controlClassName,` | 行为/内容 |
| 6 | ComplexSelector | `controlClassName` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | 读: `controlClassName != null \|\|` | 行为/内容 |
| 7 | ComplexSelector | `controlStyle` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | 读: `controlStyle != null),` | 行为/内容 |
| 8 | ComplexSelector | `controlXstyle` | packages/core/src/components/ComplexSelector/ComplexSelector.vue | 读: `controlXstyle != null \|\|` | 行为/内容 |
| 9 | DateInput | `nativePicker` | packages/core/src/components/DateInput/NativeDateField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 10 | DateInput | `nativePicker` | packages/core/src/components/DateInput/TouchDateField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 11 | DateInput | `presentation` | packages/core/src/components/DateInput/NativeDateField.vue | 读: `props.presentation,` | 行为/内容 |
| 12 | DateInput | `presentation` | packages/core/src/components/DateInput/TouchDateField.vue | 读: `props.presentation,` | 行为/内容 |
| 13 | DateRangeInput | `controlXstyle` | packages/core/src/components/DateRangeInput/DateRangeInput.vue | 读: `controlXstyle,` | 行为/内容 |
| 14 | DateInput | `nativePicker` | packages/core/src/components/DateInput/DateInputPointerField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 15 | DateInput | `presentation` | packages/core/src/components/DateInput/DateInputPointerField.vue | 读: `props.presentation,` | 行为/内容 |
| 16 | DropdownMenu | `onClick` | packages/core/src/components/DropdownMenu/DropdownMenu.vue | 读: `onClick?.();` | 回调/事件 |
| 17 | DateTimeInput | `nativeMode` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 读: `const usesNativePicker = nativeMode !== 'off';` | 行为/内容 |
| 18 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 19 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 20 | DateTimeInput | `nativePicker` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 读: `props.nativePicker !== undefined,` | 行为/内容 |
| 21 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue | 读: `props.presentation,` | 行为/内容 |
| 22 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue | 读: `props.presentation,` | 行为/内容 |
| 23 | DateTimeInput | `presentation` | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue | 读: `props.presentation,` | 行为/内容 |
| 24 | DropdownMenu | `aria-labelledby` | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue | 读: `aria-labelledby={hasTitle ? headingId : ariaLabelledBy}` | 可访问性 |
| 25 | DropdownMenu | `menuWidth` | packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue | 读: `const resolvedMenuWidth = menuWidth` | 行为/内容 |
| 26 | MultiSelector | `controlClassName` | packages/core/src/components/MultiSelector/MultiSelector.vue | 读: `controlClassName != null \|\|` | 行为/内容 |
| 27 | MultiSelector | `controlStyle` | packages/core/src/components/MultiSelector/MultiSelector.vue | 读: `controlStyle != null),` | 行为/内容 |
| 28 | MultiSelector | `controlXstyle` | packages/core/src/components/MultiSelector/MultiSelector.vue | 读: `controlXstyle != null \|\|` | 行为/内容 |
| 29 | MultiSelector | `indicatorPosition` | packages/core/src/components/MultiSelector/MultiSelector.vue | 读: `indicatorPosition === 'end' && styles.checkboxDecorativeEnd,` | 行为/内容 |
| 30 | OverflowList | `overflowRenderer` | packages/core/src/components/OverflowList/OverflowList.vue | 读: `const measureIndicator = overflowRenderer?.(allItems);` | 行为/内容 |
| 31 | Popover | `presentation` | packages/core/src/components/Popover/PopoverSurface.vue | 读: `const isAdaptive = presentation === 'adaptive';` | 行为/内容 |
| 32 | PowerSearch | `config` | packages/core/src/components/PowerSearch/PowerSearchToken.vue | 读: `if (process.env.NODE_ENV !== 'production' && configProp == null) {` | 行为/内容 |
| 33 | PowerSearch | `presentation` | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue | 读: `const resolvedPresentation = useAdaptivePresentation(presentation);` | 行为/内容 |
| 34 | Selector | `controlClassName` | packages/core/src/components/Selector/Selector.vue | 读: `controlClassName,` | 行为/内容 |
| 35 | Table | `scrollWrapper` | packages/core/src/components/Table/Table.vue | 读: `if (ScrollWrapper == null) {` | 行为/内容 |
| 36 | Tokenizer | `controlClassName` | packages/core/src/components/Tokenizer/Tokenizer.vue | 读: `controlClassName,` | 行为/内容 |
| 37 | Tokenizer | `renderToken` | packages/core/src/components/Tokenizer/Tokenizer.vue | 读: `if (renderToken) {` | 行为/内容 |
| 38 | TreeList | `aria-labelledby` | packages/core/src/components/TreeList/TreeList.vue | 读: `aria-labelledby={hasHeader ? headerId : ariaLabelledby}` | 可访问性 |
| 39 | Typeahead | `controlClassName` | packages/core/src/components/Typeahead/Typeahead.vue | 读: `controlClassName,` | 行为/内容 |
| 40 | Typeahead | `controlStyle` | packages/core/src/components/Typeahead/Typeahead.vue | 读: `controlStyle,` | 行为/内容 |
| 41 | Typeahead | `controlXstyle` | packages/core/src/components/Typeahead/Typeahead.vue | 读: `controlXstyle,` | 行为/内容 |
| 42 | Typeahead | `disabledMessage` | packages/core/src/components/Typeahead/Typeahead.vue | 读: `const showsDisabledMessage = isDisabled && !!disabledMessage;` | 行为/内容 |
| 43 | Typeahead | `group` | packages/core/src/components/Typeahead/TypeaheadItem.vue | 读: `group => group.items,` | 行为/内容 |
| 44 | Typeahead | `hasAutoFocus` | packages/core/src/components/Typeahead/BaseTypeahead.vue | 读: `autoFocus={hasAutoFocus}` | 行为/内容 |
| 45 | Indicator | `size` | packages/core/src/components/Indicator/CheckIndicator.vue | 读: `size={iconSizeForIndicator[size]}` | 视觉 |

## 4. 接受但降级（C 类 · 有读取 + 有登记）

共 **81** 个：prop 确实被读取，但 README/parity/注释登记其语义只实现了一部分（或依赖未移植子系统）。

| # | 组件 | prop | 读取证据 | 登记编号 / 位置 | 登记摘要 |
| ---: | --- | --- | --- | --- | --- |
| 1 | DateTimeInput | `disabledMessage` | 整对象透传 | — @ docs/parity/DateTimeInput.md:43<br>— @ packages/core/src/components/DateTimeInput/README.md:90<br>📌 W10-A01 | \| `disabledMessage` 可见 tooltip \| Tooltip 命令式 API 未移植 \| 改为隐藏描述文本 + `aria-describedby` \| |
| 2 | DateTimeInput | `onEntryErrorChange` | emit('entryErrorChange') + 整对象透传 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 3 | AppShell | `topNav` | props.x ×2 | — @ docs/parity/AppShell.md:74 | \| 官方 `Activity` 边界 \| Vue 版用「客户端挂载后常驻挂载」替代：抽屉子树只在 `onMounted` 后渲染（SSR 不产出，与 `Activity(hidden)` 的 SSR 输出一致），关闭态由 MobileNav 自身 `<dialog>` 的 `display:none` 隐藏；未实现官方的关闭保持窗口（`ACTIVITY_HIDE_BUFFER_MS`，为滑出动画保留 Activity）与 `Activity` 的 `display:none` |
| 4 | Banner | `description` | props.x ×1 + 模板 ×1 | — @ packages/core/src/components/Banner/README.md:26 | \| `description?: ReactNode` \| `description?: string \\| number` + **`description` 插槽** \| 空串视为不渲染 \| |
| 5 | Button | `label` | props.x ×7 + 模板 ×1 | — @ packages/core/src/components/Button/Button.vue:301 | * 官方 `addsNoName(node)`：不渲染、或是没有 `label` 的 Icon 时，节点不向可访问名 |
| 6 | Chat | `triggers` | props.x ×1 | — @ docs/parity/Chat.md:80 | `triggers` 不渲染搜索弹层、不处理查询/高亮/选择；仅保留 editor aria |
| 7 | Chat | `value` | props.x ×2 | — @ docs/parity/Chat.md:131 | - `ChatComposerInput` 的受控 `value` 与官方一致：SSR 输出空编辑器 + 占位层， |
| 8 | Chat | `value` | props.x ×2 | — @ docs/parity/Chat.md:131 | - `ChatComposerInput` 的受控 `value` 与官方一致：SSR 输出空编辑器 + 占位层， |
| 9 | CheckboxInput | `disabledMessage` | props.x ×1 + 模板 ×1 | — @ docs/parity/CheckboxInput.md:68<br>— @ docs/parity/CheckboxInput.md:74 | \| `disabledMessage` 的 Tooltip \| ✅ 已接线（2026-11-25） \| 复用 `components/Tooltip`：SSR/水合首帧由 VisuallyHidden 承载原因 id（官方 `isHydrating` 分支），水合后由 Tooltip 内容 span 承载；hover/focus 挂整行（`focusTrigger='always'`）。单测覆盖打开态与 describedby；fixtures 未覆盖交互分支。 \| |
| 10 | ClickableCard | `isDisabled` | props.x ×8 | — @ packages/core/src/components/ClickableCard/README.md:31 | \| `isDisabled?: boolean`（默认 false） \| `isDisabled` \| 保留 tab 停点 + `aria-disabled`，阻止激活；链接卡片不渲染目的地；根元素不再展开 pressable 标记 \| |
| 11 | Collapsible | `animatedLayout` | props.x ×6 | — @ packages/core/src/components/Collapsible/README.md:101 | 1. **`animatedLayout`（TEMP-PENDING）**：官方 `motion/animatedLayout` + |
| 12 | ComplexSelector | `renderTrigger` | props.x ×3 | — @ packages/core/src/components/ComplexSelector/README.md:25 | - `renderTrigger` 模式：不渲染 Field / 控件盒，调用方控件成为锚点、焦点返回目标 |
| 13 | DateRangeInput | `disabledMessage` | props.x ×1 + 模板 ×1 | — @ docs/parity/DateRangeInput.md:18<br>— @ packages/core/src/components/DateRangeInput/README.md:46 | \| `disabledMessage` 可见 tooltip 未实现 \| Tooltip 命令式 `renderTooltip` API 未移植 \| 改为 VisuallyHidden 描述文本 + `aria-describedby`（AT 可发现；无悬停气泡） \| |
| 14 | DateRangeInput | `hasClear` | 模板 ×1 | — @ docs/parity/DateRangeInput.md:25 | - **L2 未覆盖**：`hasClear`（默认 true）且 value 非 null（官方清除按钮内嵌 |
| 15 | DateTimeInput | `dateConstraints` | 整对象透传 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 16 | DateTimeInput | `hasClear` | 整对象透传 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 17 | CheckboxInput | `rowPressSurface` | props.x ×1 | G29,G1 @ docs/parity/CheckboxInput.md:67<br>G29,G1 @ packages/core/src/components/CheckboxInput/README.md:77 | \| 触摸按压/命中带 \| ✅ 命中带已接线（2026-11-25）；✅ fine-pointer 按压漆已收口（2026-11-25，G29） \| 行经 `useHitAreaWatch`（官方 `useTouchHitArea(hasHitArea)`）+ `astryx-checkbox-input__row--hit-area::after` 带接线，insets 写到行根；触摸/coarse 主指针的 `data-astryx-press` 仍由 `composabl |
| 18 | CheckboxInput | `width` | props.x ×3 | — @ docs/parity/CheckboxInput.md:5<br>— @ docs/parity/CheckboxInput.md:13 | - 结论：**DOM ✅ / 样式 ✅（0 ❌，3 ⚠️：2 处声明面占位 + `width` 动态值）/ 行为 ✅ / L5 交互态 ✅** |
| 19 | DateTimeInput | `entryErrorBehavior` | 整对象透传 | — @ docs/parity/DateTimeInput.md:41<br>— @ packages/core/src/components/DateTimeInput/README.md:88 | \| useTypedDate/useTypedTime 状态机简化 \| 官方共享 hooks（819 + 341 行）未移植 \| 键入→解析→提交/保留文本 + Invalid 播报；`entryErrorBehavior` 两种时机、hidden form value 未实现 \| |
| 20 | DateTimeInput | `controlXstyle` | 整对象透传 | 📌 人工核定 | 控件内联样式完全不生效 |
| 21 | DateTimeInput | `disabledMessage` | props.x ×1 | — @ docs/parity/DateTimeInput.md:43<br>— @ packages/core/src/components/DateTimeInput/README.md:90<br>📌 W10-A01 | \| `disabledMessage` 可见 tooltip \| Tooltip 命令式 API 未移植 \| 改为隐藏描述文本 + `aria-describedby` \| |
| 22 | DateTimeInput | `onEntryErrorChange` | emit('entryErrorChange') | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 23 | DateTimeInput | `onEntryErrorChange` | emit('entryErrorChange') | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 24 | Divider | `label` | props.x ×1 + 模板 ×1 | — @ packages/core/src/components/Divider/README.md:49 | `label` 的可渲染判定照抄官方 `isRenderable`：`null`/`undefined`/布尔值/空字符串不渲染，**数字 0 渲染**。 |
| 25 | DropdownMenu | `href` | 模板 ×1 | — @ docs/parity/DropdownMenu.md:38<br>— @ docs/parity/DropdownMenu.md:101 | \| 链接行 \| 修饰键/中键点击交给浏览器（新标签页），菜单仍关闭；`target="_blank"` 自动补 `noopener noreferrer`；`draggable=false`；禁用行保留 `role`/`tabindex` 但无 `href` \| 同（`MenuRow` 以 `as` = Link 组件 + `href` 让 Item 走 linkRoot，`computeTargetAndRel` 由 Item 执行） \| ✅ \| |
| 26 | EmptyState | `description` | props.x ×2 | — @ docs/parity/EmptyState.md:74<br>— @ packages/core/src/components/EmptyState/README.md:25 | `description` 类型为 string，Vue 版排除 `''` 与 `undefined`（单测覆盖 `''` 不渲染）。 |
| 27 | HoverCard | `focusTrigger` | props.x ×1 | — @ packages/core/src/components/HoverCard/README.md:72 | - `focusTrigger` 的 `'auto'` 与 `'always'` 等价（未移植「焦点到达时探测触发器是否可聚焦」的门控）。 |
| 28 | DateTimeInput | `dateConstraints` | props.x ×1 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 29 | DateTimeInput | `dateConstraints` | props.x ×1 + 模板 ×1 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 30 | DateTimeInput | `dateConstraints` | props.x ×2 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 31 | DateTimeInput | `hasClear` | 模板 ×1 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 32 | DateTimeInput | `hasClear` | 模板 ×1 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 33 | DateTimeInput | `hasClear` | 模板 ×1 | — @ docs/parity/DateTimeInput.md:58 | - **L2 未覆盖**：`hasClear`（Button+Tooltip 悬空 id）、`dateConstraints`/`onEntryErrorChange` |
| 34 | DropdownMenu | `href` | props.x ×2 + 模板 ×1 | — @ docs/parity/DropdownMenu.md:38<br>— @ docs/parity/DropdownMenu.md:101 | \| 链接行 \| 修饰键/中键点击交给浏览器（新标签页），菜单仍关闭；`target="_blank"` 自动补 `noopener noreferrer`；`draggable=false`；禁用行保留 `role`/`tabindex` 但无 `href` \| 同（`MenuRow` 以 `as` = Link 组件 + `href` 让 Item 走 linkRoot，`computeTargetAndRel` 由 Item 执行） \| ✅ \| |
| 35 | DropdownMenu | `role` | 模板 ×1 | — @ docs/parity/DropdownMenu.md:38<br>— @ docs/parity/DropdownMenu.md:101 | \| 链接行 \| 修饰键/中键点击交给浏览器（新标签页），菜单仍关闭；`target="_blank"` 自动补 `noopener noreferrer`；`draggable=false`；禁用行保留 `role`/`tabindex` 但无 `href` \| 同（`MenuRow` 以 `as` = Link 组件 + `href` 让 Item 走 linkRoot，`computeTargetAndRel` 由 Item 执行） \| ✅ \| |
| 36 | Markdown | `isStreaming` | props.x ×6 | — @ docs/parity/Markdown.md:33<br>— @ docs/parity/Markdown.md:57<br>📌 G14 | - 声明面完整包含官方同目录的 `markdownTableCellStyles`（cell/headerCell/code/ruleOnTableEnd/tableOuterEdge）、`cellAlignStyles`、`streamingStyles` 与 `plugins/HeadingLinksRenderer`。`streamingStyles.fadeIn` 自 Wave 10 起为**真实实现**（`isStreaming` 的 fade span 选择器 ` |
| 37 | Markdown | `onLinkClick` | props.x ×1 | — @ packages/core/src/components/Markdown/README.md:94 | - 行内链接 `[label](url)`：外链加 `target="_blank" rel="noopener noreferrer"`，内链交给 `useLinkComponent()`（LinkProvider / 原生 `<a>`）；`onLinkClick` 返回 `false` 时 `preventDefault`； |
| 38 | Selector | `isReadOnly` | props.x ×2 | 📌 人工核定 | 只读态完全不生效 |
| 39 | Selector | `placement` | props.x ×1 | 📌 人工核定 | 浮层 placement 被硬编码为 below |
| 40 | SideNav | `as` | props.x ×1 | — @ docs/parity/SideNav.md:17<br>— @ packages/core/src/components/SideNav/README.md:87<br>📌 W10-A10 | 3. **未移植**：`SideNavItem.actions`、`collapsible` 子条目折叠动画、`as` 自定义 Link、 |
| 41 | Pagination | `onPageSizeChange` | props.x ×1 | W10-A08 @ packages/core/src/components/Pagination/README.md:69 | \| `pageSizeOptions` 的页大小选择器 \| **TEMP-PENDING（W10-A08：Selector 已移植，待接线）** \| 忽略；`onPageSizeChange` 保留 API。 \| |
| 42 | Item | `href` | props.x ×10 | — @ packages/core/src/components/Item/README.md:41 | \| `href` / `target` / `rel` \| 同名 \| 渲染不可见 `<a>`（经 LinkProvider / 自定义 link 组件）；`_blank` 自动补 `noopener noreferrer` \| |
| 43 | Item | `rel` | props.x ×2 | — @ packages/core/src/components/Item/README.md:41 | \| `href` / `target` / `rel` \| 同名 \| 渲染不可见 `<a>`（经 LinkProvider / 自定义 link 组件）；`_blank` 自动补 `noopener noreferrer` \| |
| 44 | Item | `swipe` | props.x ×4 | — @ packages/core/src/components/Item/README.md:99 | \| Swipe（`swipe` / `swipeActions` / `swipeBehavior`） \| **已清（2026-11-25）** \| `components/Swipe/` 已移植并接线：`swipeHostOf(...).attach` 决定服务门并带来根样式 + `SwipeActionsLayer`；行根转发 `keydown` 进桥（Escape 关闭打开的行）；deprecated 路径按官方 lazy + Suspense 语义只在挂载后渲染。手势 |
| 45 | Item | `swipeActions` | props.x ×2 | — @ packages/core/src/components/Item/README.md:99 | \| Swipe（`swipe` / `swipeActions` / `swipeBehavior`） \| **已清（2026-11-25）** \| `components/Swipe/` 已移植并接线：`swipeHostOf(...).attach` 决定服务门并带来根样式 + `SwipeActionsLayer`；行根转发 `keydown` 进桥（Escape 关闭打开的行）；deprecated 路径按官方 lazy + Suspense 语义只在挂载后渲染。手势 |
| 46 | Item | `swipeBehavior` | props.x ×2 + 模板 ×1 | — @ packages/core/src/components/Item/README.md:99 | \| Swipe（`swipe` / `swipeActions` / `swipeBehavior`） \| **已清（2026-11-25）** \| `components/Swipe/` 已移植并接线：`swipeHostOf(...).attach` 决定服务门并带来根样式 + `SwipeActionsLayer`；行根转发 `keydown` 进桥（Escape 关闭打开的行）；deprecated 路径按官方 lazy + Suspense 语义只在挂载后渲染。手势 |
| 47 | Item | `target` | props.x ×3 | — @ packages/core/src/components/Item/README.md:41 | \| `href` / `target` / `rel` \| 同名 \| 渲染不可见 `<a>`（经 LinkProvider / 自定义 link 组件）；`_blank` 自动补 `noopener noreferrer` \| |
| 48 | Layout | `paddingBlockEnd` | props.x ×4 | — @ packages/core/src/components/Layout/README.md:76 | \| `paddingBlockEnd` 的 header 条件 \| 未覆盖 \| 官方实现完整支持（逐边覆盖 + container 变量跟随），Vue 版已实现；无已知偏差。 \| |
| 49 | Layout | `resizable` | props.x ×2 | — @ packages/core/src/components/Layout/README.md:74 | \| `LayoutPanel` 的 `resizable` \| **已清（2026-11-25）** \| `components/Resizable/` 已移植：宽度取 `_size`（忽略 `width`），折叠后宽度 0 并延迟一帧置 `inert`/`aria-hidden`。pane 滑动/reveal 与折叠焦点移动为最小等价（TEMP-PENDING，见 `docs/parity/Resizable.md`）。 \| |
| 50 | Lightbox | `media` | props.x ×1 | — @ docs/parity/Lightbox.md:68 | \| `media` 为空时官方 `return null` \| 同样不渲染 `<dialog>` \| ✅ \| |
| 51 | Link | `href` | props.x ×4 | — @ packages/core/src/components/Link/README.md:80 | \| `href?: string` \| `href` \| 目的地经 `isSafeUrl` 校验；被拒则不渲染 href（自定义组件由 SafeLink 整体拒绝，不调用 router） \| |
| 52 | Link | `rel` | props.x ×1 | — @ packages/core/src/components/Link/README.md:81 | \| `target` / `rel` / `download` / `referrerPolicy` \| 同名 \| `_blank` 自动补 `noopener noreferrer`；`download: true` → `download=""` \| |
| 53 | Link | `target` | props.x ×1 | — @ packages/core/src/components/Link/README.md:81 | \| `target` / `rel` / `download` / `referrerPolicy` \| 同名 \| `_blank` 自动补 `noopener noreferrer`；`download: true` → `download=""` \| |
| 54 | Link | `tooltip` | props.x ×1 | — @ docs/parity/Link.md:121<br>— @ packages/core/src/components/Link/README.md:99 | 占位 `LinkTooltip.vue` 已删除，`tooltip` 已进 parity fixtures（30 条含 tooltip 分支）。 |
| 55 | List | `animatedLayout` | props.x ×1 | — @ packages/core/src/components/List/README.md:53<br>— @ packages/core/src/components/List/List.vue:42 | \| `animatedLayout` / `reorderable` \| 接受（类型 `unknown`），行为未移植（见下） \| |
| 56 | MetadataList | `title` | props.x ×1 + 模板 ×1 | — @ docs/parity/MetadataList.md:37 | - `title` 为 `isRenderable`（`0` 渲染、`''`/null/布尔不渲染）✅ |
| 57 | MoreMenu | `placement` | 模板 ×1 | — @ packages/core/src/components/MoreMenu/README.md:33 | \| `placement` / `alignment` / `presentation` \| 同名 \| 转交 DropdownMenu（bottom-sheet 未移植） \| |
| 58 | MoreMenu | `presentation` | 模板 ×1 | — @ packages/core/src/components/MoreMenu/README.md:33 | \| `placement` / `alignment` / `presentation` \| 同名 \| 转交 DropdownMenu（bottom-sheet 未移植） \| |
| 59 | OverflowList | `maxRows` | props.x ×2 | — @ docs/parity/OverflowList.md:13<br>— @ packages/core/src/components/OverflowList/README.md:49 | 3. 动态 `inlineSizes`（floor/preferred 宽度、`maxRows` 行高）未实现 → ⚠️。 |
| 60 | Overlay | `scrim` | props.x ×1 + 模板 ×1 | — @ docs/parity/Overlay.md:23 | \| 3 \| MediaTheme auto \| 主题包 `auto` 亮度测量未移植（`auto` → fallback） \| `scrim` 只支持 dark/light/false，与官方 Overlay 一致 \| |
| 61 | Pagination | `isDisabled` | props.x ×5 + 模板 ×1 | — @ packages/core/src/components/Pagination/README.md:70 | \| `tooltip`（启用态控件） \| ✅ 已接线（2026-11-25） \| 官方在 enabled 控件后渲染 `<template>` 标记（Tooltip 触发器的编译产物）；Vue 版尚未接线、无该标记。因此 parity fixtures 使用 `isDisabled` 的控状态（官方此时不传 tooltip），启用态交互由单测覆盖。 \| |
| 62 | Pagination | `pageSizeOptions` | props.x ×2 | W10-A08 @ packages/core/src/components/Pagination/README.md:69 | \| `pageSizeOptions` 的页大小选择器 \| **TEMP-PENDING（W10-A08：Selector 已移植，待接线）** \| 忽略；`onPageSizeChange` 保留 API。 \| |
| 63 | SegmentedControl | `isDisabled` | props.x ×1 | — @ packages/core/src/components/SegmentedControl/README.md:38 | \| `size` / `layout` / `isDisabled` / `disabledMessage` \| 同名；size 缺省 'md'（SizeContext 未移植） \| |
| 64 | SegmentedControl | `isDisabled` | props.x ×2 | — @ packages/core/src/components/SegmentedControl/README.md:38 | \| `size` / `layout` / `isDisabled` / `disabledMessage` \| 同名；size 缺省 'md'（SizeContext 未移植） \| |
| 65 | SegmentedControl | `layout` | props.x ×1 | — @ packages/core/src/components/SegmentedControl/README.md:38 | \| `size` / `layout` / `isDisabled` / `disabledMessage` \| 同名；size 缺省 'md'（SizeContext 未移植） \| |
| 66 | Selector | `hasClear` | props.x ×1 | — @ packages/core/src/components/Selector/README.md:64 | 不注入浮层（`Tooltip`/`Layer` 已移植，本组件尚未接线）；`hasClear` 的清除按钮用 `../Button` 复刻 |
| 67 | Selector | `hasClear` | props.x ×1 | — @ packages/core/src/components/Selector/README.md:64 | 不注入浮层（`Tooltip`/`Layer` 已移植，本组件尚未接线）；`hasClear` 的清除按钮用 `../Button` 复刻 |
| 68 | SideNav | `collapsible` | props.x ×3 | — @ docs/parity/SideNav.md:17<br>— @ packages/core/src/components/SideNav/README.md:87 | 3. **未移植**：`SideNavItem.actions`、`collapsible` 子条目折叠动画、`as` 自定义 Link、 |
| 69 | Skeleton | `index` | props.x ×1 | — @ packages/core/src/components/Skeleton/README.md:7 | 一个脉冲加载占位块：尺寸/圆角可配，`index` 用于多个骨架屏的交错波浪动画。 |
| 70 | StatusDot | `tooltip` | 模板 ×1 | — @ docs/parity/StatusDot.md:24<br>— @ packages/core/src/components/StatusDot/README.md:41 | - `tooltip` 分支：复用 Tooltip 的元素触发器包裹（display:contents），官方 SSR 的 `<template>` 占位由 Tooltip 产出 ✅ |
| 71 | Switch | `disabledMessage` | props.x ×1 + 模板 ×1 | — @ packages/core/src/components/Switch/README.md:44 | \| `disabledMessage` \| 同名 \| 仅 `aria-describedby` 连线（`Tooltip` 已移植，本组件尚未接线） \| |
| 72 | Switch | `labelIcon` | props.x ×1 | — @ docs/parity/Switch.md:96<br>— @ packages/core/src/components/Switch/README.md:43<br>— @ packages/core/src/components/Switch/README.md:104 | \| `labelIcon` / `labelTooltip` \| **已透传 FieldLabel** \| FieldLabel 自行处理 Icon 插槽 / InfoTip；其 parity 由 FieldLabel 用例覆盖，本组件 fixtures 未覆盖该分支。 \| |
| 73 | Switch | `labelTooltip` | props.x ×1 | — @ docs/parity/Switch.md:96<br>— @ packages/core/src/components/Switch/README.md:43<br>— @ packages/core/src/components/Switch/README.md:104 | \| `labelIcon` / `labelTooltip` \| **已透传 FieldLabel** \| FieldLabel 自行处理 Icon 插槽 / InfoTip；其 parity 由 FieldLabel 用例覆盖，本组件 fixtures 未覆盖该分支。 \| |
| 74 | Table | `colSpan` | 模板 ×1 | — @ packages/core/src/components/Table/README.md:129 | - `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。 |
| 75 | Text | `hasTruncateTooltip` | props.x ×3 | — @ packages/core/src/components/Text/README.md:88 | \| `hasTruncateTooltip` 的完整 Tooltip 行为 \| 未覆盖 \| 延迟显示、触摸手势识别、键盘 Escape 之外的焦点语义等依赖 Tooltip/Layer（已移植）的接线，接线后补齐。 \| |
| 76 | Thumbnail | `alt` | props.x ×4 + 解构 | — @ packages/core/src/components/Thumbnail/README.md:46 | `(!isLoading && !src) \|\| error` → 占位剪影 SVG（官方 24×24 path 逐字符）；无 `alt` → 装饰性图片； |
| 77 | Timestamp | `format` | props.x ×4 | — @ docs/parity/Timestamp.md:6 | - 覆盖：fixtures 27 条（SSR 关闭态）：全部 12 种 `format`、auto 阈值、timezoneID、isTimezoneShown、tooltipEntries、isLive、type/size/color/weight、data-testid、invalid value（不渲染 DOM） |
| 78 | Toast | `inset` | 模板 ×1 | — @ packages/core/src/components/Toast/README.md:182 | 提供 `toastConfig`/`inset` 上下文、不渲染视口（Layer 目录由其它代理维护，本组件未改动）， |
| 79 | ToggleButton | `icon` | props.x ×1 | — @ packages/core/src/components/ToggleButton/README.md:32 | \| `pressedIcon` \| `pressedIcon` prop（按压时替换 `icon`；插槽形态见未覆盖） \| |
| 80 | ToggleButton | `pressedIcon` | props.x ×1 | — @ packages/core/src/components/ToggleButton/README.md:32 | \| `pressedIcon` \| `pressedIcon` prop（按压时替换 `icon`；插槽形态见未覆盖） \| |
| 81 | InternationalizationProvider | `dir` | props.x ×1 | — @ packages/core/src/components/InternationalizationProvider/README.md:12 | **不渲染任何 DOM 元素**（只渲染默认插槽），也不设置 DOM `dir` 属性。 |
| 82 | Item | `interactiveEl` | props.x ×5 | — @ packages/core/src/components/Item/Item.vue:47 | * 自定义 link 组件）；`interactiveEl` → 委托模式（不渲染第二个 tab 停点， |
| 83 | Link | `download` | props.x ×3 | — @ packages/core/src/components/Link/README.md:81 | \| `target` / `rel` / `download` / `referrerPolicy` \| 同名 \| `_blank` 自动补 `noopener noreferrer`；`download: true` → `download=""` \| |
| 84 | Link | `referrerPolicy` | props.x ×1 | — @ packages/core/src/components/Link/README.md:81 | \| `target` / `rel` / `download` / `referrerPolicy` \| 同名 \| `_blank` 自动补 `noopener noreferrer`；`download: true` → `download=""` \| |
| 85 | Table | `headers` | 模板 ×1 | — @ packages/core/src/components/Table/README.md:129 | - `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。 |
| 86 | Table | `rowSpan` | 模板 ×1 | — @ packages/core/src/components/Table/README.md:129 | - `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。 |
| 87 | Table | `scope` | 模板 ×1 | — @ packages/core/src/components/Table/README.md:129<br>— @ packages/core/src/components/Table/README.md:130 | - `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。 |
| 88 | Table | `scope` | 模板 ×1 | — @ packages/core/src/components/Table/README.md:129<br>— @ packages/core/src/components/Table/README.md:130 | - `TableCell`：`scope` / `headers` / `colSpan` / `rowSpan` 透传；`contextMenuActions`（TEMP-PENDING 接线；ContextMenu 已移植）。 |
| 89 | InputGroup | `size` | props.x ×1 | — @ packages/core/src/components/InputGroup/README.md:78 | \| `size` 传递方式 \| 上下文形状增补 \| 官方用独立 `SizeProvider`（`src/SizeContext/`，Tier 0 尚未移植）；Vue 版把 `size` 并入 `InputGroupContextValue`（与 ButtonGroup 既有做法一致）。类型面比官方多一个字段，DOM/公开 API 不变 \| |
| 90 | Layout | `width` | props.x ×1 | — @ packages/core/src/components/Layout/README.md:74 | \| `LayoutPanel` 的 `resizable` \| **已清（2026-11-25）** \| `components/Resizable/` 已移植：宽度取 `_size`（忽略 `width`），折叠后宽度 0 并延迟一帧置 `inert`/`aria-hidden`。pane 滑动/reveal 与折叠焦点移动为最小等价（TEMP-PENDING，见 `docs/parity/Resizable.md`）。 \| |
| 91 | MoreMenu | `alignment` | 模板 ×1 | — @ packages/core/src/components/MoreMenu/README.md:33 | \| `placement` / `alignment` / `presentation` \| 同名 \| 转交 DropdownMenu（bottom-sheet 未移植） \| |
| 92 | MoreMenu | `size` | props.x ×1 | — @ docs/parity/MoreMenu.md:16<br>— @ docs/parity/MoreMenu.md:27<br>— @ packages/core/src/components/MoreMenu/README.md:58<br>— @ packages/core/src/components/MoreMenu/MoreMenu.vue:30 | \| `useSize(sizeProp, 'md')` \| `props.size ?? 'md'` \| SizeContext 未移植 \| |
| 93 | SegmentedControl | `size` | props.x ×1 | — @ packages/core/src/components/SegmentedControl/README.md:38 | \| `size` / `layout` / `isDisabled` / `disabledMessage` \| 同名；size 缺省 'md'（SizeContext 未移植） \| |
| 94 | Overlay | `scrim` | props.x ×4 | — @ docs/parity/Overlay.md:23 | \| 3 \| MediaTheme auto \| 主题包 `auto` 亮度测量未移植（`auto` → fallback） \| `scrim` 只支持 dark/light/false，与官方 Overlay 一致 \| |
| 95 | Toast | `inset` | props.x ×1 | — @ packages/core/src/components/Toast/README.md:182 | 提供 `toastConfig`/`inset` 上下文、不渲染视口（Layer 目录由其它代理维护，本组件未改动）， |
| 96 | Item | `xstyle` | props.x ×1 | — @ packages/core/src/components/Item/README.md:120 | \| `Selector/SelectorOption.vue` \| 直接 `<Item>` + 内嵌样式覆盖（padding 0 等） \| 自建行布局（文件内 TEMP-PENDING 已注明「Item 就绪后改为复用」） \| 用 `Item` + `xstyle` 承载；`data-density` / `data-align` 交给 Item 默认值 \| |
| 97 | Typeahead | `menu` | props.x ×2 | — @ packages/core/src/components/Typeahead/BaseTypeahead.vue:122<br>📌 人工核定 | * TEMP-PENDING（docs/parity/Typeahead.md）：`menu` 的 dialog 变体（bottom-sheet / |

## 5. 家族审计 ①：BaseProps 三件套（`className` / `style` / `xstyle`）

`BaseProps`（定义在 `Text/Text.types.ts`，被大量组件 `extends`）承诺：`className` / `style` 由 Vue attrs 合并、`xstyle` 走内联样式合并（docs/02 §3.10）。
**但 `style`/`className` 一旦被 `defineProps` 声明，Vue 就不会把它们留在 `attrs`**——组件若只读 `attrs.style` 而不读 `props.style`，调用方的 `style` 会被 props 截获后丢弃（已用 `createSSRApp` 实测：declared `style` prop 能收到样式，`attrs.style` 为空）。

共 **26** 个（18 个目录）：

| 组件 | 未消费的 BaseProps | 声明文件 | 影响 |
| --- | --- | --- | --- |
| CheckboxList | `className`、`style`、`xstyle` | packages/core/src/components/CheckboxList/CheckboxList.vue<br>packages/core/src/components/CheckboxList/CheckboxListItem.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| RadioList | `className`、`style`、`xstyle` | packages/core/src/components/RadioList/RadioList.vue<br>packages/core/src/components/RadioList/RadioListItem.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| Chat | `className`、`style` | packages/core/src/components/Chat/ChatComposerInput.vue<br>packages/core/src/components/Chat/ChatSendButton.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| CheckboxInput | `className`、`style` | packages/core/src/components/CheckboxInput/CheckboxInput.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| Switch | `className`、`style` | packages/core/src/components/Switch/Switch.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| TopNav | `style`、`xstyle` | packages/core/src/components/TopNav/TopNavHeading.vue<br>packages/core/src/components/TopNav/TopNav.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| CommandPalette | `style` | packages/core/src/components/CommandPalette/CommandPaletteEmpty.vue<br>packages/core/src/components/CommandPalette/CommandPaletteFooter.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| Dialog | `style` | packages/core/src/components/Dialog/Dialog.vue<br>packages/core/src/components/Dialog/DialogHeader.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| Drawer | `style` | packages/core/src/components/Drawer/Drawer.vue<br>packages/core/src/components/Drawer/DrawerHeader.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| DropdownMenu | `className` | packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue<br>packages/core/src/components/DropdownMenu/DropdownMenuItem.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| Field | `style` | packages/core/src/components/Field/InputClearButton.vue | **`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs） |
| MobileNav | `xstyle` | packages/core/src/components/MobileNav/MobileNavToggle.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| Pagination | `xstyle` | packages/core/src/components/Pagination/Pagination.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| Selector | `xstyle` | packages/core/src/components/Selector/Selector.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| SideNav | `xstyle` | packages/core/src/components/SideNav/SideNav.vue<br>packages/core/src/components/SideNav/SideNavCollapseButton.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| ToggleButton | `xstyle` | packages/core/src/components/ToggleButton/ToggleButton.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| Typeahead | `xstyle` | packages/core/src/components/Typeahead/BaseTypeahead.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |
| VisuallyHidden | `xstyle` | packages/core/src/components/VisuallyHidden/VisuallyHidden.vue | React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口 |

> 说明：`className` / `xstyle` 是 React 迁移别名（Vue 用户可用 `class`/`:style` 绕过），但 `style` 不同——用户写 `style="…"` 时会被已声明的 prop 截获，组件不读就**完全丢失**。这类应优先修：在根 `rootAttrs`/`toStyle` 合并里补 `props.style`（或按 docs/02 §3.10 从 `BaseProps` 移除 `style` 声明）。

## 6. 家族审计 ②：Vue 机制映射（不算用户缺口）

这些 prop 是 React → Vue 映射的产物，官方语义在 Vue 里由插槽 / 模板 ref / DOM 属性承担：

共 **18** 个。

| 组件 | prop | 家族 | 说明 |
| --- | --- | --- | --- |
| Calendar | `handleRef` | Vue 映射：ref 回调→defineExpose | ref 回调由模板 ref / `defineExpose` 承担 |
| BottomSheet | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| DropdownMenu | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| DropdownMenu | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| DropdownMenu | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| DropdownMenu | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| DropdownMenu | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| Dialog | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| Drawer | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| Layout | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Layout | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Layout | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Layout | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| MobileNav | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| SideNav | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| SideNav | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| SideNav | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| SideNav | `handleRef` | Vue 映射：ref 回调→defineExpose | ref 回调由模板 ref / `defineExpose` 承担 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| Table | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| ToggleButton | `children` | Vue 映射：children→插槽 | children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移 |
| PowerSearch | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| Timestamp | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| TreeList | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| MultiSelector | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| PowerSearch | `dataTestid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |
| Typeahead | `data-testid` | React 别名：data-* | `data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要 |

## 7. 家族审计 ③：内部子组件适配器 props

这些 `.vue` 不从目录 `index.ts` 导出（内部适配器），父组件把「整套 props」透传给它们；其中一部分只在特定分支有意义（如 native 表面不读 `numberOfMonths`），另一部分确实是某分支漏接。
审计建议：逐项对照官方同一分支的实现确认，不直接当作用户缺口；但若父组件自身也不读该 prop，则用户传参会在这条分支静默丢失。

共 **15** 个（3 个目录）。

| 组件 | prop 列表 | 说明 |
| --- | --- | --- |
| DateTimeInput | `calendar`、`numberOfMonths`、`timeIncrement`、`timeOptionInterval`、`weekStartsOn`、`entryErrorBehavior` | 三表面（native / pointer / touch）各自整包接收 props，部分 prop 只对另一表面有意义 |
| DateInput | `calendar`、`entryErrorBehavior`、`isLooping`、`numberOfMonths`、`weekStartsOn`、`keptDay` | 三表面（native / pointer / touch）各自整包接收 props，部分 prop 只对另一表面有意义 |
| PowerSearch | `config`、`fieldLabel`、`maxOperatorMenuItems` | 内部适配器整包接收父级 props |

## 8. 官方核对结论

> 目的：避免把「官方也 no-op」误报成迁移缺口。只统计 A 类（141 个）。

| 官方状态 | 数量 | 结论 |
| --- | ---: | --- |
| ✅ 官方已实现 | 178 | 真缺口：我们漏读/漏接（应补）；其中 37 个文档未登记 |
| ↪️ 官方整对象透传 | 5 | 官方靠 `{...props}` 委派；需确认 Vue 侧是否也委派 |
| ⚠️ 官方也仅声明（declared-noop） | 0 | 官方 API 也接受但无效果 → 保留类型即可，不算 parity 缺口 |
| ⚠️ 官方解构未读（destructured-noop） | 2 | 官方取到变量但未使用 → 同上 |
| ➖ 官方无此 prop | 12 | Vue 映射形态 / 内部实现 / 跨文件通用 prop → 人工确认 |

### 8.1 官方已实现、我方未消费（真缺口清单）

共 **122** 个：

| # | 组件 | prop | 家族 | 官方读取位置（证据） | 我方声明处 |
| ---: | --- | --- | --- | --- | --- |
| 1 | CheckboxInput | `labelIcon` | 未归类 | CheckboxInput.tsx:649 (`labelIcon={labelIcon}`) | packages/core/src/components/CheckboxInput/CheckboxInput.vue |
| 2 | DateTimeInput | `controlXstyle` | Field 样式别名 | DateTimeInput.tsx:1793 (`controlXstyle,`)<br>TouchDateTimeField.tsx:1309 (`stylex.props(styles.touchRow, controlXstyle),`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 3 | BottomSheet | `onCancel` | 事件回调 prop | BottomSheetSwitcher.tsx:1081,1082 (`() => composeEventHandlers(onCancel, handleCancel),`) | packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue |
| 4 | Chat | `onClick` | 事件回调 prop | ChatLayoutScrollButton.tsx:179 (`onClick={onClick}`)<br>ChatSendButton.tsx:100,132 (`onClick,`) | packages/core/src/components/Chat/ChatSendButton.vue |
| 5 | DateInput | `onEntryErrorChange` | 事件回调 prop | DateInput.tsx:761,1215,1225 (`onEntryErrorChange,`)<br>NativeDateField.tsx:365 (`hasEntryErrorCallback: onEntryErrorChange != null,`) | packages/core/src/components/DateInput/TouchDateField.vue |
| 6 | Chat | `debounceMs` | 未归类 | ChatComposerInput.tsx:386,655 (`debounceMs = 150,`)<br>useTriggerMenu.tsx:639,641,648 (`if (isAsync && debounceMs > 0) {`) | packages/core/src/components/Chat/ChatComposerInput.vue |
| 7 | CheckboxList | `controlClassName` | Field 样式别名 | CheckboxList.tsx:340 (`controlClassName,`) | packages/core/src/components/CheckboxList/CheckboxList.vue |
| 8 | ComplexSelector | `controlClassName` | Field 样式别名 | ComplexSelector.tsx:637,978 (`controlClassName != null \|\|`) | packages/core/src/components/ComplexSelector/ComplexSelector.vue |
| 9 | ComplexSelector | `controlStyle` | Field 样式别名 | ComplexSelector.tsx:638,979 (`controlStyle != null),`) | packages/core/src/components/ComplexSelector/ComplexSelector.vue |
| 10 | ComplexSelector | `controlXstyle` | Field 样式别名 | ComplexSelector.tsx:636,976 (`controlXstyle != null \|\|`) | packages/core/src/components/ComplexSelector/ComplexSelector.vue |
| 11 | DateInput | `nativePicker` | 自适应呈现未接线 | DateInput.tsx:1199,1205,1210 (`props.nativePicker !== undefined,`)<br>useCalendarPresentation.ts:60 (`effectivePickerPresentation(presentation, nativePicker),`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 12 | DateInput | `nativePicker` | 自适应呈现未接线 | DateInput.tsx:1199,1205,1210 (`props.nativePicker !== undefined,`)<br>useCalendarPresentation.ts:60 (`effectivePickerPresentation(presentation, nativePicker),`) | packages/core/src/components/DateInput/TouchDateField.vue |
| 13 | DateInput | `presentation` | 自适应呈现未接线 | DateInput.tsx:1204,1207,1209 (`props.presentation,`)<br>useCalendarPresentation.ts:42,60 (`const isNativeOverridden = presentation === 'native' && !isNativeCalendar;`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 14 | DateInput | `presentation` | 自适应呈现未接线 | DateInput.tsx:1204,1207,1209 (`props.presentation,`)<br>useCalendarPresentation.ts:42,60 (`const isNativeOverridden = presentation === 'native' && !isNativeCalendar;`) | packages/core/src/components/DateInput/TouchDateField.vue |
| 15 | DateRangeInput | `controlXstyle` | Field 样式别名 | DateRangeInput.tsx:818 (`controlXstyle,`) | packages/core/src/components/DateRangeInput/DateRangeInput.vue |
| 16 | ComplexSelector | `disabledMessage` | Tooltip 未接线 | ComplexSelector.tsx:667,937,1059 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/ComplexSelector/ComplexSelector.vue |
| 17 | ContextMenu | `presentation` | 自适应呈现未接线 | ContextMenu.tsx:398 (`const resolvedPresentation = useAdaptivePresentation(presentation);`) | packages/core/src/components/ContextMenu/ContextMenu.vue |
| 18 | Calendar | `handleRef` | Vue 映射：ref 回调→defineExpose | Calendar.tsx:302,403 (`handleRef,`) | packages/core/src/components/Calendar/Calendar.vue |
| 19 | BottomSheet | `children` | Vue 映射：children→插槽 | BottomSheet.tsx:962,1336 (`{children}`)<br>BottomSheetPanel.tsx:1366 (`{children}`) | packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue |
| 20 | DateInput | `calendar` | 内部适配器 props | DateInput.tsx:748,1203,1211 (`calendar,`)<br>MonthScroller.tsx:922,923,930 (`...calendarYearMonthOf(calendar, month),`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 21 | DateInput | `entryErrorBehavior` | 内部适配器 props | DateInput.tsx:731,1216,1245 (`const resolvedEntryErrorBehavior = useEntryErrorBehavior(entryErrorBehavior);`)<br>useTypedDate.ts:148,169,439 (`(isCommitted \|\| (result.isComplete && entryErrorBehavior === 'complete'))`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 22 | DateInput | `entryErrorBehavior` | 内部适配器 props | DateInput.tsx:731,1216,1245 (`const resolvedEntryErrorBehavior = useEntryErrorBehavior(entryErrorBehavior);`)<br>useTypedDate.ts:148,169,439 (`(isCommitted \|\| (result.isComplete && entryErrorBehavior === 'complete'))`) | packages/core/src/components/DateInput/TouchDateField.vue |
| 23 | DateInput | `isLooping` | 内部适配器 props | PickerWheel.tsx:278 (`const loops = isLooping && rowCount > 1;`) | packages/core/src/components/DateInput/PickerWheel.vue |
| 24 | DateInput | `numberOfMonths` | 内部适配器 props | DateInput.tsx:1100 (`numberOfMonths={numberOfMonths}`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 25 | DateInput | `numberOfMonths` | 内部适配器 props | DateInput.tsx:1100 (`numberOfMonths={numberOfMonths}`) | packages/core/src/components/DateInput/TouchDateField.vue |
| 26 | DateInput | `weekStartsOn` | 内部适配器 props | DateInput.tsx:1101 (`weekStartsOn={weekStartsOn}`)<br>MonthScroller.tsx:776,810,865 (`const column = (plainDateDayOfWeek(date) - weekStartsOn + 7) % 7;`) | packages/core/src/components/DateInput/NativeDateField.vue |
| 27 | Chat | `className` | BaseProps 三件套 | ChatComposer.tsx:403,568 (`className,`)<br>ChatComposerDrawer.tsx:298 (`className,`) | packages/core/src/components/Chat/ChatComposerInput.vue |
| 28 | Chat | `className` | BaseProps 三件套 | ChatComposer.tsx:403,568 (`className,`)<br>ChatComposerDrawer.tsx:298 (`className,`) | packages/core/src/components/Chat/ChatSendButton.vue |
| 29 | Chat | `style` | BaseProps 三件套 | ChatComposer.tsx:404,569 (`style,`)<br>ChatComposerDrawer.tsx:299 (`style,`) | packages/core/src/components/Chat/ChatComposerInput.vue |
| 30 | CheckboxInput | `className` | BaseProps 三件套 | CheckboxInput.tsx:511 (`className,`) | packages/core/src/components/CheckboxInput/CheckboxInput.vue |
| 31 | CheckboxInput | `style` | BaseProps 三件套 | CheckboxInput.tsx:512 (`style,`) | packages/core/src/components/CheckboxInput/CheckboxInput.vue |
| 32 | CheckboxList | `className` | BaseProps 三件套 | CheckboxListItem.tsx:386 (`className={className}`) | packages/core/src/components/CheckboxList/CheckboxList.vue |
| 33 | CheckboxList | `style` | BaseProps 三件套 | CheckboxListItem.tsx:387 (`style={style}`) | packages/core/src/components/CheckboxList/CheckboxList.vue |
| 34 | CheckboxList | `style` | BaseProps 三件套 | CheckboxListItem.tsx:387 (`style={style}`) | packages/core/src/components/CheckboxList/CheckboxListItem.vue |
| 35 | CheckboxList | `xstyle` | BaseProps 三件套 | CheckboxListItem.tsx:383 (`xstyle,`) | packages/core/src/components/CheckboxList/CheckboxList.vue |
| 36 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteEmpty.vue |
| 37 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteFooter.vue |
| 38 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteGroup.vue |
| 39 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteInput.vue |
| 40 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteItem.vue |
| 41 | CommandPalette | `style` | BaseProps 三件套 | CommandPaletteEmpty.tsx:88 (`style,`)<br>CommandPaletteFooter.tsx:108 (`style,`) | packages/core/src/components/CommandPalette/CommandPaletteList.vue |
| 42 | DateInput | `keptDay` | 内部适配器 props | MonthYearWheels.tsx:136,140 (`day: keptDay,`)<br>TouchDateField.tsx:773,1258 (`keptDay,`) | packages/core/src/components/DateInput/MonthYearWheels.vue |
| 43 | DateInput | `nativePicker` | 自适应呈现未接线 | DateInput.tsx:1199,1205,1210 (`props.nativePicker !== undefined,`)<br>useCalendarPresentation.ts:60 (`effectivePickerPresentation(presentation, nativePicker),`) | packages/core/src/components/DateInput/DateInputPointerField.vue |
| 44 | DateInput | `presentation` | 自适应呈现未接线 | DateInput.tsx:1204,1207,1209 (`props.presentation,`)<br>useCalendarPresentation.ts:42,60 (`const isNativeOverridden = presentation === 'native' && !isNativeCalendar;`) | packages/core/src/components/DateInput/DateInputPointerField.vue |
| 45 | DateTimeInput | `controlXstyle` | Field 样式别名 | DateTimeInput.tsx:1793 (`controlXstyle,`)<br>TouchDateTimeField.tsx:1309 (`stylex.props(styles.touchRow, controlXstyle),`) | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue |
| 46 | DateTimeInput | `controlXstyle` | Field 样式别名 | DateTimeInput.tsx:1793 (`controlXstyle,`)<br>TouchDateTimeField.tsx:1309 (`stylex.props(styles.touchRow, controlXstyle),`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 47 | DateTimeInput | `disabledMessage` | Tooltip 未接线 | DateTimeInput.tsx:829,2160 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`)<br>TouchDateTimeField.tsx:522,1492 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 48 | DateTimeInput | `disabledMessage` | Tooltip 未接线 | DateTimeInput.tsx:829,2160 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`)<br>TouchDateTimeField.tsx:522,1492 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 49 | DropdownMenu | `onClick` | 事件回调 prop | DropdownMenu.tsx:781,1133,1139 (`onClick?.();`)<br>DropdownMenuCheckboxItem.tsx:196,198 (`onClick?.(event as MouseEvent<HTMLElement>);`) | packages/core/src/components/DropdownMenu/DropdownMenu.vue |
| 50 | DateTimeInput | `onEntryErrorChange` | 事件回调 prop | DateTimeInput.tsx:1115,1129 (`onEntryErrorChange,`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 51 | DateTimeInput | `nativeMode` | 自适应呈现未接线 | DateTimeInput.tsx:767,774,775 (`const usesNativePicker = nativeMode !== 'off';`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 52 | DateTimeInput | `nativePicker` | 自适应呈现未接线 | DateTimeInput.tsx:2183,2189,2194 (`props.nativePicker !== undefined,`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 53 | DateTimeInput | `nativePicker` | 自适应呈现未接线 | DateTimeInput.tsx:2183,2189,2194 (`props.nativePicker !== undefined,`) | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue |
| 54 | DateTimeInput | `nativePicker` | 自适应呈现未接线 | DateTimeInput.tsx:2183,2189,2194 (`props.nativePicker !== undefined,`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 55 | DateTimeInput | `presentation` | 自适应呈现未接线 | DateTimeInput.tsx:2188,2193,2204 (`props.presentation,`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 56 | DateTimeInput | `presentation` | 自适应呈现未接线 | DateTimeInput.tsx:2188,2193,2204 (`props.presentation,`) | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue |
| 57 | DateTimeInput | `presentation` | 自适应呈现未接线 | DateTimeInput.tsx:2188,2193,2204 (`props.presentation,`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 58 | DropdownMenu | `aria-labelledby` | 未归类 | DropdownMenuGroup.tsx:109 (`aria-labelledby={hasTitle ? headingId : ariaLabelledBy}`) | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue |
| 59 | DropdownMenu | `menuWidth` | 未归类 | DropdownMenu.tsx:1643,1644 (`const resolvedMenuWidth = menuWidth`)<br>DropdownMenuSubMenu.tsx:543,1147,1148 (`menuWidth,`) | packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue |
| 60 | DropdownMenu | `presentation` | 自适应呈现未接线 | DropdownMenu.tsx:1930,1972 (`'items' in props ? (props.presentation ?? 'popover') : 'popover';`)<br>DropdownMenuSubMenu.tsx:545,604,605 (`presentation = 'adaptive',`) | packages/core/src/components/DropdownMenu/DropdownMenu.vue |
| 61 | DropdownMenu | `presentation` | 自适应呈现未接线 | DropdownMenu.tsx:1930,1972 (`'items' in props ? (props.presentation ?? 'popover') : 'popover';`)<br>DropdownMenuSubMenu.tsx:545,604,605 (`presentation = 'adaptive',`) | packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue |
| 62 | DateTimeInput | `calendar` | 内部适配器 props | DateTimeInput.tsx:1100,2187,2201 (`calendar,`)<br>TouchDateTimeField.tsx:597,598,675 (`const calendar = useCalendarSystem(calendarProp, 'DateTimeInput');`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 63 | DateTimeInput | `numberOfMonths` | 内部适配器 props | DateTimeInput.tsx:2103 (`numberOfMonths={numberOfMonths}`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 64 | DateTimeInput | `numberOfMonths` | 内部适配器 props | DateTimeInput.tsx:2103 (`numberOfMonths={numberOfMonths}`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 65 | DateTimeInput | `timeIncrement` | 内部适配器 props | DateTimeInput.tsx:777,1693,1711 (`timeIncrement === 1 &&`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 66 | DateTimeInput | `timeIncrement` | 内部适配器 props | DateTimeInput.tsx:777,1693,1711 (`timeIncrement === 1 &&`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 67 | DateTimeInput | `timeOptionInterval` | 内部适配器 props | DateTimeInput.tsx:778,941,944 (`timeOptionInterval === undefined);`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 68 | DateTimeInput | `timeOptionInterval` | 内部适配器 props | DateTimeInput.tsx:778,941,944 (`timeOptionInterval === undefined);`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 69 | DateTimeInput | `weekStartsOn` | 内部适配器 props | DateTimeInput.tsx:2104 (`weekStartsOn={weekStartsOn}`)<br>TouchDateTimeField.tsx:596,669,670 (`const weekStartsOn = normalizeDayOfWeek(weekStartsOnProp);`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 70 | DropdownMenu | `children` | Vue 映射：children→插槽 | DropdownMenu.tsx:951,1690 (`const children = props.children;`)<br>DropdownMenuGroup.tsx:121 (`{children}`) | packages/core/src/components/DropdownMenu/DropdownMenuGroup.vue |
| 71 | DropdownMenu | `children` | Vue 映射：children→插槽 | DropdownMenu.tsx:951,1690 (`const children = props.children;`)<br>DropdownMenuGroup.tsx:121 (`{children}`) | packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.vue |
| 72 | DateTimeInput | `entryErrorBehavior` | 内部适配器 props | DateTimeInput.tsx:889 (`const resolvedEntryErrorBehavior = useEntryErrorBehavior(entryErrorBehavior);`) | packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue |
| 73 | DateTimeInput | `entryErrorBehavior` | 内部适配器 props | DateTimeInput.tsx:889 (`const resolvedEntryErrorBehavior = useEntryErrorBehavior(entryErrorBehavior);`) | packages/core/src/components/DateTimeInput/DateTimeInputPointerField.vue |
| 74 | DateTimeInput | `entryErrorBehavior` | 内部适配器 props | DateTimeInput.tsx:889 (`const resolvedEntryErrorBehavior = useEntryErrorBehavior(entryErrorBehavior);`) | packages/core/src/components/DateTimeInput/TouchDateTimeField.vue |
| 75 | Dialog | `style` | BaseProps 三件套 | Dialog.tsx:1002,1052 (`style,`)<br>DialogHeader.tsx:244 (`style={style}`) | packages/core/src/components/Dialog/Dialog.vue |
| 76 | Dialog | `style` | BaseProps 三件套 | Dialog.tsx:1002,1052 (`style,`)<br>DialogHeader.tsx:244 (`style={style}`) | packages/core/src/components/Dialog/DialogHeader.vue |
| 77 | Drawer | `style` | BaseProps 三件套 | Drawer.tsx:613 (`style,`)<br>DrawerHeader.tsx:196 (`style={style}`) | packages/core/src/components/Drawer/Drawer.vue |
| 78 | Drawer | `style` | BaseProps 三件套 | Drawer.tsx:613 (`style,`)<br>DrawerHeader.tsx:196 (`style={style}`) | packages/core/src/components/Drawer/DrawerHeader.vue |
| 79 | DropdownMenu | `className` | BaseProps 三件套 | DropdownMenu.tsx:873,1892 (`className,`)<br>DropdownMenuCheckboxItem.tsx:249 (`className,`) | packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue |
| 80 | DropdownMenu | `className` | BaseProps 三件套 | DropdownMenu.tsx:873,1892 (`className,`)<br>DropdownMenuCheckboxItem.tsx:249 (`className,`) | packages/core/src/components/DropdownMenu/DropdownMenuItem.vue |
| 81 | DropdownMenu | `className` | BaseProps 三件套 | DropdownMenu.tsx:873,1892 (`className,`)<br>DropdownMenuCheckboxItem.tsx:249 (`className,`) | packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue |
| 82 | Field | `style` | BaseProps 三件套 | Field.tsx:307,344 (`style,`)<br>FieldLabel.tsx:342 (`style,`) | packages/core/src/components/Field/InputClearButton.vue |
| 83 | DropdownMenu | `data-testid` | React 别名：data-* | DropdownMenu.tsx:853,1827 (`data-testid={testId}`)<br>DropdownMenuSubMenu.tsx:554,1303 (`'data-testid': testId,`) | packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue |
| 84 | DropdownMenu | `data-testid` | React 别名：data-* | DropdownMenu.tsx:853,1827 (`data-testid={testId}`)<br>DropdownMenuSubMenu.tsx:554,1303 (`'data-testid': testId,`) | packages/core/src/components/DropdownMenu/DropdownMenuItem.vue |
| 85 | DropdownMenu | `data-testid` | React 别名：data-* | DropdownMenu.tsx:853,1827 (`data-testid={testId}`)<br>DropdownMenuSubMenu.tsx:554,1303 (`'data-testid': testId,`) | packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue |
| 86 | Markdown | `plugins` | 未归类 | Markdown.tsx:842,918,935 (`for (const plugin of plugins) {`)<br>parser.ts:680,682 (`plugins,`) | packages/core/src/components/Markdown/Markdown.vue |
| 87 | Markdown | `inlinePlugins` | 未归类 | Markdown.tsx:1020,1021,1057 (`if (inlinePlugins && inlinePlugins.length > 0) {`) | packages/core/src/components/Markdown/Markdown.vue |
| 88 | Markdown | `codeLanguages` | 未归类 | Markdown.tsx:1586,1704,1750 (`const language = listedLanguage(codeLanguages, fenceWord) ?? fenceWord;`) | packages/core/src/components/Markdown/Markdown.vue |
| 89 | Markdown | `autolink` | 未归类 | Markdown.tsx:2329,2330,2335 (`() => ({sourceIds, autolink, plugins: syntaxPlugins}),`) | packages/core/src/components/Markdown/Markdown.vue |
| 90 | List | `reorderable` | 未归类 | List.tsx:361 (`reorderable,`)<br>ListReorderScope.tsx:42 (`const {session, options} = useReorderSession(reorderable, getList, hintId);`) | packages/core/src/components/List/List.vue |
| 91 | MultiSelector | `renderTrigger` | 未归类 | MultiSelector.tsx:1204,1471,2593 (`renderTrigger != null &&`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 92 | NumberInput | `labelIcon` | 未归类 | NumberInput.tsx:1608 (`labelIcon={labelIcon}`) | packages/core/src/components/NumberInput/NumberInput.vue |
| 93 | Pagination | `as` | 未归类 | Pagination.tsx:648 (`as,`) | packages/core/src/components/Pagination/Pagination.vue |
| 94 | Selector | `isReadOnly` | 未归类 | Selector.tsx:1276 (`const isEffectivelyReadOnly = isReadOnly && !isDisabled;`) | packages/core/src/components/Selector/SelectorControl.vue |
| 95 | Selector | `placement` | 未归类 | Selector.tsx:1450,1471,1576 (`const shouldOverlaySelectedItem = placement == null && !hasSearch;`)<br>hooks.ts:225,302,304 (`commitPosition(placement?.offset ?? 0, true);`) | packages/core/src/components/Selector/SelectorControl.vue |
| 96 | SideNav | `actions` | 未归类 | SideNavItem.tsx:635,954 (`const hasActions = !!actions;`) | packages/core/src/components/SideNav/SideNavItem.vue |
| 97 | SideNav | `as` | 未归类 | SideNavHeading.tsx:409 (`const LinkComponent = useLinkComponent(as);`)<br>SideNavItem.tsx:368,778,907 (`const LinkComponent = useLinkComponent(as);`) | packages/core/src/components/SideNav/SideNavItem.vue |
| 98 | SideNav | `selectedIcon` | 未归类 | SideNavItem.tsx:627 (`const displayIcon = isSelected && selectedIcon ? selectedIcon : icon;`) | packages/core/src/components/SideNav/SideNavItem.vue |
| 99 | Table | `contextMenuActions` | 未归类 | TableCell.tsx:231,267 (`const hasContextMenu = hasTableContextActions(contextMenuActions);`)<br>TableHeaderCell.tsx:188,213 (`const hasContextMenu = hasTableContextActions(contextMenuActions);`) | packages/core/src/components/Table/TableCell.vue |
| 100 | Table | `contextMenuActions` | 未归类 | TableCell.tsx:231,267 (`const hasContextMenu = hasTableContextActions(contextMenuActions);`)<br>TableHeaderCell.tsx:188,213 (`const hasContextMenu = hasTableContextActions(contextMenuActions);`) | packages/core/src/components/Table/TableHeaderCell.vue |
| 101 | TimeInput | `presentation` | 自适应呈现未接线 | TimeInput.tsx:1033,1039,1057 (`props.presentation,`) | packages/core/src/components/TimeInput/TimeInput.vue |
| 102 | Typeahead | `menu` | 未归类 | BaseTypeahead.tsx:1011,1130,2211 (`const isDialogMenu = menu?.role === 'dialog';`)<br>Typeahead.tsx:843 (`menu={menu}`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 103 | Typeahead | `startIcon` | 未归类 | Typeahead.tsx:766,767 (`{startIcon &&`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 104 | OverflowList | `onOverflowChange` | 事件回调 prop | OverflowList.tsx:305,379,389 (`const measurementKey = onOverflowChange`) | packages/core/src/components/OverflowList/OverflowList.vue |
| 105 | MultiSelector | `controlClassName` | Field 样式别名 | MultiSelector.tsx:1209,2727 (`controlClassName != null \|\|`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 106 | MultiSelector | `controlStyle` | Field 样式别名 | MultiSelector.tsx:1210,2728 (`controlStyle != null),`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 107 | MultiSelector | `controlXstyle` | Field 样式别名 | MultiSelector.tsx:1208,2725 (`controlXstyle != null \|\|`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 108 | MultiSelector | `indicatorPosition` | 未归类 | MultiSelector.tsx:2176,2191,2199 (`indicatorPosition === 'end' && styles.checkboxDecorativeEnd,`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 109 | OverflowList | `overflowRenderer` | 未归类 | OverflowList.tsx:365,454,458 (`const measureIndicator = overflowRenderer?.(allItems);`) | packages/core/src/components/OverflowList/OverflowList.vue |
| 110 | Popover | `presentation` | 自适应呈现未接线 | Popover.tsx:112,136,560 (`const isAdaptive = presentation === 'adaptive';`) | packages/core/src/components/Popover/PopoverSurface.vue |
| 111 | PowerSearch | `config` | 未归类 | PowerSearch.tsx:618,634,635 (`if (process.env.NODE_ENV !== 'production' && configProp == null) {`)<br>PowerSearchBottomSheet.tsx:800,878,882 (`config={config}`) | packages/core/src/components/PowerSearch/PowerSearchToken.vue |
| 112 | PowerSearch | `presentation` | 自适应呈现未接线 | PowerSearch.tsx:646 (`const resolvedPresentation = useAdaptivePresentation(presentation);`)<br>PowerSearchValueEditor.tsx:163,228,401 (`const width = presentation === 'bottom-sheet' ? '100%' : undefined;`) | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue |
| 113 | Selector | `controlClassName` | Field 样式别名 | Selector.tsx:2388 (`controlClassName,`) | packages/core/src/components/Selector/Selector.vue |
| 114 | Table | `scrollWrapper` | 未归类 | BaseTable.tsx:709,712,725 (`if (ScrollWrapper == null) {`) | packages/core/src/components/Table/Table.vue |
| 115 | Tokenizer | `controlClassName` | Field 样式别名 | Tokenizer.tsx:2027,2285,2482 (`controlClassName,`) | packages/core/src/components/Tokenizer/Tokenizer.vue |
| 116 | Tokenizer | `renderToken` | 未归类 | Tokenizer.tsx:1920,1926,2360 (`if (renderToken) {`) | packages/core/src/components/Tokenizer/Tokenizer.vue |
| 117 | TreeList | `aria-labelledby` | 未归类 | TreeList.tsx:760 (`aria-labelledby={hasHeader ? headerId : ariaLabelledby}`) | packages/core/src/components/TreeList/TreeList.vue |
| 118 | Typeahead | `controlClassName` | Field 样式别名 | Typeahead.tsx:763 (`controlClassName,`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 119 | Typeahead | `controlStyle` | Field 样式别名 | Typeahead.tsx:764 (`controlStyle,`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 120 | Typeahead | `controlXstyle` | Field 样式别名 | Typeahead.tsx:761 (`controlXstyle,`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 121 | Typeahead | `disabledMessage` | Tooltip 未接线 | Typeahead.tsx:492,880 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/Typeahead/Typeahead.vue |
| 122 | Typeahead | `group` | 未归类 | BaseTypeahead.tsx:555,2364,2365 (`group => group.items,`) | packages/core/src/components/Typeahead/TypeaheadItem.vue |
| 123 | Typeahead | `hasAutoFocus` | 未归类 | BaseTypeahead.tsx:2462,2463 (`autoFocus={hasAutoFocus}`)<br>Typeahead.tsx:821 (`hasAutoFocus={hasAutoFocus}`) | packages/core/src/components/Typeahead/BaseTypeahead.vue |
| 124 | MultiSelector | `disabledMessage` | Tooltip 未接线 | MultiSelector.tsx:1286,2860 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 125 | MultiSelector | `hasCreate` | 未归类 | MultiSelector.tsx:1340,1347,1389 (`if (hasCreate && !hasSearch && process.env.NODE_ENV !== 'production') {`) | packages/core/src/components/MultiSelector/MultiSelector.vue |
| 126 | SegmentedControl | `disabledMessage` | Tooltip 未接线 | SegmentedControl.tsx:343,497 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/SegmentedControl/SegmentedControl.vue |
| 127 | Selector | `disabledMessage` | Tooltip 未接线 | Selector.tsx:1326,2517 (`const showsDisabledMessage = isDisabled && !!disabledMessage;`) | packages/core/src/components/Selector/Selector.vue |
| 128 | SideNav | `collapsible` | 未归类 | SideNav.tsx:121,130,155 (`const fromCollapsible = typeof collapsible === 'object' ? collapsible : {};`)<br>SideNavCollapseButton.tsx:152,161,223 (`collapsible,`) | packages/core/src/components/SideNav/SideNavCollapseButton.vue |
| 129 | SideNav | `collapsible` | 未归类 | SideNav.tsx:121,130,155 (`const fromCollapsible = typeof collapsible === 'object' ? collapsible : {};`)<br>SideNavCollapseButton.tsx:152,161,223 (`collapsible,`) | packages/core/src/components/SideNav/SideNavItem.vue |
| 130 | TimeInput | `nativePicker` | 自适应呈现未接线 | TimeInput.tsx:1030,1034,1040 (`props.nativePicker !== undefined,`) | packages/core/src/components/TimeInput/TimeInput.vue |
| 131 | TreeList | `animatedLayout` | 未归类 | TreeList.tsx:334,366,441 (`animatedLayoutProp ?? (isTouch ? ownLayout : undefined);`) | packages/core/src/components/TreeList/TreeList.vue |
| 132 | TreeList | `aria-label` | 未归类 | TreeList.tsx:759 (`aria-label={hasHeader ? undefined : ariaLabel}`) | packages/core/src/components/TreeList/TreeList.vue |
| 133 | Indicator | `size` | 未归类 | CheckIndicator.tsx:161 (`size={iconSizeForIndicator[size]}`)<br>CheckboxIndicator.tsx:206,216,232 (`size,`) | packages/core/src/components/Indicator/CheckIndicator.vue |
| 134 | Layout | `children` | Vue 映射：children→插槽 | Layout.tsx:296,299,367 (`if (children == null) {`)<br>LayoutContainerScope.tsx:29 (`{children}`) | packages/core/src/components/Layout/LayoutContent.vue |
| 135 | Layout | `children` | Vue 映射：children→插槽 | Layout.tsx:296,299,367 (`if (children == null) {`)<br>LayoutContainerScope.tsx:29 (`{children}`) | packages/core/src/components/Layout/LayoutFooter.vue |
| 136 | Layout | `children` | Vue 映射：children→插槽 | Layout.tsx:296,299,367 (`if (children == null) {`)<br>LayoutContainerScope.tsx:29 (`{children}`) | packages/core/src/components/Layout/LayoutHeader.vue |
| 137 | Layout | `children` | Vue 映射：children→插槽 | Layout.tsx:296,299,367 (`if (children == null) {`)<br>LayoutContainerScope.tsx:29 (`{children}`) | packages/core/src/components/Layout/LayoutPanel.vue |
| 138 | MobileNav | `children` | Vue 映射：children→插槽 | MobileNav.tsx:809 (`{children}`)<br>MobileNavToggle.tsx:108 (`icon={children ?? <Icon icon="menu" color="inherit" />}`) | packages/core/src/components/MobileNav/MobileNavToggle.vue |
| 139 | PowerSearch | `config` | 内部适配器 props | PowerSearch.tsx:618,634,635 (`if (process.env.NODE_ENV !== 'production' && configProp == null) {`)<br>PowerSearchBottomSheet.tsx:800,878,882 (`config={config}`) | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue |
| 140 | PowerSearch | `fieldLabel` | 内部适配器 props | PowerSearch.tsx:755,761,1170 (`const label = formatTokenLabel(t, fieldLabel, operatorLabel);`)<br>PowerSearchBottomSheet.tsx:759,770,780 (`label={fieldLabel}`) | packages/core/src/components/PowerSearch/PowerSearchBottomSheet.vue |
| 141 | PowerSearch | `fieldLabel` | 内部适配器 props | PowerSearch.tsx:755,761,1170 (`const label = formatTokenLabel(t, fieldLabel, operatorLabel);`)<br>PowerSearchBottomSheet.tsx:759,770,780 (`label={fieldLabel}`) | packages/core/src/components/PowerSearch/PowerSearchValueEditor.vue |
| 142 | PowerSearch | `maxOperatorMenuItems` | 内部适配器 props | PowerSearch.tsx:1352,1367,1685 (`maxMenuItems={maxOperatorMenuItems}`)<br>PowerSearchBottomSheet.tsx:2034,2049 (`maxMenuItems={maxOperatorMenuItems}`) | packages/core/src/components/PowerSearch/PowerSearchBottomSheet.vue |
| 143 | SideNav | `children` | Vue 映射：children→插槽 | SideNav.tsx:899,924,993 (`{children}`)<br>SideNavCollapseButton.tsx:191 (`children ?? (`) | packages/core/src/components/SideNav/SideNav.vue |
| 144 | SideNav | `children` | Vue 映射：children→插槽 | SideNav.tsx:899,924,993 (`{children}`)<br>SideNavCollapseButton.tsx:191 (`children ?? (`) | packages/core/src/components/SideNav/SideNavCollapseButton.vue |
| 145 | SideNav | `children` | Vue 映射：children→插槽 | SideNav.tsx:899,924,993 (`{children}`)<br>SideNavCollapseButton.tsx:191 (`children ?? (`) | packages/core/src/components/SideNav/SideNavSection.vue |
| 146 | SideNav | `handleRef` | Vue 映射：ref 回调→defineExpose | SideNav.tsx:851 (`handleRef,`)<br>SideNavCollapseButton.tsx:153,161,230 (`handleRef,`) | packages/core/src/components/SideNav/SideNavCollapseButton.vue |
| 147 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/Table.vue |
| 148 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableBody.vue |
| 149 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableCell.vue |
| 150 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableFooter.vue |
| 151 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableHeader.vue |
| 152 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableHeaderCell.vue |
| 153 | Table | `children` | Vue 映射：children→插槽 | BaseTable.tsx:639,858,1081 (`const mode = children ? 'children' : 'data';`)<br>Table.tsx:319 (`{children}`) | packages/core/src/components/Table/TableRow.vue |
| 154 | ToggleButton | `children` | Vue 映射：children→插槽 | ToggleButton.tsx:340,347,352 (`children != null ? (`)<br>ToggleButtonGroup.tsx:220,305 (`children,`) | packages/core/src/components/ToggleButton/ToggleButton.vue |
| 155 | MobileNav | `xstyle` | BaseProps 三件套 | MobileNav.tsx:746 (`xstyle,`)<br>MobileNavToggle.tsx:113 (`xstyle={xstyle}`) | packages/core/src/components/MobileNav/MobileNavToggle.vue |
| 156 | Pagination | `xstyle` | BaseProps 三件套 | Pagination.tsx:925 (`stylex.props(styles.root, xstyle),`) | packages/core/src/components/Pagination/Pagination.vue |
| 157 | RadioList | `className` | BaseProps 三件套 | RadioListItem.tsx:433 (`{className, style},`) | packages/core/src/components/RadioList/RadioList.vue |
| 158 | RadioList | `style` | BaseProps 三件套 | RadioListItem.tsx:433 (`{className, style},`) | packages/core/src/components/RadioList/RadioList.vue |
| 159 | RadioList | `style` | BaseProps 三件套 | RadioListItem.tsx:433 (`{className, style},`) | packages/core/src/components/RadioList/RadioListItem.vue |
| 160 | RadioList | `xstyle` | BaseProps 三件套 | RadioListItem.tsx:416 (`xstyle,`) | packages/core/src/components/RadioList/RadioList.vue |
| 161 | Selector | `xstyle` | BaseProps 三件套 | SelectorOption.tsx:140 (`xstyle={[embeddedStyles.root, xstyle]}`) | packages/core/src/components/Selector/Selector.vue |
| 162 | SideNav | `xstyle` | BaseProps 三件套 | SideNav.tsx:870,894,964 (`stylex.props(styles.topbar, xstyle),`)<br>SideNavHeading.tsx:510,536,612 (`xstyle,`) | packages/core/src/components/SideNav/SideNav.vue |
| 163 | SideNav | `xstyle` | BaseProps 三件套 | SideNav.tsx:870,894,964 (`stylex.props(styles.topbar, xstyle),`)<br>SideNavHeading.tsx:510,536,612 (`xstyle,`) | packages/core/src/components/SideNav/SideNavCollapseButton.vue |
| 164 | SideNav | `xstyle` | BaseProps 三件套 | SideNav.tsx:870,894,964 (`stylex.props(styles.topbar, xstyle),`)<br>SideNavHeading.tsx:510,536,612 (`xstyle,`) | packages/core/src/components/SideNav/SideNavItem.vue |
| 165 | SideNav | `xstyle` | BaseProps 三件套 | SideNav.tsx:870,894,964 (`stylex.props(styles.topbar, xstyle),`)<br>SideNavHeading.tsx:510,536,612 (`xstyle,`) | packages/core/src/components/SideNav/SideNavSection.vue |
| 166 | Switch | `className` | BaseProps 三件套 | Switch.tsx:1133 (`className,`)<br>switchFill.ts:48,54,81 (`className = value;`) | packages/core/src/components/Switch/Switch.vue |
| 167 | Switch | `style` | BaseProps 三件套 | Switch.tsx:1134 (`style,`)<br>useSwitchTouch.ts:447,448 (`const thumbWidth = style == null ? NaN : parseFloat(style.width);`) | packages/core/src/components/Switch/Switch.vue |
| 168 | ToggleButton | `xstyle` | BaseProps 三件套 | ToggleButton.tsx:408 (`xstyle={[isPressed ? pressedStyles.background : undefined, xstyle]}`)<br>ToggleButtonGroup.tsx:225,298 (`xstyle,`) | packages/core/src/components/ToggleButton/ToggleButton.vue |
| 169 | TopNav | `style` | BaseProps 三件套 | TopNav.tsx:273,342 (`style,`)<br>TopNavHeading.tsx:568,589,614 (`style,`) | packages/core/src/components/TopNav/TopNavHeading.vue |
| 170 | TopNav | `xstyle` | BaseProps 三件套 | TopNav.tsx:271,339 (`stylex.props(styles.mobileBar, xstyle),`)<br>TopNavHeading.tsx:565,587,612 (`xstyle,`) | packages/core/src/components/TopNav/TopNav.vue |
| 171 | TopNav | `xstyle` | BaseProps 三件套 | TopNav.tsx:271,339 (`stylex.props(styles.mobileBar, xstyle),`)<br>TopNavHeading.tsx:565,587,612 (`xstyle,`) | packages/core/src/components/TopNav/TopNavItem.vue |
| 172 | TopNav | `xstyle` | BaseProps 三件套 | TopNav.tsx:271,339 (`stylex.props(styles.mobileBar, xstyle),`)<br>TopNavHeading.tsx:565,587,612 (`xstyle,`) | packages/core/src/components/TopNav/TopNavMegaMenu.vue |
| 173 | TopNav | `xstyle` | BaseProps 三件套 | TopNav.tsx:271,339 (`stylex.props(styles.mobileBar, xstyle),`)<br>TopNavHeading.tsx:565,587,612 (`xstyle,`) | packages/core/src/components/TopNav/TopNavMegaMenuItem.vue |
| 174 | TopNav | `xstyle` | BaseProps 三件套 | TopNav.tsx:271,339 (`stylex.props(styles.mobileBar, xstyle),`)<br>TopNavHeading.tsx:565,587,612 (`xstyle,`) | packages/core/src/components/TopNav/TopNavMenu.vue |
| 175 | Typeahead | `xstyle` | BaseProps 三件套 | BaseTypeahead.tsx:2476 (`xstyle,`)<br>TypeaheadItem.tsx:164 (`stylex.props(styles.container, isDisabled && styles.disabled, xstyle),`) | packages/core/src/components/Typeahead/BaseTypeahead.vue |
| 176 | PowerSearch | `data-testid` | React 别名：data-* | PowerSearch.tsx:1624,1733 (`data-testid={testId}`) | packages/core/src/components/PowerSearch/PowerSearch.vue |
| 177 | Timestamp | `data-testid` | React 别名：data-* | Timestamp.tsx:546 (`data-testid={testId}`) | packages/core/src/components/Timestamp/Timestamp.vue |
| 178 | TreeList | `data-testid` | React 别名：data-* | TreeList.tsx:738 (`data-testid={testId}`) | packages/core/src/components/TreeList/TreeList.vue |

### 8.2 官方也 no-op（不构成 parity 缺口，2 个）

| 组件 | prop | 官方证据 |
| --- | --- | --- |
| NumberInput | `entryErrorBehavior` | — |
| VisuallyHidden | `xstyle` | — |

### 8.3 官方无此 prop（Vue 映射 / 内部实现，12 个，人工确认）

| 组件 | prop | 说明 |
| --- | --- | --- |
| DateRangeInput | `autoCapitalize` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| DateRangeInput | `enterKeyHint` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| DateRangeInput | `inputMode` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| Drawer | `data-testid` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| Layer | `returnFocus` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| MultiSelector | `contentXstyle` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| MultiSelector | `placement` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| NumberInput | `changeAction` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| NumberInput | `isLoading` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| Typeahead | `contentXstyle` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| MultiSelector | `data-testid` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |
| Typeahead | `data-testid` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |

## 9. 最严重的 10 个 + 补齐建议

排序口径：官方确实实现（排除「官方也 no-op」误报）× 用户可见行为 > 视觉 > 内部 × 人工核定权重。工作量按「官方源码行数 + 现有基础设施就绪度」粗估。

### 1. `Markdown/plugins` — 插件子系统接受但零接入（行为/内容 · 预估 3–4 人日）

- 声明：packages/core/src/components/Markdown/Markdown.vue（运行时接受，默认值 `undefined`）
- 官方：✅ 官方已实现；读: `for (const plugin of plugins) {`
- 登记：已登记 @ packages/core/src/components/Markdown/README.md:76 / 已登记 @ packages/core/src/components/Markdown/README.md:111 / 📌 人工核定（G14）
- 影响：插件子系统接受但零接入。
- 建议：官方 plugins/*（protocol / semanticFence / sourceDecoration / textTransform / headingLinks / frontmatter / softBreaks / sourceLines，3700+ 行）未移植；Markdown 只实现最小语法子集。

### 2. `Markdown/inlinePlugins` — 行内插件通道零接入（行为/内容 · 预估 1–2 人日）

- 声明：packages/core/src/components/Markdown/Markdown.vue（运行时接受，默认值 `undefined`）
- 官方：✅ 官方已实现；读: `if (inlinePlugins && inlinePlugins.length > 0) {`
- 登记：已登记 @ packages/core/src/components/Markdown/README.md:76 / 📌 人工核定（G14）
- 影响：行内插件通道零接入。
- 建议：移植官方 inlinePlugins 渲染通道（正则命中 → 自定义行内节点），依赖插件子系统。

### 3. `Markdown/codeLanguages` — 语义围栏高亮零接入（行为/内容 · 预估 0.5–1 人日）

- 声明：packages/core/src/components/Markdown/Markdown.vue（运行时接受，默认值 `undefined`）
- 官方：✅ 官方已实现；读: `const language = listedLanguage(codeLanguages, fenceWord) ?? fenceWord;`
- 登记：已登记 @ docs/parity/Markdown.md:58 / 已登记 @ docs/parity/Markdown.md:94 / 已登记 @ packages/core/src/components/Markdown/README.md:76 / 已登记 @ packages/core/src/components/Markdown/README.md:114 / 📌 人工核定（G14）
- 影响：语义围栏高亮零接入。
- 建议：接 `components/CodeBlock/languages`（已移植）做按语言的围栏渲染；当前 fenced code 一律按纯文本。

### 4. `Markdown/autolink` — URL 自动链接零接入（行为/内容 · 预估 0.5 人日）

- 声明：packages/core/src/components/Markdown/Markdown.vue（运行时接受，默认值 `undefined`）
- 官方：✅ 官方已实现；读: `() => ({sourceIds, autolink, plugins: syntaxPlugins}),`
- 登记：已登记 @ docs/parity/Markdown.md:58 / 已登记 @ packages/core/src/components/Markdown/README.md:76 / 📌 人工核定（G14）
- 影响：URL 自动链接零接入。
- 建议：官方 autolink 规则（把裸 URL 渲染成链接）未接；当前只渲染显式 Markdown 链接。

### 5. `CheckboxInput/labelIcon` — 标签图标不渲染（行为/内容 · 预估 0.5 人日）

- 声明：packages/core/src/components/CheckboxInput/CheckboxInput.vue（运行时接受，默认值 `无`）
- 官方：✅ 官方已实现；读: `labelIcon={labelIcon}`
- 登记：已登记 @ docs/parity/CheckboxInput.md:69 / 已登记 @ docs/parity/CheckboxInput.md:74 / 已登记 @ packages/core/src/components/CheckboxInput/README.md:79 / 📌 人工核定
- 影响：标签图标不渲染。
- 建议：parity 文档已登记「接受，未渲染」：labelIcon 依赖 Icon 插槽解析；同族 NumberInput/labelIcon 同样未读。

### 6. `DateTimeInput/controlXstyle` — 控件内联样式完全不生效（行为/内容 · 预估 0.5 人日）

- 声明：packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue（运行时接受，默认值 `无`）
- 官方：✅ 官方已实现；读: `controlXstyle,`
- 登记：📌 人工核定
- 影响：控件内联样式完全不生效。
- 建议：DateTimeInput 父级整对象透传给表面，但三个表面都不读 controlXstyle（Field 家族样式别名）；同族 DateRangeInput 同样。

### 7. `DateTimeInput/disabledMessage` — 禁用原因 tooltip 在 native/touch 表面丢失（行为/内容 · 预估 0.5 人日）

- 声明：packages/core/src/components/DateTimeInput/DateTimeInputNativeField.vue（运行时接受，默认值 `无`）
- 官方：✅ 官方已实现；读: `const showsDisabledMessage = isDisabled && !!disabledMessage;`
- 登记：已登记 @ docs/parity/DateTimeInput.md:43 / 已登记 @ packages/core/src/components/DateTimeInput/README.md:90 / 📌 人工核定（W10-A01）
- 影响：禁用原因 tooltip 在 native/touch 表面丢失。
- 建议：PointerField 已接 disabledMessage（VisuallyHidden 描述），Native/Touch 表面未读；同族 G2 登记 Tooltip 接线残余。

### 8. `List/reorderable` — 拖拽/键盘重排整族未实现（行为/内容 · 预估 3–5 人日）

- 声明：packages/core/src/components/List/List.vue（运行时接受，默认值 `undefined`）
- 官方：✅ 官方已实现；读: `reorderable,`
- 登记：已登记 @ packages/core/src/components/List/README.md:53 / 已登记 @ packages/core/src/components/List/List.vue:41 / 📌 人工核定（W10-A11）
- 影响：拖拽/键盘重排整族未实现。
- 建议：README 已登记「仅接受 prop」：handle/hint/播报/键盘重排全无；需手势宿主（G1/W10-A11）+ 官方 reorder 状态机 + L2 fixtures。

### 9. `MultiSelector/renderTrigger` — 自绘 trigger 模式零效果（行为/内容 · 预估 1–2 人日）

- 声明：packages/core/src/components/MultiSelector/MultiSelector.vue（运行时接受，默认值 `无`）
- 官方：✅ 官方已实现；读: `renderTrigger != null &&`
- 登记：📌 人工核定
- 影响：自绘 trigger 模式零效果。
- 建议：官方 renderTrigger(triggerProps) 允许完全自定义触发器；Vue 只接受 prop 不调用，调用方传函数无任何变化（README/parity 标「未进 L2」）。

### 10. `NumberInput/labelIcon` — 标签图标不渲染（行为/内容 · 预估 0.5 人日）

- 声明：packages/core/src/components/NumberInput/NumberInput.vue（运行时接受，默认值 `无`）
- 官方：✅ 官方已实现；读: `labelIcon={labelIcon}`
- 登记：📌 人工核定
- 影响：标签图标不渲染。
- 建议：同 CheckboxInput：labelIcon 声明但未接入 FieldLabel 的 Icon 解析。

## 10. 附录 A：A 类全量明细（按组件目录）

| 组件 | prop 数 | prop 列表（家族） |
| --- | ---: | --- |
| DateTimeInput | 24 | `controlXstyle`（Field 样式别名）、`controlXstyle`（Field 样式别名）、`controlXstyle`（Field 样式别名）、`disabledMessage`（Tooltip 未接线）、`disabledMessage`（Tooltip 未接线）、`onEntryErrorChange`（事件回调 prop）、`nativeMode`（自适应呈现未接线）、`nativePicker`（自适应呈现未接线）、`nativePicker`（自适应呈现未接线）、`nativePicker`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`calendar`（内部适配器 props）、`numberOfMonths`（内部适配器 props）、`numberOfMonths`（内部适配器 props）、`timeIncrement`（内部适配器 props）、`timeIncrement`（内部适配器 props）、`timeOptionInterval`（内部适配器 props）、`timeOptionInterval`（内部适配器 props）、`weekStartsOn`（内部适配器 props）、`entryErrorBehavior`（内部适配器 props）、`entryErrorBehavior`（内部适配器 props）、`entryErrorBehavior`（内部适配器 props） |
| DateInput | 15 | `onEntryErrorChange`（事件回调 prop）、`nativePicker`（自适应呈现未接线）、`nativePicker`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`calendar`（内部适配器 props）、`entryErrorBehavior`（内部适配器 props）、`entryErrorBehavior`（内部适配器 props）、`isLooping`（内部适配器 props）、`numberOfMonths`（内部适配器 props）、`numberOfMonths`（内部适配器 props）、`weekStartsOn`（内部适配器 props）、`keptDay`（内部适配器 props）、`nativePicker`（自适应呈现未接线）、`presentation`（自适应呈现未接线） |
| DropdownMenu | 14 | `onClick`（事件回调 prop）、`aria-labelledby`（未归类）、`menuWidth`（未归类）、`presentation`（自适应呈现未接线）、`presentation`（自适应呈现未接线）、`ariaLabelledby`（未归类）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`className`（BaseProps 三件套）、`className`（BaseProps 三件套）、`className`（BaseProps 三件套）、`data-testid`（React 别名：data-*）、`data-testid`（React 别名：data-*）、`data-testid`（React 别名：data-*） |
| SideNav | 14 | `actions`（未归类）、`as`（未归类）、`selectedIcon`（未归类）、`collapsible`（未归类）、`collapsible`（未归类）、`dialogLabel`（未归类）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`handleRef`（Vue 映射：ref 回调→defineExpose）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套） |
| Typeahead | 11 | `menu`（未归类）、`startIcon`（未归类）、`controlClassName`（Field 样式别名）、`controlStyle`（Field 样式别名）、`controlXstyle`（Field 样式别名）、`disabledMessage`（Tooltip 未接线）、`group`（未归类）、`hasAutoFocus`（未归类）、`contentXstyle`（Field 样式别名）、`xstyle`（BaseProps 三件套）、`data-testid`（React 别名：data-*） |
| MultiSelector | 10 | `renderTrigger`（未归类）、`controlClassName`（Field 样式别名）、`controlStyle`（Field 样式别名）、`controlXstyle`（Field 样式别名）、`indicatorPosition`（未归类）、`disabledMessage`（Tooltip 未接线）、`hasCreate`（未归类）、`contentXstyle`（Field 样式别名）、`placement`（未归类）、`data-testid`（React 别名：data-*） |
| Table | 10 | `contextMenuActions`（未归类）、`contextMenuActions`（未归类）、`scrollWrapper`（未归类）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽） |
| PowerSearch | 8 | `config`（未归类）、`presentation`（自适应呈现未接线）、`config`（内部适配器 props）、`fieldLabel`（内部适配器 props）、`fieldLabel`（内部适配器 props）、`maxOperatorMenuItems`（内部适配器 props）、`data-testid`（React 别名：data-*）、`dataTestid`（React 别名：data-*） |
| TopNav | 7 | `dialogLabel`（未归类）、`style`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套）、`xstyle`（BaseProps 三件套） |
| CommandPalette | 6 | `style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套） |
| Chat | 5 | `onClick`（事件回调 prop）、`debounceMs`（未归类）、`className`（BaseProps 三件套）、`className`（BaseProps 三件套）、`style`（BaseProps 三件套） |
| CheckboxList | 5 | `controlClassName`（Field 样式别名）、`className`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`xstyle`（BaseProps 三件套） |
| Selector | 5 | `isReadOnly`（未归类）、`placement`（未归类）、`controlClassName`（Field 样式别名）、`disabledMessage`（Tooltip 未接线）、`xstyle`（BaseProps 三件套） |
| ComplexSelector | 4 | `controlClassName`（Field 样式别名）、`controlStyle`（Field 样式别名）、`controlXstyle`（Field 样式别名）、`disabledMessage`（Tooltip 未接线） |
| DateRangeInput | 4 | `controlXstyle`（Field 样式别名）、`autoCapitalize`（未归类）、`enterKeyHint`（未归类）、`inputMode`（未归类） |
| Layout | 4 | `children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽）、`children`（Vue 映射：children→插槽） |
| Markdown | 4 | `plugins`（未归类）、`inlinePlugins`（未归类）、`codeLanguages`（未归类）、`autolink`（未归类） |
| NumberInput | 4 | `labelIcon`（未归类）、`changeAction`（未归类）、`isLoading`（未归类）、`entryErrorBehavior`（未归类） |
| RadioList | 4 | `className`（BaseProps 三件套）、`style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`xstyle`（BaseProps 三件套） |
| TreeList | 4 | `aria-labelledby`（未归类）、`animatedLayout`（未归类）、`aria-label`（未归类）、`data-testid`（React 别名：data-*） |
| CheckboxInput | 3 | `labelIcon`（未归类）、`className`（BaseProps 三件套）、`style`（BaseProps 三件套） |
| Dialog | 3 | `style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`data-testid`（React 别名：data-*） |
| Drawer | 3 | `style`（BaseProps 三件套）、`style`（BaseProps 三件套）、`data-testid`（React 别名：data-*） |
| BottomSheet | 2 | `onCancel`（事件回调 prop）、`children`（Vue 映射：children→插槽） |
| MobileNav | 2 | `children`（Vue 映射：children→插槽）、`xstyle`（BaseProps 三件套） |
| OverflowList | 2 | `onOverflowChange`（事件回调 prop）、`overflowRenderer`（未归类） |
| Pagination | 2 | `as`（未归类）、`xstyle`（BaseProps 三件套） |
| Switch | 2 | `className`（BaseProps 三件套）、`style`（BaseProps 三件套） |
| TimeInput | 2 | `presentation`（自适应呈现未接线）、`nativePicker`（自适应呈现未接线） |
| ToggleButton | 2 | `children`（Vue 映射：children→插槽）、`xstyle`（BaseProps 三件套） |
| Tokenizer | 2 | `controlClassName`（Field 样式别名）、`renderToken`（未归类） |
| Calendar | 1 | `handleRef`（Vue 映射：ref 回调→defineExpose） |
| ContextMenu | 1 | `presentation`（自适应呈现未接线） |
| Field | 1 | `style`（BaseProps 三件套） |
| Indicator | 1 | `size`（未归类） |
| Layer | 1 | `returnFocus`（未归类） |
| List | 1 | `reorderable`（未归类） |
| Popover | 1 | `presentation`（自适应呈现未接线） |
| SegmentedControl | 1 | `disabledMessage`（Tooltip 未接线） |
| Timestamp | 1 | `data-testid`（React 别名：data-*） |
| VisuallyHidden | 1 | `xstyle`（BaseProps 三件套） |

## 11. 附录 B：C 类（降级）明细（按组件目录）

| 组件 | prop 数 | prop 列表 | TEMP-PENDING 编号 |
| --- | ---: | --- | --- |
| DateTimeInput | 15 | `disabledMessage`、`onEntryErrorChange`、`dateConstraints`、`hasClear`、`entryErrorBehavior`、`controlXstyle`、`disabledMessage`、`onEntryErrorChange`、`onEntryErrorChange`、`dateConstraints`、`dateConstraints`、`dateConstraints`、`hasClear`、`hasClear`、`hasClear` | W10-A01 |
| Item | 8 | `href`、`rel`、`swipe`、`swipeActions`、`swipeBehavior`、`target`、`interactiveEl`、`xstyle` | — |
| Link | 6 | `href`、`rel`、`target`、`tooltip`、`download`、`referrerPolicy` | — |
| Table | 5 | `colSpan`、`headers`、`rowSpan`、`scope`、`scope` | — |
| Selector | 4 | `isReadOnly`、`placement`、`hasClear`、`hasClear` | — |
| MoreMenu | 4 | `placement`、`presentation`、`alignment`、`size` | — |
| SegmentedControl | 4 | `isDisabled`、`isDisabled`、`layout`、`size` | — |
| Chat | 3 | `triggers`、`value`、`value` | — |
| CheckboxInput | 3 | `disabledMessage`、`rowPressSurface`、`width` | G29, G1 |
| DropdownMenu | 3 | `href`、`href`、`role` | — |
| Pagination | 3 | `onPageSizeChange`、`isDisabled`、`pageSizeOptions` | W10-A08 |
| Layout | 3 | `paddingBlockEnd`、`resizable`、`width` | — |
| Switch | 3 | `disabledMessage`、`labelIcon`、`labelTooltip` | — |
| DateRangeInput | 2 | `disabledMessage`、`hasClear` | — |
| Markdown | 2 | `isStreaming`、`onLinkClick` | G14 |
| SideNav | 2 | `as`、`collapsible` | W10-A10 |
| Overlay | 2 | `scrim`、`scrim` | — |
| Toast | 2 | `inset`、`inset` | — |
| ToggleButton | 2 | `icon`、`pressedIcon` | — |
| AppShell | 1 | `topNav` | — |
| Banner | 1 | `description` | — |
| Button | 1 | `label` | — |
| ClickableCard | 1 | `isDisabled` | — |
| Collapsible | 1 | `animatedLayout` | — |
| ComplexSelector | 1 | `renderTrigger` | — |
| Divider | 1 | `label` | — |
| EmptyState | 1 | `description` | — |
| HoverCard | 1 | `focusTrigger` | — |
| Lightbox | 1 | `media` | — |
| List | 1 | `animatedLayout` | — |
| MetadataList | 1 | `title` | — |
| OverflowList | 1 | `maxRows` | — |
| Skeleton | 1 | `index` | — |
| StatusDot | 1 | `tooltip` | — |
| Text | 1 | `hasTruncateTooltip` | — |
| Thumbnail | 1 | `alt` | — |
| Timestamp | 1 | `format` | — |
| InternationalizationProvider | 1 | `dir` | — |
| InputGroup | 1 | `size` | — |
| Typeahead | 1 | `menu` | — |

## 12. 附录 C：仅整对象透传的 props（不判静默，需抽查下游）

共 **113** 个：这些 prop 只通过「整个 `props` 对象展开/传入」被消费（`{...props}` / `v-bind="$props"` / `useXxx(props)`）。逐 prop 语义取决于下游消费方，建议在对应 parity 文档抽查。

| 组件 | prop | 机制 |
| --- | --- | --- |
| DateInput | `changeAction` | `{...props}` |
| DateInput | `dateConstraints` | `{...props}` |
| DateInput | `description` | `{...props}` |
| DateInput | `disabledMessage` | `{...props}` |
| DateInput | `entryErrorBehavior` | `{...props}` |
| DateInput | `format` | `{...props}` |
| DateInput | `hasClear` | `{...props}` |
| DateInput | `isDisabled` | `{...props}` |
| DateInput | `isLabelHidden` | `{...props}` |
| DateInput | `isLoading` | `{...props}` |
| DateInput | `isOptional` | `{...props}` |
| DateInput | `isRequired` | `{...props}` |
| DateInput | `label` | `{...props}` |
| DateInput | `labelTooltip` | `{...props}` |
| DateInput | `max` | `{...props}` |
| DateInput | `min` | `{...props}` |
| DateInput | `numberOfMonths` | `{...props}` |
| DateInput | `placeholder` | `{...props}` |
| DateInput | `status` | `{...props}` |
| DateInput | `statusVariant` | `{...props}` |
| DateInput | `value` | `{...props}` |
| DateInput | `weekStartsOn` | `{...props}` |
| DateInput | `defaultValue` | `{...props}` |
| DateInput | `size` | `{...props}` |
| DateInput | `width` | `{...props}` |
| DateInput | `containerClassName` | `{...props}` |
| DateInput | `containerStyle` | `{...props}` |
| DateInput | `containerXstyle` | `{...props}` |
| DateInput | `controlClassName` | `{...props}` |
| DateInput | `controlStyle` | `{...props}` |
| DateInput | `controlXstyle` | `{...props}` |
| DateTimeInput | `changeAction` | `{...props}` |
| DateTimeInput | `containerClassName` | `{...props}` |
| DateTimeInput | `containerStyle` | `{...props}` |
| DateTimeInput | `containerXstyle` | `{...props}` |
| DateTimeInput | `controlClassName` | `{...props}` |
| DateTimeInput | `controlStyle` | `{...props}` |
| DateTimeInput | `description` | `{...props}` |
| DateTimeInput | `hasSeconds` | `{...props}` |
| DateTimeInput | `hourFormat` | `{...props}` |
| DateTimeInput | `isDisabled` | `{...props}` |
| DateTimeInput | `isLabelHidden` | `{...props}` |
| DateTimeInput | `isLoading` | `{...props}` |
| DateTimeInput | `isOptional` | `{...props}` |
| DateTimeInput | `isRequired` | `{...props}` |
| DateTimeInput | `label` | `{...props}` |
| DateTimeInput | `labelTooltip` | `{...props}` |
| DateTimeInput | `max` | `{...props}` |
| DateTimeInput | `min` | `{...props}` |
| DateTimeInput | `numberOfMonths` | `{...props}` |
| DateTimeInput | `placeholder` | `{...props}` |
| DateTimeInput | `status` | `{...props}` |
| DateTimeInput | `timeIncrement` | `{...props}` |
| DateTimeInput | `timeLabel` | `{...props}` |
| DateTimeInput | `timeOptionInterval` | `{...props}` |
| DateTimeInput | `timePlaceholder` | `{...props}` |
| DateTimeInput | `value` | `{...props}` |
| DateTimeInput | `weekStartsOn` | `{...props}` |
| DateTimeInput | `defaultValue` | `{...props}` |
| DateTimeInput | `size` | `{...props}` |
| DateTimeInput | `width` | `{...props}` |
| IconButton | `onClick` | `{...props}` |
| HStack | `as` | `{...props}` |
| HStack | `isScrollable` | `{...props}` |
| HStack | `maxWidth` | `{...props}` |
| HStack | `minHeight` | `{...props}` |
| HStack | `padding` | `{...props}` |
| HStack | `paddingBlock` | `{...props}` |
| HStack | `paddingBlockEnd` | `{...props}` |
| HStack | `paddingBlockStart` | `{...props}` |
| HStack | `paddingInline` | `{...props}` |
| HStack | `paddingInlineEnd` | `{...props}` |
| HStack | `paddingInlineStart` | `{...props}` |
| HStack | `wrap` | `{...props}` |
| HStack | `gap` | `{...props}` |
| HStack | `height` | `{...props}` |
| HStack | `width` | `{...props}` |
| HStack | `xstyle` | `{...props}` |
| IconButton | `as` | `{...props}` |
| IconButton | `clickAction` | `{...props}` |
| IconButton | `form` | `{...props}` |
| IconButton | `href` | `{...props}` |
| IconButton | `isDisabled` | `{...props}` |
| IconButton | `isInterruptible` | `{...props}` |
| IconButton | `isLoading` | `{...props}` |
| IconButton | `label` | `{...props}` |
| IconButton | `name` | `{...props}` |
| IconButton | `rel` | `{...props}` |
| IconButton | `target` | `{...props}` |
| IconButton | `tooltip` | `{...props}` |
| IconButton | `type` | `{...props}` |
| IconButton | `value` | `{...props}` |
| IconButton | `elevation` | `{...props}` |
| IconButton | `size` | `{...props}` |
| IconButton | `variant` | `{...props}` |
| IconButton | `width` | `{...props}` |
| IconButton | `xstyle` | `{...props}` |
| VStack | `as` | `{...props}` |
| VStack | `isScrollable` | `{...props}` |
| VStack | `maxWidth` | `{...props}` |
| VStack | `minHeight` | `{...props}` |
| VStack | `padding` | `{...props}` |
| VStack | `paddingBlock` | `{...props}` |
| VStack | `paddingBlockEnd` | `{...props}` |
| VStack | `paddingBlockStart` | `{...props}` |
| VStack | `paddingInline` | `{...props}` |
| VStack | `paddingInlineEnd` | `{...props}` |
| VStack | `paddingInlineStart` | `{...props}` |
| VStack | `wrap` | `{...props}` |
| VStack | `gap` | `{...props}` |
| VStack | `height` | `{...props}` |
| VStack | `width` | `{...props}` |
| VStack | `xstyle` | `{...props}` |

## 13. 复现与局限

```bash
# 必需：仓库内 ad-hoc 重签的 node（否则 rolldown 原生模块加载失败）
export PATH=$PWD/.tools/node/bin:$PATH
node scripts/audit-silent-props.mjs            # 生成 docs/silent-props.md
node scripts/audit-silent-props.mjs --verbose  # 额外打印逐项明细
```

已知局限：

1. **动态形态无法静态判定**：`props[name]`（变量下标）、`const p = props.x; p`、ref/代理间接读取等按 AST 只能保守判定；「整对象透传」单列（附录 C）。
2. **模板表达式与 setup 局部变量同名**：模板同时可访问 props 与 setup 绑定，同名遮蔽（极少）会把 prop 误判为已消费；Appx A 可按目录人工复核。
3. **内部 `.ts` 渲染辅助文件**的 `props.x` 不计入主组件消费证据（避免「内部子组件同名 prop」误判）；若主组件把整个 `props` 传给 helper，标 `整对象透传`。
4. **官方核对按目录名映射**：Vue 家族聚合目录（如 `Chat`）或内部子组件在官方没有同名文件时落到「官方无此 prop」，需人工确认（§8.3）。
5. **`TEMP-PENDING`/登记匹配是启发式**：只认「代码级点名」（反引号 / `props.x` / `:x=`）与组件 README/parity/源码注释的降级行；语义降级但文档没点名的项会落入 §3 真·静默（例如 SideNav 的 `selectedIcon` 就属这类：README 只写了「同名映射」，没写未实现）。
6. **人工核定（📌）**：Top 10 的「官方读取证据 / 影响 / 建议」由脚本按官方 AST 证据 + 人工核对生成；其余项给出模板建议，未逐条验证运行时行为。
