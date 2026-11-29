# DropdownMenu 一致性报告

## 当前源码

- 根菜单和子菜单复用共享列表导航。方向键、Home、End、PageUp、PageDown 和前缀查找可到达禁用行，实际激活仍受禁用保护。键盘打开优先聚焦启用行，指针打开保留菜单自身或已经高亮的行。
- 行 hover 和关闭归还使用打开者所属文档的输入模态。没有额外区域时，Tab 会先回到触发器，再由浏览器继续。Layer 关闭后保留挂载，后代菜单随根打开状态收起。
- 数据项、区域和行尾内容支持 Vue VNode。BottomSheet 中的子菜单标题以触发项标签命名。省略 `presentation` 时使用上游默认触摸按压，显式 `popover` 使用长按。
- 上述改动仅按发布版源码核对。原生关闭、框架外部焦点和真实指针时序仍待浏览器对照。

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/`：
  `DropdownMenu.tsx`（1978 行）、`DropdownMenuItem.tsx`（335）、`DropdownMenuGroup.tsx`（126）、
  `DropdownMenuDivider.tsx`（85）、`DropdownMenuCheckboxItem.tsx`（256）、
  `DropdownMenuRadioGroup.tsx`（124）、`DropdownMenuRadioItem.tsx`（242）、
  `DropdownMenuSubMenu.tsx`（1480）、`DropdownMenuContext.tsx`（178）、`renderDropdownItems.tsx`（130）、
  `menuItemRoles.ts`（99）、`menuItemHover.ts`（56）、`menuWidth.ts`（30）、
  `MenuBottomSheet*.tsx`（未移植，见偏差）
- Vue 实现：`packages/core/src/components/DropdownMenu/`
- 结论：DOM ✅（parity:dom 47 fixtures 全绿，含 7 个子组件单元）/ 样式 ✅（keys 72 · ✅ 54 · ⚠️ 18 · ❌ 0；
  ⚠️ = 14 处声明面占位（bottom-sheet/drill-in 等未移植子系统）+ 4 处动态值）/ 行为 ✅（41 用例，见 `*.test.ts`）
- 指示器：已接入 `components/Indicator`（官方 `useIndicator('checkbox'|'radio')`），
  `MenuIndicator.vue` 只做 menu 侧适配（marker 位置 + `dropdown-menu-radio` 主题目标）
- 覆盖：fixtures 47 条（`DropdownMenu` 14 + 子组件 33）；variants：button variant/size/isIconOnly/
  isDisabled/hasChevron/placement/alignment/menuWidth/menuMaxHeight/header-footer（单测）/
  controlled-open/className；数据模式的 divider/section/子菜单/链接行/描述/图标/行尾内容。

## 键盘 / ARIA 对照（官方逐步核对）

| 行为 | 官方 | Vue 版 | 状态 |
| --- | --- | --- | --- |
| 行布局 | 四个菜单组件都直接组合 `<Item role="menuitem*">`（结构/密度/对齐/截断/按压由 Item 提供） | 同：`MenuRow.vue` 组合 `../Item`，行根 + marker/startContent/label/description/endContent 由 Item 渲染（不再内联复刻） | ✅ |
| trigger ARIA | `aria-haspopup`（有 header/footer 时 `dialog`）、`aria-expanded`、`aria-controls` | 同 | ✅ |
| 打开键 | Enter / Space / ArrowDown / ArrowUp（ArrowUp 打开时高亮最后一行） | 同（`handleTriggerKeyDown`） | ✅ |
| 指针打开落点 | 聚焦菜单容器本身，不预选行 | 同（`focusAfterOpen`） | ✅ |
| 键盘打开落点 | 第一行（ArrowUp：最后一行） | 同 | ✅ |
| 方向键 | ArrowDown/ArrowUp，wrap（末行→首行） | 同 | ✅ |
| Home / End | 首/末行（不 wrap） | 同 | ✅ |
| typeahead | 前缀匹配（折叠大小写/音标/斜线字母/土耳其 ı）、750ms 缓冲、同字母循环 | 同（`useMenuKeyboard` + `nextTypeaheadBuffer`） | ✅ |
| Enter / Space | 合成 click（携带修饰键，detail=0）激活聚焦行；auto-repeat 不激活 | 同（`activateMenuItem`） | ✅ |
| Escape | 关闭菜单（关闭栈，一次一层） | 同（Layer 关闭栈；菜单键盘路径也调用 closeMenu） | ✅ |
| Tab | 无 header/footer：关闭菜单，焦点回 trigger 后浏览器继续；有 header/footer：header→菜单→footer 循环 | 同（`moveDialogTab`） | ✅ |
| 子菜单 | ArrowRight/Enter/Space 打开并聚焦第一行；ArrowLeft/Escape 只收拢本层；hover 延迟开合 | 同（`DropdownMenuSubMenu.vue`） | ✅（flyout 宿主见偏差） |
| 行 role | `menuitem` / `menuitemcheckbox` / `menuitemradio`；行 `tabindex=-1`；禁用行 `aria-disabled` 且仍可被方向键/typeahead 到达 | 同（role/aria-checked/tabindex 透传给 Item，`aria-disabled` 由 Item 依 `isDisabled` 输出） | ✅ |
| 行内 Enter/Space | 合成 click（经菜单容器） | 同 | ✅ |
| 按下反馈 | `usePressFeedback` → `data-astryx-pressable` / `data-astryx-press="on|fading"`；行按下绘制 `--_menu-row-active-paint` | 同（Item 在交互行上展开共享 `pressableProps`；行本身不再重复安装控制器） | ✅ |
| 链接行 | 修饰键/中键点击交给浏览器（新标签页），菜单仍关闭；`target="_blank"` 自动补 `noopener noreferrer`；`draggable=false`；禁用行保留 `role`/`tabindex` 但无 `href` | 同（`MenuRow` 以 `as` = Link 组件 + `href` 让 Item 走 linkRoot，`computeTargetAndRel` 由 Item 执行） | ✅ |
| hover 高亮 | 鼠标移动把焦点移到行上（单一焦点高亮，不另画 `:hover`） | 同（`MenuRow` pointermove） | ✅ |
| 菜单命名 | `aria-label`（Button label）/ 自定义 trigger 用 `aria-labelledby=triggerId` | 同 | ✅ |

## Layer 复用方式

- 菜单表面用 `<Layer mode="context" :anchor="triggerEl" ...>`：定位（CSS anchor）、
  共享关闭栈（Escape/outside press 一次只关栈顶）、Teleport 到最近安全宿主、
  inset 变量、入场动画落点全部复用 `components/Layer`，没有二次实现。
- `light-dismiss` / `dismiss-on-escape` / `dismiss-on-outside-press` 直接映射官方
  `popover="auto"` + 关闭栈语义；`menuMaxHeight` / `menuWidth` 转成 Layer `xstyle`
  与菜单元素的 CSS 变量（官方 popoverViewport / popoverCustomWidth 形态）。
- 子菜单 flyout 同样是独立 `<Layer>`（`placement="end"`），层内重新 `provide`
  菜单上下文，使叶子行的关闭沿栈逐层传播到根（官方 nestedMenuContext 同义）。
- SSR：关闭态 Layer 只输出惰性 `<template>`，与官方完全一致（parity:dom 均比较到）。

## 交互态 L5 修复记录（w12-bugfix，2026-11-25）

| # | 现象（L5 交互态） | 根因 | 修法 |
| --- | --- | --- | --- |
| G28 | `open` 全量失败：Vue 侧浮层 1262×1174（视口默认位置），官方 113×155 | `<Button :ref="setTriggerEl">` 给到的是组件实例；`instanceof HTMLElement` 把实例丢掉 → `triggerEl=null` → Layer 无 anchor、trigger 无 `anchor-name` | 新增 `Layer/resolveAnchor`（`$el` / `defineExpose({el})` / 元素），默认 Button、`renderTrigger`、`#trigger` 作用域插槽三条路径全部解析；Layer 对 `anchor` prop 再做一层防御；Popover/Tooltip 同类点一并修 |
| G27 | `open/pointer` 16 条：菜单「闪一下就没了」 | 按下即打开后，同一交互的 click 是 invoker/light-dismiss 的关闭手势 | 打开期间 trigger 写 `popovertarget`（invoker 上的 click 不算 light dismiss）+ pressed-open 的 click `preventDefault()` 取消 invoker toggle；受控模式 `setOpen` 只上报不本地翻转（官方 `isControlled ? controlledIsOpen : internalIsOpen`） |
| — | `open/keyboard` 强差异 470px：首行缺焦点环 | 官方四个菜单行组件把 `focusOutlineStyles.focusVisible` 放进 Item xstyle；Vue 只有 `:focus` 叠层、缺 `:focus-visible` 描边 | `DropdownMenuItem.vue` 补 `.astryx-item.astryx-dropdown-menu-item:focus-visible`（四类行共用该内部类） |
| — | `open` header/footer 3 个 fixtures 软差异（max 5.9%，footer 底部无表面/阴影） | ① Vue 无条件渲染空 header/footer 区域（官方 `isRenderable` 才渲染）→ 多出 8px 内边距；② 区域框模式表面（背景/圆角/阴影）仍画在菜单元素上，footer 区域落在表面外 | ① `hasHeaderRegion`/`hasFooterRegion` 按官方 `isRenderable`（null/boolean/空串不算，slot 存在即渲染）；② `.astryx-dropdown-menu__regions-frame` 绘制 popover 表面，`__in-frame` 菜单透明 |
| — | trigger 打开态底色偏亮（软差异 maxΔ≈12） | `.astryx-dropdown-menu__trigger-open`(0,1,0) 被 Button 的 `.astryx-button:hover`(0,2,0) 反压 → 缺 pressed 叠层 | 复合选择器 `.astryx-button.astryx-dropdown-menu__trigger-open[data-variant]`(0,3,0) 显式表达官方「triggerOpen 后应用」的顺序（docs/02 §15） |

