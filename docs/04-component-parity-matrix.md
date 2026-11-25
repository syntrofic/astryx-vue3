# 组件一致性矩阵（Component Parity Matrix）

> **本文件由 `scripts/extract-specs.mjs` 自动生成，勿手改。** 重新生成：`pnpm gen:specs`（或 `node scripts/extract-specs.mjs`）。
>
> 官方事实来源：`.reference/node_modules/@astryxdesign/core@0.7.17`（174 个公开组件名 / 124 个源码目录）。
> 单组件规格见 [`docs/specs/INDEX.md`](specs/INDEX.md)（每个公开组件名一个 JSON）、验收标准 [`docs/06-verification.md`](06-verification.md)、施工契约 [`docs/02-porting-conventions.md`](02-porting-conventions.md)。

## 状态说明

状态由文件系统推导（`packages/core/src/components/<目录>/`）：

| 状态 | 判定条件 |
| --- | --- |
| `todo` | 目录不存在，未开始 |
| `wip` | 目录已建，但尚未同时具备 `.vue` + `*.test.ts` + `*.fixtures.ts` |
| `ported` | 已具备 `.vue` + `*.test.ts` + `*.fixtures.ts`（自测完成） |

> `verified` / `deviation` / `blocked` / `n/a` 见 [`docs/06-verification.md`](06-verification.md)，由 Lead 在人工核验后登记（本表只做文件系统级推导）。
> Tier 0 为地基模块（主题/令牌/工具/composables），其实现根为 `packages/core/src/<目录>/`，不是 `components/` 下的组件目录，故备注标注「非组件目录」。

## 总览

- 公开组件名：**174**（全部映射到 **103** 个源码目录；其余 **21** 个目录为内部/地基模块，无公开导出）。
- 源码目录：**124**；官方源码 LOC 合计：**329585**（`.ts`/`.tsx` 换行数，递归，不含 `doc.mjs`）。
- 当前状态：`todo` **0** · `wip` **3** · `ported` **106**。

### 各 Tier 进度

| Tier | 名称 | 目录数 | 公开名数 | 官方 LOC | todo | wip | ported |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 地基（主题 / 令牌 / 工具 / composables） | 16 | 3 | 105947 | 0 | 1 | 3 |
| 1 | 布局与文本 | 20 | 26 | 14387 | 0 | 0 | 20 |
| 2 | 基础交互 | 29 | 31 | 33836 | 0 | 0 | 29 |
| 3 | 表单 | 22 | 30 | 50989 | 0 | 0 | 22 |
| 4 | 复杂容器 | 30 | 69 | 112992 | 0 | 2 | 27 |
| 5 | 应用骨架与数据 | 7 | 15 | 11434 | 0 | 0 | 5 |
| — | **合计** | **124** | **174** | **329585** | **0** | **3** | **106** |

## 矩阵

排序：Tier 升序 → 官方目录名字典序；「公开导出名」为该目录在官方 CLI 清单中的公开组件名。

### Tier 0 — 地基（主题 / 令牌 / 工具 / composables）（16 目录 / 3 公开名 / todo 0·wip 1·ported 3）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| InteractiveRoleContext | `src/InteractiveRoleContext/` | — | 0 | 71 | n/a | 非组件目录（地基模块） |
| SizeContext | `src/SizeContext/` | — | 0 | 72 | n/a | 非组件目录（地基模块） |
| animator | `src/animator/` | — | 0 | 325 | n/a | 非组件目录（地基模块） |
| dragToSnapPoints | `src/dragToSnapPoints/` | — | 0 | 892 | n/a | 非组件目录（地基模块） |
| gestures | `src/gestures/` | — | 0 | 11802 | n/a | 非组件目录（地基模块） |
| hooks | `src/hooks/` | — | 0 | 19033 | n/a | 非组件目录（地基模块） |
| i18n | `src/i18n/` | `InternationalizationProvider` | 0 | 17133 | ported | 非组件目录（地基模块） |
| internal | `src/internal/` | — | 0 | 773 | n/a | 非组件目录（地基模块） |
| keyboard | `src/keyboard/` | — | 0 | 4240 | n/a | 非组件目录（地基模块） |
| motion | `src/motion/` | — | 0 | 16874 | ported | 非组件目录（地基模块） |
| palette | `src/palette/` | — | 0 | 3373 | n/a | 非组件目录（地基模块） |
| privateAttributes | `src/privateAttributes/` | — | 0 | 1601 | n/a | 非组件目录（地基模块） |
| reorderable | `src/reorderable/` | — | 0 | 123 | n/a | 非组件目录（地基模块） |
| theme | `src/theme/` | `MediaTheme`、`Theme` | 0 | 13569 | ported | 非组件目录（地基模块） |
| utils | `src/utils/` | — | 0 | 15025 | wip | 非组件目录（地基模块） |
| virtualization | `src/virtualization/` | — | 0 | 1041 | n/a | 非组件目录（地基模块） |

