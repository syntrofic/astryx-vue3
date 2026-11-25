# 组件规格索引（Generated Specs Index）

> **本文件由 `scripts/extract-specs.mjs` 自动生成，勿手改。** 重新生成：`pnpm gen:specs`（或 `node scripts/extract-specs.mjs`）。
> 官方事实来源：`.reference/node_modules/@astryxdesign/core@0.7.17`；进度看板见 [04-component-parity-matrix.md](../04-component-parity-matrix.md)。

## 1. 总览

| 指标 | 数值 |
| --- | ---: |
| 公开组件名 | 174 |
| 源码目录 | 124 |
| 含公开导出的目录 | 103 |
| 仅内部/地基的目录 | 21 |
| 规格文件（`docs/specs/components/*.json`） | 174 |
| props 总数 | 1782 |
| examples 总数 | 68 |
| accessibility 条目合计 | 34 |
| 官方源码 LOC（.ts/.tsx，递归） | 329585 |

## 2. 按 Tier 分布

| Tier | 名称 | 目录数 | 公开名数 | props 数 | todo | wip | ported |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 地基（主题 / 令牌 / 工具 / composables） | 16 | 3 | 12 | 0 | 1 | 3 |
| 1 | 布局与文本 | 20 | 26 | 213 | 0 | 0 | 20 |
| 2 | 基础交互 | 29 | 31 | 260 | 0 | 0 | 29 |
| 3 | 表单 | 22 | 30 | 596 | 0 | 0 | 22 |
| 4 | 复杂容器 | 30 | 69 | 599 | 0 | 2 | 27 |
| 5 | 应用骨架与数据 | 7 | 15 | 102 | 0 | 0 | 5 |

## 3. 按 category 分布

| category | 公开名数 | props 数 |
| --- | ---: | ---: |
| Action | 19 | 179 |
| Chat | 14 | 98 |
| Container | 6 | 74 |
| Content | 18 | 189 |
| Feedback & Status | 7 | 46 |
| Form Controls | 30 | 671 |
| Layout | 15 | 134 |
| Navigation | 23 | 158 |
| Overlay | 20 | 130 |
| Table & List | 15 | 87 |
| Utility | 5 | 16 |
| （未标注） | 2 | 0 |

> 子组件 doc.mjs 常不带 `category`（官方按组标注）；其中 67 个已按同官方主组件文档继承，规格中标记 `categoryInherited: true`。

## 4. 缺失 `doc.mjs` 的组件

以下公开组件名在官方源码中**没有** `doc.mjs`，规格由目录/index.ts 兜底，props 抽为空，需人工补规格：

| 组件 | CLI 分组 | Tier | 源码目录 | 说明 |
| --- | --- | ---: | --- | --- |
| `HStack` | Layout | 1 | `src/HStack/` | 无 doc.mjs（源码目录 99 LOC，exports 2 个符号） |
| `VStack` | Layout | 1 | `src/VStack/` | 无 doc.mjs（源码目录 98 LOC，exports 2 个符号） |

### 公开组件目录的 doc.mjs 异常（缺失 / 不在实现目录）

| 目录 | Tier | 公开导出名 | 官方 LOC | 说明 |
| --- | ---: | --- | ---: | --- |
| `HStack` | 1 | `HStack` | 99 | 无 doc.mjs |
| `Heading` | 1 | `Heading` | 414 | doc.mjs 位于 `Text/`（实现目录无 doc） |
| `VStack` | 1 | `VStack` | 98 | 无 doc.mjs |

### 官方 doc.mjs 未列 props 的组件（需读源码补充）

官方 `doc.mjs` 存在但未提供 props 表（不是抽取失败），规格中 `props: []`；移植时需从 `.tsx` 类型补齐：