- 验证：`node scripts/parity/parity-visual-states.mjs DropdownMenu` → **0 ❌**（默认矩阵 86 条：
  83 ✅ / 0 ❌ / 3 ➖；单独运行 43 条同样 0 ❌）。收口前为 ❌ 47（hover 1 / active 15 / open 31）。
- 新增回归用例：`DropdownMenu.test.ts`「resolves the Button trigger ref to its DOM element and
  invoker-guards the opening click」（断言 exposed triggerEl 是 DOM 元素、打开后 invoker 属性存在、
  pressed-open click 被 `preventDefault` 且菜单保持打开）。

## 样式契约

- 根稳定类：菜单 `astryx-dropdown-menu` + `data-presentation="popover"`；行
  `astryx-item astryx-dropdown-menu-item` + `data-size` / `data-density` / `data-align`
  （destructive：`data-variant`；禁用：`data-disabled`）；分组标题
  `astryx-dropdown-menu-section-heading`；分隔线 `astryx-divider astryx-dropdown-menu-divider`；
  子菜单图标 `astryx-dropdown-menu-indicator-icon`；radio 指示器
  `astryx-radio-indicator astryx-dropdown-menu-radio`；checkbox 指示器
  `astryx-checkbox-indicator`（三者由 `components/Indicator` 的默认 visual 渲染，
  菜单只声明行内位置 `astryx-dropdown-menu-item__marker` 与 radio 的菜单主题目标）。
