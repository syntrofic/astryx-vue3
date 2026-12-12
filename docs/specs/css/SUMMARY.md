# CSS 声明规格抽取 — SUMMARY

> 由 `scripts/extract-css-specs.mjs` 自动生成，请勿手改。
> 事实来源：`.reference/node_modules/@astryxdesign/core/src/**`（官方 0.7.17）。
> 生成命令：`node scripts/extract-css-specs.mjs`（本机建议用 `.tools/node/bin/node` 的 PATH）。

## 1. 总量

| 指标 | 数值 |
| --- | ---: |
| 官方源码目录（生成 JSON 数） | 127 |
| `stylex.create` 作用域（scope） | 547 |
| 样式键 style key | 3350（其中动态样式函数 112） |
| 声明总数 declarations | 12160 |
| ├ 静态声明 | 12005 |
| ├ 动态声明（参数占位 `{{expr}}`） | 147 |
| └ 运行时表达式声明（三元/typeof，已保留但需人工翻译） | 8 |
| 解析失败条目 unparsed（不含运行时表达式） | 0 |
| 运行时表达式登记（同时计入 declarations） | 8 |
| 声明级解析覆盖率 | **100%** |
| 样式键解析覆盖率 | 100% |
| keyframes 动画 | 32 |
| 引用到的 CSS 变量（含私有 `--_*`） | 538 |
| 主题令牌定义（tokens.json definitions） | 272 |

覆盖率定义：`declarations / (declarations + unparsed)`。
动态样式的参数占位、`stylex.firstThatWorks` 回退值、令牌 `var(--token)`、
跨模块 `defineConsts` 内联、`stylex.when.*` 选择器均视为已解析；
三元/`typeof` 等只能在运行时求值的表达式同时产出声明与 unparsed 登记（原因 `dynamic-runtime-expression`），
便于人工翻译时定位。

## 2. unparsed 模式统计

| 原因 | 数量 | 示例（file / styleKey / prop） |
| --- | ---: | --- |
| `dynamic-runtime-expression` | 8 | CodeBlock/CodeBlock.tsx#width/min-width |

完整清单（每条含 file / styleKey / prop / path / expr）：

| 组件 | reason | file | styleKey | prop | path | expr |
| --- | --- | --- | --- | --- | --- | --- |
| CodeBlock | `dynamic-runtime-expression` | CodeBlock/CodeBlock.tsx | width | min-width |  | value === 'fit-content' ? 'min(100%, 400px)' : null |
| CodeBlock | `dynamic-runtime-expression` | CodeBlock/CodeBlock.tsx | width | max-width |  | value === 'fit-content' ? '100%' : null |
| ContextMenu | `dynamic-runtime-expression` | ContextMenu/ContextMenu.tsx | popoverCustomWidth | min-width |  | typeof width === 'number' ? `${width}px` : width |
| Layout | `dynamic-runtime-expression` | Layout/Layout.tsx | contentWidthVar | --layout-content-width |  | typeof width === 'number' ? `${width}px` : width |
| Layout | `dynamic-runtime-expression` | Layout/Layout.tsx | contentAlignmentWidthVar | --layout-alignment-width |  | typeof width === 'number' ? `${width}px` : width |
| Layout | `dynamic-runtime-expression` | Layout/Layout.tsx | contentWidth | max-width |  | typeof width === 'number' ? `${width}px` : width |
| Skeleton | `dynamic-runtime-expression` | Skeleton/Skeleton.tsx | dimensions | width |  | typeof width === 'number' ? `${width}px` : width |
| Skeleton | `dynamic-runtime-expression` | Skeleton/Skeleton.tsx | dimensions | height |  | typeof height === 'number' ? `${height}px` : height |

## 3. 方法学与文件选择

输入：`.reference/node_modules/@astryxdesign/core/src/<Name>/` 下递归的 `*.ts` / `*.tsx`。
**排除**非产品源码，避免把测试/故事/文档里的样式当成产品契约：

- 文件名：`*.test.ts(x)`、`*.spec.ts(x)`、`*.stories.tsx`、`*.doc.ts(x)`；
- 违规样例等带后缀的测试文件：`*.test-*.tsx`（如 `Badge.test-violations.tsx`，官方故意写死
  `padding:16px`/`color:#FF0000` 用于 lint 规则测试，绝不能进 spec）；
- 目录：`__tests__/`、`__mocks__/`、`__snapshots__/`、`test(s)/`、`stories/`；
- 类型声明：`*.d.ts`。