- `ButtonGroup`（`src/ButtonGroup/`，Tier 2）
- `ComplexSelector`（`src/ComplexSelector/`，Tier 3）
- `HoverCard`（`src/HoverCard/`，Tier 4）
- `Item`（`src/Item/`，Tier 2）
- `Link`（`src/Link/`，Tier 1）
- `MobileNav`（`src/MobileNav/`，Tier 5）
- `MultiSelector`（`src/MultiSelector/`，Tier 3）
- `Outline`（`src/Outline/`，Tier 4）
- `Popover`（`src/Popover/`，Tier 2）
- `Stack`（`src/Stack/`，Tier 1）
- `Stepper`（`src/Stepper/`，Tier 4）
- `Toolbar`（`src/Toolbar/`，Tier 1）
- `Tooltip`（`src/Tooltip/`，Tier 2）
- `TreeList`（`src/TreeList/`，Tier 4）

## 5. 内部 / 地基目录（无公开导出，随依赖组件移植）

| 目录 | Tier | 公开导出名 | 官方 LOC | 说明 |
| --- | ---: | --- | ---: | --- |
| `InteractiveRoleContext` | 0 | — | 71 | 地基模块（非组件目录）；无 doc.mjs |
| `SizeContext` | 0 | — | 72 | 地基模块（非组件目录）；无 doc.mjs |
| `animator` | 0 | — | 325 | 地基模块（非组件目录）；有 doc.mjs |
| `dragToSnapPoints` | 0 | — | 892 | 地基模块（非组件目录）；有 doc.mjs |
| `gestures` | 0 | — | 11802 | 地基模块（非组件目录）；有 doc.mjs |
| `hooks` | 0 | — | 19033 | 地基模块（非组件目录）；有 doc.mjs |
| `internal` | 0 | — | 773 | 地基模块（非组件目录）；无 doc.mjs |
| `keyboard` | 0 | — | 4240 | 地基模块（非组件目录）；无 doc.mjs |
| `motion` | 0 | — | 16874 | 地基模块（非组件目录）；无 doc.mjs |
| `palette` | 0 | — | 3373 | 地基模块（非组件目录）；无 doc.mjs |
| `privateAttributes` | 0 | — | 1601 | 地基模块（非组件目录）；无 doc.mjs |
| `reorderable` | 0 | — | 123 | 地基模块（非组件目录）；有 doc.mjs |
| `utils` | 0 | — | 15025 | 地基模块（非组件目录）；无 doc.mjs |
| `virtualization` | 0 | — | 1041 | 地基模块（非组件目录）；无 doc.mjs |
| `Indicator` | 2 | — | 1137 | 内部目录，被公开组件依赖；有 doc.mjs |
| `Layer` | 2 | — | 10041 | 内部目录，被公开组件依赖；有 doc.mjs |
| `Resizable` | 4 | — | 4654 | 内部目录，被公开组件依赖；有 doc.mjs |
| `SnapPaging` | 4 | — | 966 | 内部目录，被公开组件依赖；有 doc.mjs |
| `Swipe` | 4 | — | 2252 | 内部目录，被公开组件依赖；有 doc.mjs |
| `NavItem` | 5 | — | 158 | 内部目录，被公开组件依赖；无 doc.mjs |
| `NavMenu` | 5 | — | 567 | 内部目录，被公开组件依赖；有 doc.mjs |

## 6. needs-review / 数据异常

- `HStack`（`src/HStack/`）：needs-review：缺 doc.mjs（props/示例需从源码推断）
- `Heading`（`src/Heading/`）：doc.mjs 位于 Text/（官方分组；实现目录 Heading/）
- `VStack`（`src/VStack/`）：needs-review：缺 doc.mjs（props/示例需从源码推断）

## 7. 规格文件索引（按 Tier / 官方目录）

每个公开组件名一个 JSON，字段见 §8；路径相对本文件。

### Tier 0 — 地基（主题 / 令牌 / 工具 / composables）

- `i18n` `src/i18n/`：[InternationalizationProvider](components/InternationalizationProvider.json)（6 props）
- `theme` `src/theme/`：[MediaTheme](components/MediaTheme.json)（3 props）、[Theme](components/Theme.json)（3 props）

### Tier 1 — 布局与文本

