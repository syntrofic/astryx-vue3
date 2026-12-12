# Selector / SelectorOption 一致性报告

**0.7.23 复核**　选择器和 MultiSelector 共享行高规则。无边框和组内触发器使用不受尺寸上限约束的行框，箭头尊重减少动效设置。45 项样式检查全部通过。

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Selector/`
  （`Selector.tsx` 2564 行、`SelectorOption.tsx` 233、`hooks.ts` 950、
  `useSelectorPresentation.ts` 437、`selectorPresentation.stylex.ts`、
  `SelectorBottomSheet.tsx` 59）+ `Selector.doc.mjs` / `SelectorOption.doc.mjs`
- Vue 实现：`packages/core/src/components/Selector/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（键盘与 aria 主体）**
- 覆盖：fixtures 42 条（Selector 35 + SelectorOption 7）
  - variant：input / secondary / ghost（3/3）；size：sm / md / lg（3/3）
  - status：warning / error / success × {无 message, attached, detached}；variant=secondary 默认 detached
  - disabled / readOnly / required / optional / labelHidden / description / width(number|string)
  - hasSearch（有值 / 无值）、isLoading、htmlName（可提交 / 禁用不提交）、
    isDefaultOpen（SSR 关闭）、data-testid、options 含 section/divider、对象选项、
    值不在选项内、禁用项选中
  - SelectorOption：label / description / layout(stacked|inline) / endContent / icon，
    行结构由 `Item` 提供（`astryx-item` + data-density/data-align + start/content/end 槽）