### Tier 1 — 布局与文本（20 目录 / 26 公开名 / todo 0·wip 0·ported 20）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| AspectRatio | `src/AspectRatio/` | `AspectRatio` | 1 | 288 | ported |  |
| Blockquote | `src/Blockquote/` | `Blockquote` | 1 | 110 | ported |  |
| Center | `src/Center/` | `Center` | 1 | 251 | ported |  |
| Code | `src/Code/` | `Code` | 1 | 145 | ported |  |
| CodeBlock | `src/CodeBlock/` | `CodeBlock` | 1 | 3439 | ported |  |
| Divider | `src/Divider/` | `Divider` | 1 | 248 | ported |  |
| Grid | `src/Grid/` | `Grid`、`GridSpan` | 1 | 610 | ported |  |
| HStack | `src/HStack/` | `HStack` | 1 | 99 | ported | needs-review：公开名缺 doc.mjs（HStack） |
| Heading | `src/Heading/` | `Heading` | 1 | 414 | ported | doc.mjs 位于 Text/（官方分组） |
| Kbd | `src/Kbd/` | `Kbd` | 1 | 270 | ported |  |
| Layout | `src/Layout/` | `Layout`、`LayoutContent`、`LayoutFooter`、`LayoutHeader`、`LayoutPanel` | 1 | 3303 | ported |  |
| Link | `src/Link/` | `Link`、`LinkProvider` | 1 | 1016 | ported |  |
| OverflowList | `src/OverflowList/` | `OverflowList` | 1 | 472 | ported |  |
| ScrollableArea | `src/ScrollableArea/` | `ScrollableArea` | 1 | 289 | ported |  |
| Section | `src/Section/` | `Section` | 1 | 397 | ported |  |
| Stack | `src/Stack/` | `Stack` | 1 | 853 | ported |  |
| Text | `src/Text/` | `Text` | 1 | 1383 | ported |  |
| Toolbar | `src/Toolbar/` | `Toolbar` | 1 | 547 | ported |  |
| VStack | `src/VStack/` | `VStack` | 1 | 98 | ported | needs-review：公开名缺 doc.mjs（VStack） |
| VisuallyHidden | `src/VisuallyHidden/` | `VisuallyHidden` | 1 | 155 | ported |  |

### Tier 2 — 基础交互（29 目录 / 31 公开名 / todo 0·wip 0·ported 29）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| Avatar | `src/Avatar/` | `Avatar`、`AvatarStatusDot` | 2 | 1470 | ported |  |
| AvatarGroup | `src/AvatarGroup/` | `AvatarGroup`、`AvatarGroupOverflow` | 2 | 495 | ported |  |
| Badge | `src/Badge/` | `Badge` | 2 | 396 | ported |  |
| Banner | `src/Banner/` | `Banner` | 2 | 895 | ported |  |
| Breadcrumbs | `src/Breadcrumbs/` | `BreadcrumbItem`、`Breadcrumbs` | 2 | 1009 | ported |  |
| Button | `src/Button/` | `Button` | 2 | 1309 | ported |  |
| ButtonGroup | `src/ButtonGroup/` | `ButtonGroup` | 2 | 318 | ported |  |
| Card | `src/Card/` | `Card` | 2 | 414 | ported |  |
| ClickableCard | `src/ClickableCard/` | `ClickableCard` | 2 | 516 | ported |  |
| EmptyState | `src/EmptyState/` | `EmptyState` | 2 | 222 | ported |  |
| Icon | `src/Icon/` | `Icon` | 2 | 1793 | ported |  |
| IconButton | `src/IconButton/` | `IconButton` | 2 | 68 | ported |  |
| Indicator | `src/Indicator/` | — | 2 | 1137 | ported | 内部目录（无公开导出） |
| InfoTip | `src/InfoTip/` | `InfoTip` | 2 | 236 | ported |  |
| Item | `src/Item/` | `Item` | 2 | 1325 | ported |  |
| Layer | `src/Layer/` | — | 2 | 10041 | ported | 内部目录（无公开导出） |
| Overlay | `src/Overlay/` | `Overlay` | 2 | 734 | ported |  |
| Popover | `src/Popover/` | `Popover` | 2 | 2908 | ported |  |
| ProgressBar | `src/ProgressBar/` | `ProgressBar` | 2 | 989 | ported |  |
| SelectableCard | `src/SelectableCard/` | `SelectableCard` | 2 | 653 | ported |  |
| Skeleton | `src/Skeleton/` | `Skeleton` | 2 | 265 | ported |  |
| Spinner | `src/Spinner/` | `Spinner` | 2 | 766 | ported |  |
| StatusDot | `src/StatusDot/` | `StatusDot` | 2 | 289 | ported |  |
| Thumbnail | `src/Thumbnail/` | `Thumbnail` | 2 | 579 | ported |  |
| Timer | `src/Timer/` | `Timer` | 2 | 285 | ported |  |
| Timestamp | `src/Timestamp/` | `Timestamp` | 2 | 1576 | ported |  |
| ToggleButton | `src/ToggleButton/` | `ToggleButton`、`ToggleButtonGroup` | 2 | 756 | ported |  |
| Token | `src/Token/` | `Token` | 2 | 857 | ported |  |
| Tooltip | `src/Tooltip/` | `Tooltip` | 2 | 1535 | ported |  |