- `AspectRatio` `src/AspectRatio/`：[AspectRatio](components/AspectRatio.json)（5 props）
- `Blockquote` `src/Blockquote/`：[Blockquote](components/Blockquote.json)（3 props）
- `Center` `src/Center/`：[Center](components/Center.json)（15 props）
- `Code` `src/Code/`：[Code](components/Code.json)（8 props）
- `CodeBlock` `src/CodeBlock/`：[CodeBlock](components/CodeBlock.json)（27 props）
- `Divider` `src/Divider/`：[Divider](components/Divider.json)（5 props）
- `Grid` `src/Grid/`：[Grid](components/Grid.json)（13 props）、[GridSpan](components/GridSpan.json)（7 props）
- `HStack` `src/HStack/`：[HStack](components/HStack.json)（0 props）
- `Heading` `src/Heading/`：[Heading](components/Heading.json)（19 props）
- `Kbd` `src/Kbd/`：[Kbd](components/Kbd.json)（5 props）
- `Layout` `src/Layout/`：[Layout](components/Layout.json)（11 props）、[LayoutContent](components/LayoutContent.json)（6 props）、[LayoutFooter](components/LayoutFooter.json)（7 props）、[LayoutHeader](components/LayoutHeader.json)（8 props）、[LayoutPanel](components/LayoutPanel.json)（9 props）
- `Link` `src/Link/`：[Link](components/Link.json)（0 props）、[LinkProvider](components/LinkProvider.json)（2 props）
- `OverflowList` `src/OverflowList/`：[OverflowList](components/OverflowList.json)（10 props）
- `ScrollableArea` `src/ScrollableArea/`：[ScrollableArea](components/ScrollableArea.json)（19 props）
- `Section` `src/Section/`：[Section](components/Section.json)（15 props）
- `Stack` `src/Stack/`：[Stack](components/Stack.json)（0 props）
- `Text` `src/Text/`：[Text](components/Text.json)（17 props）
- `Toolbar` `src/Toolbar/`：[Toolbar](components/Toolbar.json)（0 props）
- `VStack` `src/VStack/`：[VStack](components/VStack.json)（0 props）
- `VisuallyHidden` `src/VisuallyHidden/`：[VisuallyHidden](components/VisuallyHidden.json)（2 props）

### Tier 2 — 基础交互

- `Avatar` `src/Avatar/`：[Avatar](components/Avatar.json)（13 props）、[AvatarStatusDot](components/AvatarStatusDot.json)（3 props）
- `AvatarGroup` `src/AvatarGroup/`：[AvatarGroup](components/AvatarGroup.json)（6 props）、[AvatarGroupOverflow](components/AvatarGroupOverflow.json)（5 props）
- `Badge` `src/Badge/`：[Badge](components/Badge.json)（3 props）
- `Banner` `src/Banner/`：[Banner](components/Banner.json)（13 props）
- `Breadcrumbs` `src/Breadcrumbs/`：[BreadcrumbItem](components/BreadcrumbItem.json)（8 props）、[Breadcrumbs](components/Breadcrumbs.json)（5 props）
- `Button` `src/Button/`：[Button](components/Button.json)（24 props）
- `ButtonGroup` `src/ButtonGroup/`：[ButtonGroup](components/ButtonGroup.json)（0 props）
- `Card` `src/Card/`：[Card](components/Card.json)（8 props）
- `ClickableCard` `src/ClickableCard/`：[ClickableCard](components/ClickableCard.json)（13 props）
- `EmptyState` `src/EmptyState/`：[EmptyState](components/EmptyState.json)（7 props）
- `Icon` `src/Icon/`：[Icon](components/Icon.json)（9 props）
- `IconButton` `src/IconButton/`：[IconButton](components/IconButton.json)（20 props）
- `InfoTip` `src/InfoTip/`：[InfoTip](components/InfoTip.json)（4 props）
- `Item` `src/Item/`：[Item](components/Item.json)（0 props）
- `Overlay` `src/Overlay/`：[Overlay](components/Overlay.json)（11 props）
- `Popover` `src/Popover/`：[Popover](components/Popover.json)（0 props）
- `ProgressBar` `src/ProgressBar/`：[ProgressBar](components/ProgressBar.json)（11 props）
- `SelectableCard` `src/SelectableCard/`：[SelectableCard](components/SelectableCard.json)（12 props）
- `Skeleton` `src/Skeleton/`：[Skeleton](components/Skeleton.json)（4 props）
- `Spinner` `src/Spinner/`：[Spinner](components/Spinner.json)（5 props）
- `StatusDot` `src/StatusDot/`：[StatusDot](components/StatusDot.json)（6 props）
- `Thumbnail` `src/Thumbnail/`：[Thumbnail](components/Thumbnail.json)（12 props）
- `Timer` `src/Timer/`：[Timer](components/Timer.json)（9 props）
- `Timestamp` `src/Timestamp/`：[Timestamp](components/Timestamp.json)（12 props）
- `ToggleButton` `src/ToggleButton/`：[ToggleButton](components/ToggleButton.json)（15 props）、[ToggleButtonGroup](components/ToggleButtonGroup.json)（10 props）
- `Token` `src/Token/`：[Token](components/Token.json)（12 props）
- `Tooltip` `src/Tooltip/`：[Tooltip](components/Tooltip.json)（0 props）