解析：TypeScript AST（根 `node_modules/typescript`，createRequire 解析，无运行时依赖）；
跨模块常量/令牌/纯函数/`defineConsts` 做部分求值（与 StyleX babel-plugin 的编译期常量折叠对齐）；
无法静态求值的记入 `unparsed`（本次为 0 条硬失败）。

## 4. 每组件明细

| 组件 | scopes | style keys | declarations | unparsed | 覆盖率 | keyframes | tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AlertDialog | 1 | 4 | 6 | 0 | 100% | 0 | 1 |
| animator | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| AppShell | 4 | 44 | 111 | 0 | 100% | 0 | 13 |
| AspectRatio | 2 | 8 | 19 | 0 | 100% | 0 | 0 |
| Avatar | 7 | 25 | 85 | 0 | 100% | 0 | 15 |
| AvatarGroup | 4 | 8 | 30 | 0 | 100% | 0 | 10 |
| Badge | 2 | 17 | 65 | 0 | 100% | 0 | 37 |
| Banner | 4 | 30 | 105 | 0 | 100% | 0 | 30 |
| Blockquote | 1 | 2 | 15 | 0 | 100% | 0 | 7 |
| BottomSheet | 5 | 44 | 172 | 0 | 100% | 0 | 31 |
| Breadcrumbs | 4 | 18 | 67 | 0 | 100% | 0 | 16 |
| Button | 10 | 43 | 175 | 0 | 100% | 2 | 28 |
| ButtonGroup | 2 | 7 | 11 | 0 | 100% | 0 | 4 |
| Calendar | 4 | 39 | 138 | 0 | 100% | 0 | 24 |
| Card | 4 | 22 | 35 | 0 | 100% | 0 | 25 |
| Carousel | 3 | 33 | 78 | 0 | 100% | 0 | 18 |
| Center | 2 | 5 | 8 | 0 | 100% | 0 | 0 |
| Chat | 19 | 199 | 715 | 0 | 100% | 1 | 60 |
| CheckboxInput | 3 | 16 | 45 | 0 | 100% | 0 | 9 |
| CheckboxList | 1 | 1 | 1 | 0 | 100% | 0 | 1 |
| Citation | 1 | 10 | 66 | 0 | 100% | 0 | 21 |
| ClickableCard | 1 | 7 | 56 | 0 | 100% | 0 | 16 |
| Code | 3 | 5 | 14 | 0 | 100% | 0 | 8 |
| CodeBlock | 3 | 46 | 180 | 0 | 100% | 1 | 31 |
| Collapsible | 3 | 20 | 58 | 0 | 100% | 0 | 16 |
| CommandPalette | 6 | 15 | 98 | 0 | 100% | 0 | 18 |
| CommentPin | 2 | 14 | 79 | 0 | 100% | 0 | 14 |
| ComplexSelector | 1 | 17 | 93 | 0 | 100% | 0 | 23 |
| ContextMenu | 1 | 12 | 57 | 0 | 100% | 0 | 15 |
| DateInput | 12 | 93 | 434 | 0 | 100% | 4 | 32 |
| DateRangeInput | 5 | 36 | 163 | 0 | 100% | 0 | 29 |
| DateTimeInput | 4 | 57 | 262 | 0 | 100% | 0 | 22 |
| Dialog | 3 | 20 | 99 | 0 | 100% | 2 | 24 |
| Divider | 4 | 10 | 28 | 0 | 100% | 0 | 11 |
| dragToSnapPoints | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Drawer | 3 | 19 | 88 | 0 | 100% | 0 | 18 |
| DropdownMenu | 24 | 75 | 246 | 0 | 100% | 0 | 31 |
| EmptyState | 1 | 9 | 37 | 0 | 100% | 0 | 17 |
| Field | 16 | 57 | 227 | 0 | 100% | 0 | 36 |
| FieldStatus | 2 | 8 | 33 | 0 | 100% | 0 | 14 |
| FileInput | 2 | 16 | 97 | 0 | 100% | 0 | 20 |
| FormLayout | 1 | 3 | 14 | 0 | 100% | 0 | 2 |
| gestures | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Grid | 8 | 45 | 48 | 0 | 100% | 0 | 11 |
| Heading | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| hooks | 8 | 31 | 248 | 0 | 100% | 4 | 30 |
| HoverCard | 2 | 5 | 16 | 0 | 100% | 0 | 8 |
| HStack | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| i18n | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Icon | 5 | 34 | 57 | 0 | 100% | 0 | 20 |
| IconButton | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Indicator | 8 | 28 | 96 | 0 | 100% | 0 | 13 |
| InfoTip | 1 | 1 | 17 | 0 | 100% | 0 | 6 |
| InputGroup | 3 | 5 | 43 | 0 | 100% | 0 | 9 |
| InteractiveRoleContext | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| internal | 2 | 3 | 9 | 0 | 100% | 0 | 8 |
| Item | 3 | 30 | 96 | 0 | 100% | 0 | 18 |
| Kbd | 1 | 2 | 22 | 0 | 100% | 0 | 10 |
| keyboard | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Layer | 4 | 33 | 117 | 0 | 100% | 7 | 14 |
| Layout | 46 | 388 | 644 | 0 | 100% | 0 | 84 |
| Lightbox | 2 | 43 | 179 | 0 | 100% | 0 | 11 |
| Link | 2 | 15 | 42 | 0 | 100% | 0 | 12 |
| List | 11 | 60 | 225 | 0 | 100% | 0 | 36 |
| Markdown | 7 | 58 | 165 | 0 | 100% | 0 | 38 |
| MetadataList | 3 | 16 | 79 | 0 | 100% | 0 | 10 |
| MobileNav | 2 | 14 | 80 | 0 | 100% | 0 | 11 |
| MoreMenu | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| motion | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| MultiSelector | 3 | 42 | 202 | 0 | 100% | 0 | 31 |
| NavIcon | 1 | 1 | 9 | 0 | 100% | 0 | 3 |
| NavItem | 1 | 6 | 44 | 0 | 100% | 0 | 13 |
| NavMenu | 4 | 10 | 39 | 0 | 100% | 0 | 11 |
| NumberInput | 1 | 11 | 64 | 0 | 100% | 0 | 20 |
| Outline | 3 | 16 | 77 | 0 | 100% | 0 | 20 |
| OverflowList | 4 | 20 | 40 | 0 | 100% | 0 | 11 |
| Overlay | 2 | 22 | 72 | 0 | 100% | 0 | 6 |
| Pagination | 1 | 20 | 73 | 0 | 100% | 0 | 16 |
| palette | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Popover | 3 | 12 | 62 | 0 | 100% | 0 | 18 |
| PowerSearch | 8 | 51 | 172 | 0 | 100% | 0 | 24 |
| privateAttributes | 11 | 29 | 133 | 0 | 100% | 2 | 16 |
| ProgressBar | 4 | 28 | 93 | 0 | 100% | 3 | 24 |
| RadioList | 4 | 12 | 38 | 0 | 100% | 0 | 3 |
| reorderable | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Resizable | 2 | 36 | 115 | 0 | 100% | 0 | 10 |
| ScrollableArea | 2 | 5 | 20 | 0 | 100% | 0 | 5 |
| Section | 5 | 12 | 32 | 0 | 100% | 0 | 7 |
| SegmentedControl | 5 | 21 | 159 | 0 | 100% | 0 | 88 |
| SelectableCard | 1 | 18 | 80 | 0 | 100% | 0 | 21 |
| SelectableCardGroup | 1 | 2 | 5 | 0 | 100% | 0 | 1 |
| Selector | 6 | 45 | 199 | 0 | 100% | 0 | 33 |
| SideNav | 6 | 82 | 370 | 0 | 100% | 0 | 27 |
| SizeContext | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Skeleton | 3 | 11 | 21 | 0 | 100% | 1 | 9 |
| Slider | 1 | 47 | 154 | 0 | 100% | 0 | 23 |
| SnapPaging | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| Spinner | 5 | 21 | 65 | 0 | 100% | 1 | 15 |
| Stack | 11 | 36 | 49 | 0 | 100% | 0 | 11 |
| StatusDot | 2 | 9 | 32 | 0 | 100% | 1 | 7 |
| Stepper | 2 | 83 | 267 | 0 | 100% | 0 | 38 |
| Swipe | 4 | 18 | 83 | 0 | 100% | 0 | 19 |
| Switch | 7 | 31 | 183 | 0 | 100% | 2 | 30 |
| Table | 50 | 133 | 507 | 0 | 100% | 0 | 70 |
| TabList | 11 | 60 | 274 | 0 | 100% | 0 | 41 |
| Text | 15 | 62 | 95 | 0 | 100% | 0 | 63 |
| TextArea | 2 | 14 | 52 | 0 | 100% | 0 | 14 |
| TextInput | 1 | 2 | 15 | 0 | 100% | 0 | 5 |
| theme | 2 | 8 | 12 | 0 | 100% | 0 | 5 |
| Thumbnail | 1 | 12 | 87 | 0 | 100% | 0 | 16 |
| TimeInput | 4 | 15 | 64 | 0 | 100% | 0 | 8 |
| Timer | 1 | 1 | 8 | 0 | 100% | 0 | 0 |
| Timestamp | 3 | 12 | 44 | 0 | 100% | 0 | 9 |
| Toast | 2 | 29 | 104 | 0 | 100% | 0 | 24 |
| ToggleButton | 3 | 8 | 30 | 0 | 100% | 0 | 3 |
| Token | 3 | 22 | 96 | 0 | 100% | 0 | 36 |
| Tokenizer | 7 | 57 | 199 | 0 | 100% | 0 | 15 |
| Toolbar | 3 | 18 | 49 | 0 | 100% | 0 | 1 |
| Tooltip | 2 | 5 | 18 | 0 | 100% | 0 | 9 |
| TopNav | 8 | 99 | 531 | 0 | 100% | 0 | 36 |
| TransferList | 2 | 27 | 118 | 0 | 100% | 0 | 18 |
| TreeList | 5 | 37 | 153 | 0 | 100% | 0 | 25 |
| Typeahead | 5 | 30 | 118 | 0 | 100% | 0 | 27 |
| utils | 5 | 16 | 128 | 0 | 100% | 1 | 15 |
| virtualization | 0 | 0 | 0 | 0 | 100% | 0 | 0 |
| VisuallyHidden | 1 | 1 | 13 | 0 | 100% | 0 | 0 |
| VStack | 0 | 0 | 0 | 0 | 100% | 0 | 0 |