- 自动化结果：
  - `parity:dom -- Selector SelectorOption`：**fixtures ✅ 42 / ❌ 0 · 组件 2/2**
  - `parity:css -- Selector`：**keys 45 · ✅ 45 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/Selector`：**29/29 ✅**
- 键盘 / aria 对照结论（与官方逐条）：
  - trigger 键位：`ArrowUp/Down`（打开落点 / 启用项间移动，不循环、边界夹紧）、
    `Home/End/PageUp/PageDown`、`Enter/Space` 选中、`Escape` 关闭、
    `Tab` 关闭、`Delete/Backspace` 关闭态清除；`hasSearch` 时搜索框接管方向键。
  - typeahead（关闭态）：`foldForTypeahead`（NFD 去组合符 + 6 个带杠字母 + 土耳其
    ı/İ）、750ms buffer、同字母循环、单字符从当前项之后开始；匹配即提交并播报。
  - aria：trigger `role=combobox` + `aria-haspopup=listbox` + `aria-expanded` +
    `aria-controls=listboxId` + `aria-activedescendant`（仅无搜索且已挂载）；
    `hasSearch` 时 trigger 无 role，搜索框 `role=combobox` + `aria-autocomplete=list`；
    readOnly 去掉 popup 属性并加 `aria-readonly`；disabled 保留 `tabindex=0` +
    `aria-disabled`；`aria-required` 依 resolveSearchTriggerRequired 规则
    （搜索态的必填在名字/label marker 或隐藏描述里，不放在 trigger）。
  - `useSelectorIds` 依据每个实例的 Vue `useId()` 生成列表 ID。SSR 关闭态的 `aria-controls` 在列表挂载后指向该列表。比较器只为符合完整框架 ID 形态的未挂载目标分配编号，显式引用保留原文。
- 已登记偏差：
  1. **浮层与选中项覆盖**：默认无搜索时测量选中项、列表和锚点。定位前隐藏列表，重排和滚动后重新计算。负 block-start 边距受视口和软键盘约束，入场方向按完成定位的几何写入。显式 placement 或搜索保留标准间距。
  2. **呈现**：Popover、BottomSheet 与 adaptive 已接线。BottomSheet 管理焦点归还和退出期间的挂载。
  3. **状态与搜索**：状态按钮和禁用原因连接 Tooltip。搜索复用 PanelSearchInput，支持清除、IME 合成守卫、PageUp/PageDown、键盘访问清除按钮、关闭后重置和无结果播报。
  4. **受控值与加载**：保留 `changeAction` 的 pending 乐观值与加载态。键盘 Delete/Backspace 只在启用 `hasClear` 时清除值。
  5. **选中标记**：每行向主题的 check 指示器传递 checked/unchecked，允许主题为未选择项绘制标记。
  6. **菜单按压与溢出**：使用共享菜单 press 和实际溢出测量。键盘高亮才主动滚动，指针高亮保留当前位置。
  7. **i18n 已接线（2026-11-25，W10-A02）**：`Selector.vue` / `SelectorControl.vue` 用
   `useComponentTranslator` + `registerEnglishFallback(generated-english/Selector)`
   （placeholder / searchPlaceholder / empty / emptySearchResults / clearLabel /
   resultCount / readOnly / required / statusButton.*）；本地英文表删除，
   缺省文案改为 `undefined` + resolved computed。
  8. **PanelSearchInput**：搜索行完整复用共享 PanelSearchInput（放大镜 + 无边框 input +
     有值时的 InputClearButton），combobox 语义（role/aria-autocomplete/aria-expanded/
     aria-controls/aria-activedescendant/aria-required）按官方 comboboxes-4 全部落在
     `<input>` 上；`astryx-selector-search` 稳定类与 `astryx-selector__search-row`
     （官方 `styles.searchRowInput` 的 padding-inline）落在外层行——与官方一致，
     **输入框本身没有组件私有类**（官方 className 只到 outer row）。
     输入事件经 `onValueChange` 同步过滤并播报结果数。

## 2026-11-26 运行时测试修复（w15-selector-runtime）

背景：并行施工期间 `Selector.test.ts` 7 例失败（搜索渲染/过滤、disabled/read-only
不开、focus/open/close expose、分组、空态、changeAction）。逐条对照上游
`Selector.tsx`/`PanelSearchInput.tsx` 后定性：

- **唯一真实缺陷在测试选择器**：`input.astryx-selector__search-input` 匹配的是
  早期「手写搜索行」实现的私有类；实现升级为共享 PanelSearchInput（与官方一致）后，
  输入框只带 `astryx-field-panel-search__input`，稳定类 `astryx-selector-search` 在
  外层行。已改为 `.astryx-selector-search input[role="combobox"]`（同 MultiSelector
  测试口径），实现行为（渲染 + 子串过滤）本身与官方一致，未改动。
- **其余 6 例全是级联污染**：hasSearch 用例在 `wrapper.unmount()` 之前断言失败，
  仍挂载的打开面板经 Layer Teleport 留在 body，后续用例的 `listbox()`/`options()`
  查到的是上一个用例的陈旧列表（3 个选项的 DOM 证据）。已给 `mountSelector` 加
  跟踪 + `afterEach` 统一卸载清场（`wrapper.unmount()` 幂等，显式卸载不受影响），
  单例失败不再级联。disabled/read-only 不开、expose、分组、空态、changeAction
  的实现行为逐条对照上游**本就正确**（隔离运行全过）。
- **`normalizedOf` 键形对齐上游**：由 value 字符串键改为「调用方给定的原始选项」
  （字符串或对象同一性）键（上游 `Map(entry.source → entry.item)`），分区内字符串/
  对象与重复 value 边缘场景与官方逐条一致；fallback 改用共享 `normalizeOption`，
  匹配断言改用共享 `optionMatchesQuery`。
- **parity-css.config.json 删除**：`dropdownHidden`（overlay 测量）与 `heading`
  （BottomSheet 标题）两条 n/a 登记已随对应子系统落地而失效（工具判定两 key
  均可渲染且 ✅）；失效登记会触发审计脚本崩溃路径，按工具建议移除登记。

修复后验收（本轮重跑）：

- `vitest run packages/core/src/components/Selector`：**29/29 ✅**（含 afterEach
  级联防护的自验证）
- `parity:css -- Selector`：keys 46 · ✅ 46 · ⚠️ 0 · ❌ 0
- `parity:dom -- Selector SelectorOption`：fixtures ✅ 42 / ❌ 0 · 组件 2/2
  （`is-loading` 曾一度 ❌，根因是 Spinner 自身根元素 `<div>`/`<span>` 偏差——
  属 Spinner 范围，由并行代理修复后回归 ✅）
- `vue-tsc -p packages/core`：Selector 范围内 0 错误（唯一报错在
  CommandPalette.vue 的 TS2589，属该组件并行代理的在途泛型改造）
## Item 复用（技术债清理：SelectorOption 不再内联行布局）

官方 `SelectorOption = <Item startContent={icon} label description layout endContent
xstyle={[embeddedStyles.root, xstyle]} />`。Vue 版原先在 `SelectorOption.vue` 内联复刻
Item 的行结构（自建 `__start` / `__content` / `__label` / `__end` 与行样式，文件内
已注明代码复用债（G15））。Item 落地后已改为**直接组合 `../Item`**：

- 删除：内联的行布局声明（display/flex/gap/字体/行高/颜色/size 宽度、stacked 与
  inline 的 label/description 截断规则）与手写 `data-density="balanced"` /
  `data-align="center"`；这些现在由 Item 的 `themeProps('item')` 默认值与行样式提供。
- 保留（官方 SelectorOption 自有）：`embeddedStyles.root` 的 4 条声明
  （padding-block / padding-inline / border-radius / min-width）仍写在 SFC 的
  `.astryx-selector-option` 上（对应 L3 spec `root` key）；`themeProps('selector-option')`
  稳定类与 `layout`（RowLayout context 强制 inline）语义不变。
- 槽映射：`icon` → Item `startContent`、默认插槽 → `label`、`description` /
  `end-content` 同名映射；`xstyle` 透传给 Item（内联合并，ADR-5）。
- parity:dom `SelectorOption` 7 fixtures 与官方逐节点一致（含 inline/stacked、
  icon、endContent、description 的 id 连线）。

`useCombobox` 支持官方字段模式的 `getFieldProps`、`getListboxProps` 和
`getOptionProps`，由调用方布局和播报。方向键循环跳过禁用项，空结果下保持
原生字段焦点，Escape 先关闭结果。列表绑定含 Vue 模板 ref，键盘高亮在
列表所在文档滚动，悬停高亮不会触发滚动。Vue 返回原生事件绑定名，
`highlightedIndex` 保持响应式 ref，getter 形式的既有调用可以继续使用。

## 打开高亮跟随同步显示（theme census 对齐）

官方 `useSelectorPresentation.show()` 返回 popover 是否**在这次调用里**显示
（`onShow` 置 `didShowPopoverRef`）：光关闭层在按压释放处理期间（`isReleaseInFlight()`）
被要求显示时，`useLayer.openNow` 把显示推迟到 `afterRelease`，`show()` 返回 `false`，
`useCombobox` 的 `onOpen() !== false` 检查随之跳过打开高亮；已打开时也返回 `false`；
底部抽屉立即显示返回 `true`。Vue `SelectorControl.showSurface()` 按同一语义返回
`usesSheet || !isReleaseInFlight()`（打开态返回 `false`），层本身仍由 `useLayer` 的
释放期推迟显示。回归：`Selector.test.ts`「the opening highlight follows a synchronous show」
（普通点击高亮首项；释放期内页面派发的 click（detail 0）打开后无高亮）。

theme census 的 openLayers 遍历同时按固定版事件模型执行（linkedom 无捕获阶段：
捕获监听器按冒泡顺序最后触发；一次按压的事件之间不跑宏任务），oracle 中
selector-option-row / multi-selector-option 的「无打开高亮」记录因此一致，
原 census-environment 白名单条目已删除。

## 未覆盖 / 后续
- `renderValue` 在 InputGroup 内的 clamp / RowLayout `inline` 强制（context 已提供，
  fixtures 未覆盖 InputGroup 组合，InputGroup 由并行代理移植）；
- `action` 选项的开发期告警（官方 devWarn）；
- `SelectorOption` 的 `xstyle` 走 Item 内联样式合并（ADR-5），xstyle 不可 JSON
  序列化故不进 L2 fixtures，行为由 Item 单测覆盖。


## 历史 L5 交互态修复记录（w13-motion-d，2026-11-25）

`node scripts/parity/parity-visual-states.mjs Selector`：**11 ❌ → 0 ❌**
（35 fixtures × 5 状态，hover/focus-visible/active 全 ✅；记录 105 ✅ / 0 ❌ / 36 ➖）。

### 1) variant-secondary / variant-secondary-sm / variant-ghost：focus-visible（3 条）

- **根因**：官方 `focusWithinOwner` 的环用 `outline-offset: var(--focus-outline-offset)`
  （正值，环画在控件盒**外侧**）；Vue 写成了 `calc(-1 * var(--focus-outline-width))`
  （内缩环），像素上整圈 2px 环错位 → 10–11% 差异。
- **修法**：`SelectorControl.vue` 的 ghost/secondary `:focus-within` 环改用
  `outline-offset: var(--focus-outline-offset)`。

### 2) 同一批 fixture：active（3 条，48–58%）

- **根因**：官方 `interactionOverlayStyles.backgroundImage` 的 `:active` 臂画
  `--color-overlay-pressed`（鼠标按住），Vue 只有 hover 臂与 `[data-astryx-press='on']`
  触摸臂；鼠标按住时显示的是 hover 底色 → 整块背景色差。官方 hover 臂还包在
  `@media (hover: hover)` 里、pressed 顺序在 hover 之后。
- **修法**：按官方的顺序/介质补齐「hover（`@media (hover: hover)`）< `:active` pressed <
  `[data-astryx-press]`」三条规则，粗指针下 `:active` 的 background-image 设 `none`
  （与官方 `@media (pointer: coarse)` 一致）。

### 3) status-secondary-detached-default（focus-visible + active，2 条）

- 与 1)/2) 同一组 variant=secondary 规则（该 fixture 只是带 detached status），随修法转绿。

### 4) is-default-open（hover + focus-visible + active，3 条，最大 50.68%）

打开态的三层叠加缺陷（此前首帧 L5 不覆盖打开态，故未暴露）：

- **选中项覆盖 trigger 未实现**：官方把浮层上移，使选中项中心对准 trigger 中心
  （macOS 风格）。Vue 浮层固定在 trigger 下方 → 打开态截到的是「trigger 正常态」。
  修法见已登记偏差 #1。
- **浮层表面缺失**：官方 `usePopover` 的 surface（`--color-background-popover` /
  `--radius-container` / `--shadow-low`）自动套在浮层上；Vue 复用裸 `Layer`，列表行
  背景透明 → trigger 文字透出（双影）。修法：`Selector.popoverStyles.ts` 运行时注入
  surface（不在 SFC `<style>` 里，避免 parity:css 记多余属性）。
- **Teleport 后尺寸类失效**：选项行尺寸原写成祖先限定
  `.astryx-selector[data-size='md'] .astryx-selector__option`，但浮层经 Layer
  **Teleport 到层宿主**，不在 `.astryx-selector` 子树内 → 规则永不命中，行高落到
  36px（官方 32px），选中项中心测量随之偏 2px。修法：改为官方同形的行内尺寸类
  `.astryx-selector__option--size-{sm,md,lg}`。

### 验收

```bash
node scripts/parity/parity-visual-states.mjs Selector   # ✅ 105 / ❌ 0 / ➖ 36 · 组件 1/1
```

（本轮修复均在 `components/Selector/` 内：`SelectorControl.vue` 的 CSS/测量接线 +
新增 `Selector.popoverStyles.ts`；未改共享文件、未放宽截图阈值。）

## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**SelectorOption（7/7 → 全部「尺寸不符」800×20 vs 800×36，padding-block 0 vs 8px）**

- **根因**：官方 `embeddedStyles.root` 通过 Item 的 `xstyle` 最后应用（padding-block/inline 归零、
  border-radius 0、min-width 0）；Vue 侧 `.astryx-selector-option`(0,1,0) 被 Item 的
  `.astryx-item[data-density='balanced']`(0,2,0) 反压。
- **修法**：`SelectorOption.vue` 选择器提为 `.astryx-item.astryx-selector-option[data-density]`(0,3,0)。
- **修复后**：7/7 ✅、最大差异率 0.000%。

## P4 接线（2026-11-25，w14-wiring）

- 删除 `Selector.i18n.ts`；Selector 家族 29 例（含 MultiSelector 20 例）通过。
- `MultiSelector` 目录内的内联 `t` 文案对象不在本批 .i18n.ts shim 范围内（未改）。

## 浮层双层结构迁移（2026 浮层所有权对齐，oracle 0b48882）

官方 `usePopover` 的渲染结构是「外层定位 Layer（`layer.render` 创建，拥有定位几何
与 render 级 xstyle/style）+ 内层 `astryx-popover` 表面（usePopover 无条件创建，
拥有稳定契约类、表面视觉、role/aria、hook 级 xstyle）」。本次迁移把 Vue 版从
「Layer 根节点身兼两职」迁回官方双层结构：

- 新增 `Popover/PopoverSurfaceBox.vue` 共享内层表面原语（`astryx-popover` +
  `astryx-<surfaceTarget>` 稳定类、position:relative、背景/圆角/shadow-low、
  可选 padding、role/aria-modal/aria-label/tabIndex 按 role 配置、隐藏兜底关闭按钮）。
- 外层 Layer 不再携带 `astryx-popover`/`astryx-<target>` 类，新增
  `hasEntranceAnimation`（默认 true 不影响 Tooltip/HoverCard 等范围外消费方）；
  迁移消费方传 false 后由 `astryx-layer__no-entrance` 抑制内置入场动画——官方
  useLayer 从不给层容器加动画（`layerAnimations` 注释：anchored layer 自身动画
  在 Chromium 每帧重排）。
- 打开态 DOM 回归测试：`Popover/popoverSurfaceOwnership.test.ts` 断言稳定类/
  内容/role/动画/min-width 的所有权落点（SSR 关闭态只剩哨兵，覆盖不到打开态）。

Selector 迁移要点：
- 内层表面 `surfaceTarget: 'selector-popup'`、`role: 'none'`、无关闭按钮；
  入场动画（官方 hook xstyle `layerAnimations[placement ?? 'below']`）以内联
  样式落在内层表面——不再由外层 Layer 播放。
- 外层 Layer 保留 render 级所有权：`astryx-selector__popup` 的
  min-width anchor-size(width) clamp 级联 + `popoverOffsetStyle` 覆盖 margin。
- 删除 `Selector.popoverStyles.ts` 运行时注入（背景/圆角/shadow-low 补偿）——
  表面视觉现由共享 `.astryx-popover` 规则绘制（Popover spec 的 contentWrapper/
  surface key，parity:css 46/46 ✅、多余属性 0）。