### Tier 3 — 表单

- `CheckboxInput` `src/CheckboxInput/`：[CheckboxInput](components/CheckboxInput.json)（20 props）
- `CheckboxList` `src/CheckboxList/`：[CheckboxList](components/CheckboxList.json)（22 props）、[CheckboxListItem](components/CheckboxListItem.json)（10 props）
- `ComplexSelector` `src/ComplexSelector/`：[ComplexSelector](components/ComplexSelector.json)（0 props）
- `DateInput` `src/DateInput/`：[DateInput](components/DateInput.json)（35 props）
- `DateRangeInput` `src/DateRangeInput/`：[DateRangeInput](components/DateRangeInput.json)（29 props）
- `DateTimeInput` `src/DateTimeInput/`：[DateTimeInput](components/DateTimeInput.json)（35 props）
- `Field` `src/Field/`：[Field](components/Field.json)（20 props）、[FieldLabel](components/FieldLabel.json)（16 props）
- `FieldStatus` `src/FieldStatus/`：[FieldStatus](components/FieldStatus.json)（4 props）
- `FileInput` `src/FileInput/`：[FileInput](components/FileInput.json)（27 props）
- `FormLayout` `src/FormLayout/`：[FormLayout](components/FormLayout.json)（5 props）
- `InputGroup` `src/InputGroup/`：[InputGroup](components/InputGroup.json)（12 props）、[InputGroupText](components/InputGroupText.json)（5 props）
- `MultiSelector` `src/MultiSelector/`：[MultiSelector](components/MultiSelector.json)（0 props）
- `NumberInput` `src/NumberInput/`：[NumberInput](components/NumberInput.json)（42 props）
- `RadioList` `src/RadioList/`：[RadioList](components/RadioList.json)（22 props）、[RadioListItem](components/RadioListItem.json)（8 props）
- `SegmentedControl` `src/SegmentedControl/`：[SegmentedControl](components/SegmentedControl.json)（9 props）、[SegmentedControlItem](components/SegmentedControlItem.json)（5 props）
- `Selector` `src/Selector/`：[Selector](components/Selector.json)（42 props）、[SelectorOption](components/SelectorOption.json)（5 props）
- `Slider` `src/Slider/`：[Slider](components/Slider.json)（28 props）
- `Switch` `src/Switch/`：[Switch](components/Switch.json)（22 props）
- `TextArea` `src/TextArea/`：[TextArea](components/TextArea.json)（40 props）
- `TextInput` `src/TextInput/`：[TextInput](components/TextInput.json)（37 props）
- `TimeInput` `src/TimeInput/`：[TimeInput](components/TimeInput.json)（29 props）
- `Typeahead` `src/Typeahead/`：[BaseTypeahead](components/BaseTypeahead.json)（27 props）、[Typeahead](components/Typeahead.json)（35 props）、[TypeaheadItem](components/TypeaheadItem.json)（5 props）

### Tier 4 — 复杂容器