- 内部元素一律 `astryx-dropdown-menu__<part>` / `astryx-dropdown-menu-item__<part>`
  （BEM 内部类，不参与 parity）。
- 菜单表面背景/圆角/阴影：官方由 Popover 的 surface 层绘制，Vue 版没有独立
  popover 表面，改为在 `.astryx-dropdown-menu` 上绘制同一组声明（视觉等价，见偏差）。

## Item 复用（技术债清理：行布局不再内联复刻）

官方 `DropdownMenuItem` / `DropdownMenuCheckboxItem` / `DropdownMenuRadioItem` /
`DropdownMenuSubMenu` 四个组件都直接组合 `Item`。Vue 版原先用一个内部
`MenuRow.vue` 复刻 Item 的「父级 role」分支 DOM；Item 落地后已改为**直接组合
`../Item`**（`MenuRow.vue` 保留为菜单族适配层），DOM 由 Item 渲染：

- 删除：MenuRow 自建的行结构（start/content/label/description/end 的手拼 span）、
  手写 `data-density="balanced"` / `data-align="center"`、自建 `usePressFeedback`
  调用、自写的 `target/_blank → noopener` 拼接与禁用链接处理。
- 保留（菜单独有的部分）：`astryx-dropdown-menu-item` 主题类 + `data-size` /
  `data-variant`（对应官方 `themeProps('dropdown-menu-item', {size, variant})`）、
  修饰键/中键点击的浏览器导航判定、hover 聚焦（`focusMenuItemOnHover`）、
  禁用行 `mousedown` 不夺焦点；`xstyle` 现在透传给 Item（官方同样的组合点）。