## 5. 与官方编译产物交叉验证（selfcheck）

把 spec 中每条**静态**声明按 `prop:value` 与官方 `dist/astryx.css`（StyleX 编译产物）比较；
值做 minify 归一化（逗号/括号空白），属性同时尝试官方 StyleX 编译器的块轴别名（如 `margin-block-start → margin-top`）。
动态声明（`{{expr}}`）、私有变量（`--_*`）与 keyframes 不参与。

| 指标 | 数值 |
| --- | ---: |
| 参与校验的静态声明 | 11567 |
| 归一化后命中 | 11563 |
| 命中率 | **99.97%** |
| ├ 其中逐字节命中 | 10152 |
| └ 其中经官方块轴别名命中 | 523 |
| 官方产物中可索引的声明组合 | 2990 |

未命中样例（最多 60 条，详见 SELFCHECK.md）——通常为运行时拼接/编译期折叠的值：

| 组件 | prop | value | 官方别名 |
| --- | --- | --- | --- |
| Spinner | stroke-opacity | `0.30196078431372547` | — |
| Table | float | `inline-start` | — |
| Toast | line-height | `1.4286` | — |
| Toast | block-size | `calc(var(--font-size-base) * 1.4286)` | height |

## 6. 交付物

- `docs/specs/css/<Name>.json`：124 个官方源码目录各一份（schema 见 `docs/specs/css/README.md`）。
- `docs/specs/css/tokens.json`：令牌定义（来自 `theme/*.stylex.ts` 等 `defineVars`）、按组件的令牌引用与未知变量清单。
- `docs/specs/css/SUMMARY.md`：本文件。
- `docs/specs/css/SELFCHECK.md`：自测明细（10 个代表组件人工核对 + 全量交叉验证）。