### Tier 3 — 表单（22 目录 / 30 公开名 / todo 0·wip 0·ported 22）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| CheckboxInput | `src/CheckboxInput/` | `CheckboxInput` | 3 | 761 | ported |  |
| CheckboxList | `src/CheckboxList/` | `CheckboxList`、`CheckboxListItem` | 3 | 942 | ported |  |
| ComplexSelector | `src/ComplexSelector/` | `ComplexSelector` | 3 | 1110 | ported |  |
| DateInput | `src/DateInput/` | `DateInput` | 3 | 9795 | ported |  |
| DateRangeInput | `src/DateRangeInput/` | `DateRangeInput` | 3 | 1010 | ported |  |
| DateTimeInput | `src/DateTimeInput/` | `DateTimeInput` | 3 | 4671 | ported |  |
| Field | `src/Field/` | `Field`、`FieldLabel` | 3 | 2547 | ported |  |
| FieldStatus | `src/FieldStatus/` | `FieldStatus` | 3 | 345 | ported |  |
| FileInput | `src/FileInput/` | `FileInput` | 3 | 1063 | ported |  |
| FormLayout | `src/FormLayout/` | `FormLayout` | 3 | 291 | ported |  |
| InputGroup | `src/InputGroup/` | `InputGroup`、`InputGroupText` | 3 | 535 | ported |  |
| MultiSelector | `src/MultiSelector/` | `MultiSelector` | 3 | 3347 | ported |  |
| NumberInput | `src/NumberInput/` | `NumberInput` | 3 | 2160 | ported |  |
| RadioList | `src/RadioList/` | `RadioList`、`RadioListItem` | 3 | 1003 | ported |  |
| SegmentedControl | `src/SegmentedControl/` | `SegmentedControl`、`SegmentedControlItem` | 3 | 3031 | ported |  |
| Selector | `src/Selector/` | `Selector`、`SelectorOption` | 3 | 4228 | ported |  |
| Slider | `src/Slider/` | `Slider` | 3 | 3312 | ported |  |
| Switch | `src/Switch/` | `Switch` | 3 | 2657 | ported |  |
| TextArea | `src/TextArea/` | `TextArea` | 3 | 794 | ported |  |
| TextInput | `src/TextInput/` | `TextInput` | 3 | 660 | ported |  |
| TimeInput | `src/TimeInput/` | `TimeInput` | 3 | 2600 | ported |  |
| Typeahead | `src/Typeahead/` | `BaseTypeahead`、`Typeahead`、`TypeaheadItem` | 3 | 4127 | ported |  |