- 链接行根元素：`as` = `Link` 的 `SafeLink` + `href`（官方 `isLinkRoot`），
  因此 `_blank` 的 `rel` 由 Item 的 `computeTargetAndRel` 同时补
  `noopener` + `noreferrer`；禁用链接行保留 `role` / `tabindex=-1` 但无 `href`。
  新增 fixtures `link-row-blank-no-rel` / `link-row-disabled` 锁定这两条官方行为。
- 收益：`ContextMenu` 经 `renderContextItems.ts` → `DropdownMenuItem` 自动获得
  同一行语义；Checkbox/Radio 的 `aria-checked`、marker 裸子元素顺序与官方逐字符一致
  （parity:dom 子组件 fixtures 全绿）。

## 已登记偏差

| # | 项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | **菜单呈现** | 数据模式定位层或自适应 BottomSheet，共用打开状态。复合根按官方使用 popover。 | 手机紧凑粗指针走 action sheet，数据子菜单在同一 sheet 中钻入。 |
| 2 | 触摸和指针按压 | 根触发器和菜单行共同使用 `useMenuPress`，支持开菜单后拖动高亮、松手激活及开菜单按压的 click 去重 | 按压窗口使用共享计数。显式 popover 用长按等待，其他弹出呈现用固定栏/滚动容器等待。 |
| 3 | 关闭后保留菜单挂载 | 根层使用 `keepsMountAfterShow` | 重开时保留行状态，后代菜单仍随根关闭 |
| 4 | **header/footer 的 `aria-controls` 为悬空 layer id**：官方指向 popover id（React `_R_0H2_`，含 tree hash），L2 的 id 归一化只处理「文档中存在的 id」，无法对齐 | 框架生成 id 的产物（`useLayerId` 只能对齐 `_R_N_` 形态） | SSR 关闭态该引用悬空（官方同样悬空）；打开后引用真实层 id。**该分支不进 parity fixtures**（行为由单测覆盖），本报告登记 |
| 5 | **区域型子菜单宿主** | 根菜单提供独立 surface host。带 header/footer 的子菜单渲染到宿主并标记 menu press owner，祖先收起会关闭后代。 | 钻入时根菜单及根区域让位。普通子菜单仍由 Layer 做宿主修正。 |
| 6 | **复合子菜单钻入** | 菜单打开时采样紧凑粗指针策略，并由根菜单维护视图栈。 | Back、Escape 与横向关闭键返回上一级并恢复焦点。 |
| 7 | 行 hover 与触发器焦点归还 | 复用 `focusForLastInput`、`useFocusReturnVisibility` 和 Layer 的自定义焦点归还 | 指针返回抑制焦点环，键盘返回恢复原样 |
| 8 | **i18n**：已接线。`registerEnglishFallback(DropdownMenu.generated)` + `useComponentTranslator()`；trigger 缺省 label = `t('@astryx.dropdownMenu.label')` = `Menu`（`MoreMenu` 传 `t('@astryx.moreMenu.label')` = `More options`） | 已替换内联英文 | 有 Provider 时本地化；无 Provider 时英文回退（DOM 不变） |
| 9 | **`Indicator` 已接入**：`MenuIndicator.vue` 改为组合 `components/Indicator`（官方 `useIndicator('checkbox'|'radio')`），不再复刻默认 DOM | 已落地（默认 visual 与 `data-*` 归 Indicator 目录） | 指示器 DOM 与官方逐字符一致（子组件 fixtures 全绿）；`defineTheme({indicators})` 的替换能力随注册表接线（主题引擎补齐后生效）。菜单行**不**打 `indicatorScope`（官方同款：行 hover 不染指示器） |
| 10 | **动态值走 CSS 变量**（`menuMaxHeight`、`menuWidth`、`popoverCustomWidth/IntrinsicWidth`） | ADR-4 已批准模式 | parity:css 中 7 个 ⚠️ 均为此类 |
| 11 | 菜单表面背景/阴影由菜单元素自身绘制（官方由 Popover surface 层绘制） | Vue 版无独立 popover 表面 | 视觉等价 |
| 12 | **菜单溢出** | 使用共享 ResizeObserver 和 MutationObserver 维护 overflow，并监听资源加载及视口变化。 | 菜单根据测量结果切换 tabindex 与 touch-action。 |