## 7. 已知偏差与解读注意事项

1. **动态样式的值**是符号表达式：裸参数记为参数名（如 `"value": "width"` + `"dynamic": true`），
   含运算的记为 `{{expr}}`（如 `"{{size * 0.45}}"`、`"{{size}}px"`）；`numericUnit: "px"` 表示
   Vue 侧按 StyleX 运行时语义「数值则补 px」（与官方编译出的 `typeof val === "number" ? val + "px" : val` 一致）。
2. **选择器通路**：`selectors[styleKey][i].path` 是从 style key 到声明的完整上下文链；
   纯 at-rule 链路进入 `media[styleKey]`。`stylex.when.*` 记为 `:where-ancestor(pseudo, marker)` 等
   可读形式（官方编译为带 hash 的 marker 类，Vue 侧需换成稳定属性/类，见 README）。
3. **同目录多文件/多 create 的同名 style key** 会在汇总视图（`styles`/`styleKeys`/`dynamic`）中
   按 `<变量名>.<key>` 或 `<文件>.<变量名>.<key>` 消歧，映射见每个 JSON 的 `keyAliases`；
   `scopes[]` 里始终保留原始 key。
4. **官方预编译 CSS 中的 StyleX 原子类 hash 不写入 spec**：翻译目标是无哈希的稳定选择器。
5. 数值 `0` 输出为 `0`（与官方编译产物一致）；`parity:css` 的归一化把 `0 ≡ 0px` 视为等价。
6. `firstThatWorks(a, b)` 输出 `{value: a, fallbacks: [b]}`：官方编译为同一条规则里的重复声明（回退链）。