- `AlertDialog` `src/AlertDialog/`：[AlertDialog](components/AlertDialog.json)（11 props）
- `BottomSheet` `src/BottomSheet/`：[BottomSheet](components/BottomSheet.json)（11 props）、[BottomSheetSwitcher](components/BottomSheetSwitcher.json)（6 props）
- `Calendar` `src/Calendar/`：[Calendar](components/Calendar.json)（18 props）
- `Carousel` `src/Carousel/`：[Carousel](components/Carousel.json)（14 props）
- `Chat` `src/Chat/`：[ChatComposer](components/ChatComposer.json)（18 props）、[ChatComposerDrawer](components/ChatComposerDrawer.json)（7 props）、[ChatComposerInput](components/ChatComposerInput.json)（16 props）、[ChatDictationButton](components/ChatDictationButton.json)（5 props）、[ChatLayout](components/ChatLayout.json)（6 props）、[ChatLayoutScrollButton](components/ChatLayoutScrollButton.json)（3 props）、[ChatMessage](components/ChatMessage.json)（6 props）、[ChatMessageBubble](components/ChatMessageBubble.json)（6 props）、[ChatMessageList](components/ChatMessageList.json)（7 props）、[ChatMessageMetadata](components/ChatMessageMetadata.json)（3 props）、[ChatSendButton](components/ChatSendButton.json)（8 props）、[ChatSystemMessage](components/ChatSystemMessage.json)（4 props）、[ChatTokenizedText](components/ChatTokenizedText.json)（3 props）、[ChatToolCalls](components/ChatToolCalls.json)（6 props）
- `Citation` `src/Citation/`：[Citation](components/Citation.json)（3 props）
- `Collapsible` `src/Collapsible/`：[Collapsible](components/Collapsible.json)（14 props）、[CollapsibleGroup](components/CollapsibleGroup.json)（13 props）
- `CommandPalette` `src/CommandPalette/`：[CommandPalette](components/CommandPalette.json)（14 props）、[CommandPaletteEmpty](components/CommandPaletteEmpty.json)（1 props）、[CommandPaletteFooter](components/CommandPaletteFooter.json)（2 props）、[CommandPaletteGroup](components/CommandPaletteGroup.json)（3 props）、[CommandPaletteInput](components/CommandPaletteInput.json)（7 props）、[CommandPaletteItem](components/CommandPaletteItem.json)（7 props）、[CommandPaletteList](components/CommandPaletteList.json)（3 props）
- `ContextMenu` `src/ContextMenu/`：[ContextMenu](components/ContextMenu.json)（11 props）
- `Dialog` `src/Dialog/`：[Dialog](components/Dialog.json)（10 props）、[DialogHeader](components/DialogHeader.json)（7 props）
- `Drawer` `src/Drawer/`：[Drawer](components/Drawer.json)（10 props）、[DrawerHeader](components/DrawerHeader.json)（7 props）
- `DropdownMenu` `src/DropdownMenu/`：[DropdownMenu](components/DropdownMenu.json)（15 props）、[DropdownMenuCheckboxItem](components/DropdownMenuCheckboxItem.json)（9 props）、[DropdownMenuDivider](components/DropdownMenuDivider.json)（1 props）、[DropdownMenuGroup](components/DropdownMenuGroup.json)（6 props）、[DropdownMenuItem](components/DropdownMenuItem.json)（13 props）、[DropdownMenuRadioGroup](components/DropdownMenuRadioGroup.json)（6 props）、[DropdownMenuRadioItem](components/DropdownMenuRadioItem.json)（7 props）、[DropdownMenuSubMenu](components/DropdownMenuSubMenu.json)（16 props）
- `HoverCard` `src/HoverCard/`：[HoverCard](components/HoverCard.json)（0 props）
- `Lightbox` `src/Lightbox/`：[Lightbox](components/Lightbox.json)（9 props）
- `List` `src/List/`：[List](components/List.json)（11 props）、[ListItem](components/ListItem.json)（16 props）
- `Markdown` `src/Markdown/`：[Markdown](components/Markdown.json)（19 props）
- `MetadataList` `src/MetadataList/`：[MetadataList](components/MetadataList.json)（9 props）、[MetadataListItem](components/MetadataListItem.json)（8 props）
- `MoreMenu` `src/MoreMenu/`：[MoreMenu](components/MoreMenu.json)（12 props）
- `Outline` `src/Outline/`：[Outline](components/Outline.json)（0 props）
- `Pagination` `src/Pagination/`：[Pagination](components/Pagination.json)（20 props）
- `PowerSearch` `src/PowerSearch/`：[PowerSearch](components/PowerSearch.json)（31 props）
- `Stepper` `src/Stepper/`：[Step](components/Step.json)（10 props）、[Stepper](components/Stepper.json)（0 props）
- `TabList` `src/TabList/`：[Tab](components/Tab.json)（10 props）、[TabList](components/TabList.json)（10 props）、[TabMenu](components/TabMenu.json)（2 props）
- `Table` `src/Table/`：[Table](components/Table.json)（16 props）、[TableBody](components/TableBody.json)（2 props）、[TableCell](components/TableCell.json)（1 props）、[TableFooter](components/TableFooter.json)（2 props）、[TableHeader](components/TableHeader.json)（2 props）、[TableHeaderCell](components/TableHeaderCell.json)（1 props）、[TableRow](components/TableRow.json)（1 props）、[TableSelectionToolbar](components/TableSelectionToolbar.json)（8 props）
- `Toast` `src/Toast/`：[Toast](components/Toast.json)（11 props）
- `Tokenizer` `src/Tokenizer/`：[Tokenizer](components/Tokenizer.json)（45 props）
- `TreeList` `src/TreeList/`：[TreeList](components/TreeList.json)（0 props）