### Tier 4 — 复杂容器（30 目录 / 69 公开名 / todo 0·wip 2·ported 27）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| AlertDialog | `src/AlertDialog/` | `AlertDialog` | 4 | 770 | ported |  |
| BottomSheet | `src/BottomSheet/` | `BottomSheet`、`BottomSheetSwitcher` | 4 | 8553 | ported |  |
| Calendar | `src/Calendar/` | `Calendar` | 4 | 3131 | ported |  |
| Carousel | `src/Carousel/` | `Carousel` | 4 | 907 | ported |  |
| Chat | `src/Chat/` | `ChatComposer`、`ChatComposerDrawer`、`ChatComposerInput`、`ChatDictationButton`、`ChatLayout`、`ChatLayoutScrollButton`、`ChatMessage`、`ChatMessageBubble`、`ChatMessageList`、`ChatMessageMetadata`、`ChatSendButton`、`ChatSystemMessage`、`ChatTokenizedText`、`ChatToolCalls` | 4 | 9706 | ported |  |
| Citation | `src/Citation/` | `Citation` | 4 | 316 | ported |  |
| Collapsible | `src/Collapsible/` | `Collapsible`、`CollapsibleGroup` | 4 | 1160 | ported |  |
| CommandPalette | `src/CommandPalette/` | `CommandPalette`、`CommandPaletteEmpty`、`CommandPaletteFooter`、`CommandPaletteGroup`、`CommandPaletteInput`、`CommandPaletteItem`、`CommandPaletteList` | 4 | 1944 | ported |  |
| ContextMenu | `src/ContextMenu/` | `ContextMenu` | 4 | 1049 | ported |  |
| Dialog | `src/Dialog/` | `Dialog`、`DialogHeader` | 4 | 1591 | ported |  |
| Drawer | `src/Drawer/` | `Drawer`、`DrawerHeader` | 4 | 1273 | ported |  |
| DropdownMenu | `src/DropdownMenu/` | `DropdownMenu`、`DropdownMenuCheckboxItem`、`DropdownMenuDivider`、`DropdownMenuGroup`、`DropdownMenuItem`、`DropdownMenuRadioGroup`、`DropdownMenuRadioItem`、`DropdownMenuSubMenu` | 4 | 6109 | ported |  |
| HoverCard | `src/HoverCard/` | `HoverCard` | 4 | 1428 | ported |  |
| Lightbox | `src/Lightbox/` | `Lightbox` | 4 | 4586 | ported |  |
| List | `src/List/` | `List`、`ListItem` | 4 | 5726 | ported |  |
| Markdown | `src/Markdown/` | `Markdown` | 4 | 15073 | ported |  |
| MetadataList | `src/MetadataList/` | `MetadataList`、`MetadataListItem` | 4 | 614 | ported |  |
| MoreMenu | `src/MoreMenu/` | `MoreMenu` | 4 | 204 | ported |  |
| Outline | `src/Outline/` | `Outline` | 4 | 1166 | ported |  |
| Pagination | `src/Pagination/` | `Pagination` | 4 | 1079 | ported |  |
| PowerSearch | `src/PowerSearch/` | `PowerSearch` | 4 | 9207 | ported |  |
| Resizable | `src/Resizable/` | — | 4 | 4654 | wip | 内部目录（无公开导出） |
| SnapPaging | `src/SnapPaging/` | — | 4 | 966 | n/a | 内部目录（无公开导出） |
| Stepper | `src/Stepper/` | `Step`、`Stepper` | 4 | 2704 | ported |  |
| Swipe | `src/Swipe/` | — | 4 | 2252 | wip | 内部目录（无公开导出） |
| TabList | `src/TabList/` | `Tab`、`TabList`、`TabMenu` | 4 | 1861 | ported |  |
| Table | `src/Table/` | `Table`、`TableBody`、`TableCell`、`TableFooter`、`TableHeader`、`TableHeaderCell`、`TableRow`、`TableSelectionToolbar` | 4 | 16761 | ported |  |
| Toast | `src/Toast/` | `Toast` | 4 | 2438 | ported |  |
| Tokenizer | `src/Tokenizer/` | `Tokenizer` | 4 | 3916 | ported |  |
| TreeList | `src/TreeList/` | `TreeList` | 4 | 1848 | ported |  |

### Tier 5 — 应用骨架与数据（7 目录 / 15 公开名 / todo 0·wip 0·ported 5）

| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |
| --- | --- | --- | ---: | ---: | --- | --- |
| AppShell | `src/AppShell/` | `AppShell` | 5 | 2030 | ported |  |
| MobileNav | `src/MobileNav/` | `MobileNav` | 5 | 953 | ported |  |
| NavIcon | `src/NavIcon/` | `NavIcon` | 5 | 106 | ported |  |
| NavItem | `src/NavItem/` | — | 5 | 158 | n/a | 内部目录（无公开导出） |
| NavMenu | `src/NavMenu/` | — | 5 | 567 | n/a | 内部目录（无公开导出） |
| SideNav | `src/SideNav/` | `SideNav`、`SideNavCollapseButton`、`SideNavHeading`、`SideNavItem`、`SideNavSection` | 5 | 3969 | ported |  |
| TopNav | `src/TopNav/` | `TopNav`、`TopNavHeading`、`TopNavItem`、`TopNavMegaMenu`、`TopNavMegaMenuFeaturedCard`、`TopNavMegaMenuItem`、`TopNavMenu` | 5 | 3651 | ported |  |

## 备注汇总（needs-review）

- `HStack`：needs-review：公开名缺 doc.mjs（HStack）
- `VStack`：needs-review：公开名缺 doc.mjs（VStack）