底部菜单按需加载，在水合后预载数据菜单的操作行。操作行尚未就绪时，键盘打开会继续等待，再由表面所属窗口调度首次聚焦。ContextMenu 的自定义内容走独立加载入口。菜单关闭后，底部表面保留到原生 dialog 退场结束。分包、首次打开和焦点顺序仍待运行时验收。

## 未覆盖 / 后续

- 区域子菜单的 Tab 循环、焦点停留与嵌套关闭已接入，交互尚待统一核验。
- 子菜单 nesting > 2 层的 hover 竞态（官方 #6893 修复）未单测；
- parity:dom 未覆盖打开态（Layer SSR 不渲染内容，与官方一致，属工具限制）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu   # 8 files / 41 tests
node scripts/parity/parity-css.mjs DropdownMenu   # keys 72 · ✅ 54 · ⚠️ 18 · ❌ 0 · 占位 14
# 7 个组件单元（含行组件）：fixtures ✅ 47 / ❌ 0
node scripts/parity/parity-dom.mjs DropdownMenu DropdownMenuCheckboxItem \
  DropdownMenuDivider DropdownMenuGroup DropdownMenuItem DropdownMenuRadioGroup DropdownMenuSubMenu
```

---

## RTL（Wave 9）

- 子菜单触发行 caret 对齐官方 `rtlStyles.mirror`
  （`.astryx-dropdown-menu-indicator-icon:is([dir='rtl'] *) { transform: scaleX(-1) }`；
  行圆角的 RTL 物理角落映射原本已对齐）。
- 未移植：bottom-sheet 返回按钮 / `MenuBottomSheetActionList` 的 mirror 点位
  （adaptive/bottom-sheet 呈现未移植），已在 `i18n/rtlWiring.test.ts` allowlist 登记。

## L5 行高口径修复（w11-final，2026-11-25）

菜单族 4 类行在官方源码里的组合并不相同，L5 据此抓到一处「共享主题类作用域越界」：

| 行组件 | 官方 `xstyle` 里的行样式 | 官方 md 行高（label 单行） |
| --- | --- | --- |
| `DropdownMenuItem` | `menuItemStyles.root` + `itemSizeStyles[menuSize]` | 32px（20 + 6×2） |
| `DropdownMenuSubMenu` trigger | `triggerStyles.root` + `triggerSizeStyles[menuSize]` | 32px |
| `DropdownMenuCheckboxItem` | 仅有自身 `styles.root`，**无 size 样式** → Item density=balanced | **40px**（指示器 24 + 8×2） |
| `DropdownMenuRadioItem` | 同 CheckboxItem（无 size 样式） | **40px** |

Vue 侧原先把 `itemSizeStyles` 翻译成挂在四类行共享主题类 `.astryx-dropdown-menu-item`
上的 `.astryx-item.astryx-dropdown-menu-item[data-size='…']` 规则 → Checkbox/Radio 行
被错误压到 padding-block 6px（36px 高）。修法：新增内部修饰类
`astryx-dropdown-menu-item--sized` 只标在官方真正组合 size 样式的两类行上
（`DropdownMenuItem` / `DropdownMenuSubMenu` trigger），size padding 规则要求该修饰类，
保持复合选择器表达覆盖方向（docs/02 §15）；Checkbox/Radio 行回到「Item density 8px +
指示器高度」，视觉与官方一致。

验证：`DropdownMenu` 17/17、`DropdownMenuItem` 12/12、`DropdownMenuSubMenu` 7/7、
`DropdownMenuRadioGroup` 3/3、`DropdownMenuCheckboxItem` 6/6 全部 ✅ 0.000%；
`parity:dom` 42/42 ✅、`parity:css` 0 ❌、`vitest` 40/40 ✅。
（`docs/parity/DropdownMenuItem.md` 的 L5 历史记录写的是旧选择器，选择器已在本次细化，
该文件不在本次写入范围，由 Lead 后续同步。）

## L5 报告口径：n/a 组件改判为 ➖ 跳过（w11-final，2026-11-25）

`Chat` / `Indicator` / `Layer` 没有可比较的官方 React 组件导出（`Layer` 只有 hook+provider、
`Indicator` 是 Vue 侧统一入口、`Chat` 是目录级命名空间），此前 L5 报告把它们显示成
`fixtures: undefined / ❌ 未通过`。现 harness 已把它们记为组件级 `status: 'na'`：
报告判定为 `➖ 跳过（n/a）`、摘要单列 skipped 名单、`report.json` 的
`summary.components.skipped` 与 `.failed` 分开；不影响退出码与阈值。

## props API 差异（审计残留说明）

- **联合分支**：官方 `DropdownMenuProps` 为判别联合
  `{items; menuContent?: undefined} | {items?: undefined; menuContent}`。本地
  `DropdownMenu.types.ts` 已对齐为同形联合（`DropdownMenuProps`），运行时宽化别名
  删除，`DropdownMenu.vue` 直接声明联合类型。
- **`button.ref` 透传（2026-11-26 补齐）**：官方在两条呈现路径都把调用方
  `button.ref` 合入 trigger ref——bottom-sheet 路径
  `useMergedRefs(buttonRef, modality.ref, button.ref)`（官方 DropdownMenu.tsx
  L605–613），popover 路径 `buttonTriggerRef` 转发函数/对象两种形式（L1746–1764）。
  Vue 版原先完全未接线（类型与运行时都缺）。现已补齐：
  `DropdownMenuButtonProps` 增加 `ref?: VueRef<HTMLButtonElement>`
  （接受 Vue `Ref` / 回调 ref / React 风格 `{current}`），`DropdownMenu.vue` 用
  `useElementRef(() => triggerEl.value, () => button.value?.ref)` 把渲染出的
  `<button>` 元素写入调用方 ref，卸载时清空；`buttonProps` 计算属性把 `ref` 键从
  `v-bind` 对象中摘出（否则 Vue 把它当模板 ref 覆盖 `:ref="setTriggerEl"`，
  内部 trigger 解析失效）。运行时等价官方：单模板 trigger 同时服务两种呈现，
  无需分路径合并。回归用例：「forwards a consumer button.ref to the rendered
  trigger element and clears it on unmount」「strips the consumer ref key from
  the props forwarded to Button」。
- **Checkbox/Radio 行的 `label` / `description` / `endContent` 宽化**
  （2026-11-26）：官方三者均为 `ReactNode`（DropdownMenuCheckboxItem.tsx L102/106/141、
  DropdownMenuRadioItem.tsx L103/107/125）。Vue 版原先窄化为 `string`，与官方
  及本仓库 `DropdownMenuItem`（`VNodeChild`）都不一致；运行时 MenuRow 本来就按
  `VNodeChild` 渲染，typeahead 走 DOM `textContent` 不依赖 prop 类型，故纯类型修正：
  三个字段宽化为 `VNodeChild`。审计 componentPropTypes 差异从每项 4 处降到 1 处
  （仅剩 `icon` 的渲染器适配）。
- **`DropdownMenuRadioGroup.children` 修正**（2026-11-26）：官方
  `children: ReactNode`（必填）。Vue 版原先 `children?: unknown` 且 SFC 不渲染
  该 prop。已改为 `children?: VNodeChild`（Vue 习惯默认插槽优先，prop 为插槽回退，
  与 `DropdownMenuGroup` 同款模式），SFC 增加 `<slot><GroupChildren /></slot>` 回退渲染。
- **其余审计差异均为渲染器适配（不可消除，登记）**：
  `onClick`/`renderTrigger` 事件参数为原生 DOM `MouseEvent`/`FocusEvent`/`KeyboardEvent`
  （官方为 React 合成事件泛型）；`label`/`children`/`content`/`menuContent` 为
  `VNodeChild`（官方 `ReactNode`）；`icon` 为 Vue `Component`（官方
  `ComponentType<SVGProps> | ReactNode`）；`anchorRef` 为含
  `ComponentPublicInstance` 的 `VueRef` 联合（官方 `RefObject<HTMLElement>`）；
  `triggerXstyle`/`xstyle` 为精确 `XStyle`（官方 .d.ts 为 `any`——比官方更严格，有意保留）；
  `className`/`data-testid`/`xstyle` 为已登记迁移别名。
- **`onClickCapture` 绑定形式**（2026-11-26）：trigger 的捕获阶段 click 处理器用
  显式 `:onClickCapture` prop 绑定而非 `@click.capture` 修饰符。两者客户端编译产物
  逐字节相同（`onClickCapture` 键），但 Vue 的 SSR 编译会把 `.capture` 修饰符与
  普通 `@click` 归并进同一个 `onClick` 数组（capture 在 SSR 无意义），在 SSR dev
  环境触发 Button 的 prop 校验噪音（每 fixture 一条）。改绑定形式后 SSR/客户端
  键名一致，`parity:dom` 17/17 ✅ 且 0 条 prop 警告。
- **菜单根 class 去重**（2026-11-26）：`themeProps('dropdown-menu')` 已输出稳定契约类
  `astryx-dropdown-menu`，删除手拼的重复类名（契约 §坑2：不得重复拼接主题类）。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 菜单行在 Item 的 `:has(... :focus-visible)` 条件下覆盖回菜单行焦点值（outline 宽/样式归零、offset `calc(-1 * var(--focus-outline-width))`）：官方行 xstyle 的 focusVisible / outlineOffset 在 StyleX 合并中整条替换 Item 的 focusWithin。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。

## drill-in 结构移植与所有权折中（2026-11-28 最终批次）

**动态尺寸机制**：custom/intrinsic width、max-height（root menu / submenu flyout / drill view）全部按上游动态 StyleX 形式——条件类 + 内联 CSS 变量（`--astryx-dropdown-menu-menu-max-height` 等），消费规则无 fallback。drill-view 动态上限消费规则使用复合选择器 `.drill-view.view-max-height`，不依赖跨 SFC 级联顺序。

**drill-in 结构**：plain drill-in 把 `role="menu"` 列表直接 portal 进 drill host（无 frame 包装，`drillInStyles.list`：flex column / 0.5 gap / 无 outline / 无 touch callout / 禁选）；regioned drill-in portal `role="dialog"` frame（flex 布局、radius、300px/viewport 上限、动态 cap），内部 menu 承载 `regionStyles.menu`（flex 增长收缩、`min-block-size:0`、padding、overflow/touch-action/键盘焦点环状态组合）。非顶层视图 `hidden`+`inert`，hidden 类强制 `display:none`（UA 规则会输给 author flex）。plain drill-in 不做独立 overflow 测量（随 root menu 滚动）。drill-in 无滑动动画——上游为即时 hidden/inert 视图切换。Back 行 chevron 改用 submenu 作用域类 + RTL 镜像。

**所有权折中（已裁决，有意保留）**：上游源码结构中 dropdown 菜单表面 bg/shadow 声明所有权在 source 层面存在歧义（menu 层 vs surface 层），但 oracle census（上游真实渲染的字节级行为证据）将其归因到 menu 层。裁决：**以 oracle census 为验收事实**，现状保留在 menu 表面层声明。视觉输出两种形式等价，census oracle parity gate 2/2 通过。