### Tier 5 — 应用骨架与数据

- `AppShell` `src/AppShell/`：[AppShell](components/AppShell.json)（9 props）
- `MobileNav` `src/MobileNav/`：[MobileNav](components/MobileNav.json)（0 props）
- `NavIcon` `src/NavIcon/`：[NavIcon](components/NavIcon.json)（1 props）
- `SideNav` `src/SideNav/`：[SideNav](components/SideNav.json)（9 props）、[SideNavCollapseButton](components/SideNavCollapseButton.json)（5 props）、[SideNavHeading](components/SideNavHeading.json)（9 props）、[SideNavItem](components/SideNavItem.json)（13 props）、[SideNavSection](components/SideNavSection.json)（6 props）
- `TopNav` `src/TopNav/`：[TopNav](components/TopNav.json)（7 props）、[TopNavHeading](components/TopNavHeading.json)（11 props）、[TopNavItem](components/TopNavItem.json)（8 props）、[TopNavMegaMenu](components/TopNavMegaMenu.json)（6 props）、[TopNavMegaMenuFeaturedCard](components/TopNavMegaMenuFeaturedCard.json)（7 props）、[TopNavMegaMenuItem](components/TopNavMegaMenuItem.json)（7 props）、[TopNavMenu](components/TopNavMenu.json)（4 props）

## 8. 规格文件字段

| 字段 | 说明 |
| --- | --- |
| `name` / `displayName` / `group` / `category` | 官方公开名、显示名、CLI 分组、分类 |
| `categoryInherited` | 仅当 doc.mjs 未标 category、按同组主文档继承时存在（`true`） |
| `tier` | 按脚本内 Tier 配置归属（0–5） |
| `keywords` / `description` | 官方关键词与一句话描述 |
| `usage` | 官方 usage（description/bestPractices/anatomy/accessibility） |
| `props[]` | `{name, type, required, default, description}`（官方 `slotElements`/`stability` 存在时保留） |
| `examples[]` | 官方示例（`{label, code}`，React 代码，Vue 版需改写） |
| `theming` | 官方主题面（targets / vars / derived / container / componentIcons） |
| `accessibilityCount` | `usage.accessibility` 条目数 |
| `source` | `{dir, docDir, files[], loc, exports[]}`：实现目录、doc 目录、文件清单、LOC、index.ts 导出符号 |
| `publicNames` | 同一官方源码目录导出的全部公开组件名 |
| `needsReview` | 仅异常时存在，列出需人工确认的问题 |
