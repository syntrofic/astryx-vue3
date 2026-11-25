# 待办清单（TODO / Roadmap）

> 继续前先读 [2026-11-26 接手入口](12-status-handover.md#接手入口)、[签名差异清单](12-status-handover.md#签名差异清单) 和 [当前仍缺](12-status-handover.md#当前仍缺)。
> 下方 P0–P5 是早期批次的任务和验收记录。条目编号、影响面和当时的结果保留以便追溯。
>
> 关联：`docs/09-known-gaps.md`（缺口编号 G1–G31 的详细说明）、`docs/parity/temp-pending-triage.md`（TEMP-PENDING 分类）。

---

## P0 · 功能性缺陷（真实使用会踩，优先修）

| 编号 | 问题 | 影响 | 状态 |
| --- | --- | --- | --- |
| ~~G28~~ | ~~DropdownMenu anchor 传入组件实例被丢弃 → 菜单落在视口右下角~~ | 菜单/子菜单定位完全错误 | ✅ **已修**（2026-11-25：新增 `Layer.resolveAnchor`，经 `$el`/`defineExpose({el})` 解析真实元素；DropdownMenu 主菜单与 SubMenu 均已接线） |
| ~~G31~~ | ~~Field 组合在客户端丢失 `.astryx-field` 根稳定类~~ | TextInput/TextArea/Selector/DateInput 等整类控件按 `.astryx-field` 的覆写失效 | ✅ **已修**（2026-11-25：`fieldParts` 改为合并 class 而非覆盖；交互态 L5 TextInput 全绿） |
| ~~G27~~ | ~~DropdownMenu 指针按下后立即关闭~~ | 鼠标点菜单会闪开 | ✅ **指针路径已修**（`popovertarget` invoker + 按压 click `preventDefault`；受控语义改官方 `isControlled ? controlledIsOpen : internalIsOpen`）；**触摸余量**（release-under-finger / holdEntranceInput / gestureCounter）随 G1 |
| ~~G29~~ | ~~CheckboxInput fine-pointer 按压漆缺失（`paintsFinePointerPress` 恒 false）~~ | 按下无视觉反馈 | ✅ **已修**（2026-11-25，w14-press：组件内最小实现——行监听 fine 主指针主键按压并写官方同一 `data-astryx-press` 属性，CSS 补 `pressedAlpha`/`handDown`/`activeFill`+`image` 三层漆；交互态 `active` ❌14 → 0。完整 `boxHold`（pressClaim/selectionLock/browserClickWait/clickGuard）残余随 G1） |
| ~~G30~~ | ~~`package.json` `sideEffects` 缺 `.ts` → 客户端构建摇掉 i18n 副作用~~ | 英文文案变原始 key | ✅ 已修（`sideEffects` 加 `**/*.ts`/`**/*.vue`/`**/*.css`；`pnpm build` 通过） |
| G20 | DateRangeInput / DateTimeInput 弹层令牌 | 弹层背景、圆角和阴影 | 源码已改用 `--color-background-surface`、`--radius-container`、`--shadow-high`，待验证 |

**后续 P0**：Tooltip 的按住与焦点门控、模态与浮层触摸时序、各组件的交互态及 ARIA。其余接线的新进展见状态交接文档。
G21/G22（根入口 / 构建分发）已收口：`gen-index --check` 106 组件一致、`pnpm build` 产出 `dist/index.js` 2.05 MB + `dist/core.css` 621 KB。

### 交互态 L5 新发现（2026-11-25，w12-bugfix 新跑组件暴露）

| 编号 | 组件 | 差异 | 说明 |
| --- | --- | --- | --- |
| ~~I1~~ | ~~CheckboxInput~~ | ~~14 条 active 态~~ | ✅ **已修**（2026-11-25，G29：`active` 14 ❌ → 0 ❌，单跑 77 条 ✅57 / ❌0 / ➖20；完整 `boxHold` 残余随 G1） |
| I2 | Selector | 11 条（`variant-secondary`/`secondary-sm`/`ghost` 的 hover/active/focus-visible） | ✅ **已修（2026-11-25，w13）**：focus 环 offset 方向、`:active` 叠层、打开态「选中项覆盖 trigger」+ Popover surface 归零（详见 `docs/parity/Selector.md`） |
| I3 | DateInput | 5 条（`loading`/`disabled` 的状态图标与焦点环） | ✅ **已修（2026-11-25，w13）**：`inputDisabledFocusStyles.inputFocusRing` 覆盖方向修正（详见 `docs/parity/DateInput.md`） |
| I4 | TopNav / SideNavHeading | `setAnchorEl` 仍 `instanceof HTMLElement` | ✅ **已修（2026-11-25，w13）**：两处 `setAnchorEl` 均改 `resolveAnchor`（`TopNav/useTopNavPanel.ts`、`SideNav/sideNavHeadingPopover.ts`） |

**当前交互态基线**（默认 10 组件）：`✅623 / ❌0 / ➖352`，**10/10 组件通过**（2026-11-25 w14：修掉 CheckboxInput 的 14 条 `active` = G29 后**全量复跑实测**；见 `docs/visual/report-states.md`）。

---

## P1 · 动画消费方迁移到共享 motion 层（1–2 天）

**现状（2026-11-25 已完成）**：共享层 `packages/core/src/motion/` 完整（spring/bezier/animator/WAAPI 双路径/animatedLayout/UIKit 域常量表/主题 tempo），**M1–M8 全部迁移完成（w13）**——主题调速度对以下组件已生效，不再各自实现动画。仅剩帧级/合成器语义（见 P2）。

| 编号 | 组件 | 现用私有实现 | 前置条件 |
| --- | --- | --- | --- |
| M1 | SegmentedControl | `useSegmentedSelectionMotion`（1689 行） | ✅ 已完成：SegmentedControl 的 `useSegmentedSelectionMotion` 实为**首次移植**（此前未移植，选中块滑动动画本不存在），几何逐行搬运 + 动画接共享曲线；4 测试。偏差：lens 用 left/top/width/height（共享 animator 缺伪元素通道） |
| M2 | AppShell | rail 动画 | ✅ 已完成：AppShell 新增 `useRailMotion`（共享 animator FLIP 反向补偿 + `springs.settle` role + 主题 tempo + 共享 reduce-motion） |
| M3 | TopNav / MegaMenu | panelAnimation | ✅ 已完成：TopNav 面板入场接 `animatorFor` + `springs.menuOpen` role；顺带修 4 处 anchor 解析（`resolveAnchor`） |
| M4 | MobileNav | 抽屉动画 | ✅ 已完成：MobileNav 抽屉动画迁到共享 animator（私有 CSS 动画声明净删 21 行），`<dialog>` 显隐/焦点时序不变 |
| M5 | Outline | 指示器动画 | ✅ 已完成：Outline 指示器本就是官方 CSS 实现（不改）；仅把 reduce-motion 改走共享 `reducedMotionFade` |
| ~~M6~~ | ~~Carousel~~ | ~~projection/paging/rubberBand 的**同源数值副本**（与共享层一致）~~ | ✅ 已完成（2026-11-25，w13）：projection / resolveSnapPoint / bezier / paging / rubberBand / themeTempo / UIKit 常量 / `isRtlElement` 全部改 re-export 共享实现，`gestures.ts` 1247 → 814 行（-433）；`vitest run Carousel` 45/45 ✅（`docs/parity/Carousel.md`「共享 motion 去重」） |
| ~~M7~~ | ~~Lightbox~~ | ~~私有 `motionEngine.ts` 720 行~~ | ✅ 已迁移（共享 animator 适配层） |
| ~~M8~~ | ~~Carousel themeTempo~~ | ~~私有副本~~ | ✅ 已去重（re-export 共享实现） |

### P1 完成情况（2026-11-25）

M1–M8 **全部完成**（详见上表 ✅，含 w13 的 Carousel 去重与 Lightbox 迁移）。迁移中额外发现并修复：

| 项 | 说明 |
| --- | --- |
| 共享层 bug | `motion/animatedLayout.ts` 的 `pxClip` 内联轴映射与官方 `edgeClip` **相反**（LTR 下 inline-start 应隐藏左侧、我们隐藏右侧）→ 已修 + 新增 4 条回归测试（`motion/pxClip.test.ts`） |
| L3 回归 | MobileNav 迁移时删掉了官方 `transition-timing-function` 声明面 → 补回（运行时仍由 animator 驱动、内联关闭），L3 恢复 104/104 |
| 交互态修复 | Selector 11 条、DateInput 5 条全部归零（`parity-visual-states` 231 ✅ / 0 ❌） |
| 功能补全 | SegmentedControl 的选中块滑动动画此前**从未移植**（不是迁移），本次补上（几何逐行搬运 + 共享曲线） |
| anchor | TopNav/SideNavHeading 共 4 处锚点解析改 `resolveAnchor` |

**验收**：迁移后各组件的 `vitest` 全绿、`parity:dom/css/visual` 不回退、交互态 L5 对应状态不新增 ❌，并在 `docs/parity/<Name>.md` 标注「已接共享 motion」。

---

## P2 · 帧级/浏览器语义余量（不阻塞使用）

| 编号 | 项 | 说明 |
| --- | --- | --- |
| F1 | 合成器提交帧对齐 | `start:'commit'|'presented'`（官方等浏览器提交那一帧才开始） |
| F2 | `additive` 叠加动画 | UIKit 式中断后叠加重定向 |
| F3 | 伪元素静态 fill | `::backdrop` 等收尾占位 |
| F4 | `presentation.ts` 触摸命中校正 | 触摸命中随绘制位置；被 additive/帧级精确定位打断时当前回退 rAF |
| F5 | animatedLayout 的 `playLayoutFrames` / glide 叠加账 / 共享 change start / band 可见带裁剪 | 超长列表性能与精确度 |
| F6 | swap/edge 的 `rideWith` 逐帧联动 | 与侧边栏折叠联动 |
| F7 | Reduce Motion `reducedMotion:'always'` 标记 | 官方 0.7.17 恒 `'system'`，不可达，仅登记 |

**验收**：每项都需要「真浏览器 + 合成器」验证手段；目前只有 jsdom 单测与 L5 截图，F1–F6 建议与 F7（浏览器交互证明 spec）一起做。

---

## P3 · 平台能力（按范围决策，属"范围外，已接受"）

| 项 | 说明 | 决策 |
| --- | --- | --- |
| 真机手势手感（iOS 惯性曲线、触控延迟、事件合并频率） | 无法用自动化证明一致 | 范围外（`docs/00` §7） |
| 语音输入 `useSpeechRecognition` | 平台能力 | 范围外 |
| `CSS Highlight API` range 模式 | 与官方 SSR span 路径视觉等价、DOM 不同 | 范围外（已登记 G26） |
| 键盘/输入法真机行为（ride 逐帧质感、reveal pan 回放） | 真机才能验 | 范围外 |
| `Temporal` 依赖的历法边界 | 已用纯 TS 算法实现并 1461 天逐日 Intl 交叉验证 | ✅ 已有等价实现 |

---

## P4 · 接线类待办（子系统已就绪，只差接线；来自 w11-sweep 的 W10-A 清单）

| 项 | 说明 | 状态（2026-11-25） |
| --- | --- | --- |
| Tooltip 残余接线 | FileInput / TextInput `statusVariant='tooltip'`、Markdown Copy、Timestamp hover card、TableHeaderCell 截断、Slider 值 tooltip、Link tooltip | **大部分完成（w14）**：Pagination / DropdownMenu / **TableHeaderCell 截断焦点提示** / **Slider `labelTooltip`（FieldLabel→InfoTip）** 已接；剩余 FileInput / TextInput `statusVariant='tooltip'`、Markdown Copy、Timestamp hover 卡（`formatTooltipLines` 未移植）、Slider 值 tooltip 状态机、Link tooltip（W10-A01 余量） |
| i18n shim 替换 | 组件内英文 shim → `useComponentTranslator` + generated-english | **w14 已替换 5 个**：Carousel、CommandPalette、Selector、FileInput、DateInput（shim 已删；`FileInput.i18n.ts` 仅剩兼容再导出）；**剩余 PowerSearch** 及 Chat/Citation/Tokenizer/Calendar/TreeList 等目录内文案 |
| Pagination `input` 变体 / `pageSizeOptions` | 依赖 NumberInput/Selector 组合 | ✅ **已收口（2026-11-25，w14）**：`input` 走 NumberInput（tooltip 状态 + 拒绝加宽）、`pageSizeOptions` 走 Selector；17 例通过 |
| Table `contextMenuActions` 注入菜单层 | 通过 ContextMenu 包裹表头及单元格 | 源码已接，待验证（W10-A09） |
| SideNav/TopNav 的移动形态（`topbar`/`drawer`/`drawer-content`） | AppShell provide 上下文，SideNav/TopNav 消费 | ✅ **已接线（2026-11-25，w14）**：SideNav 三形态（topbar / drawer / drawer-content）+ SideNav 消费上下文 + AppShell sideNav-only 自动抽屉 + TopNav `mobile-bar`/`drawer` + Item/MegaMenuItem drawer；剩 BreadcrumbItem 自动关闭（W10-A10） |
| `Resizable` 在 SideNav/AppShell 的 `resizable` prop 接线 | `LayoutPanel.resizable` 已接线 | ✅ **已收口（2026-11-25，w14）**：SideNav `resizable` 接共享 Resizable（配置/region 两种形态 + ResizeHandle + 折叠冲突合并）；AppShell 官方无 `resizable` prop（由 slot 里的 SideNav 拥有）（W10-A12） |
| Lightbox pager 的 catch/retarget/trackpad 窗口 | 依赖 gesture arena 的完整宿主 | **部分完成**：`useLightboxPager`（分页 12 例）已落地；85ms catch 停顿、trackpad 窗口、gesture arena 分流仍待（W10-A11） |
| `useAnnounce` 模态内 live region 路由 | 影响 Toast/Tokenizer/PowerSearch/Lightbox | 已接共享模态播报路由（G12），待验证 |

---

## 已完成（存档）

- **五道自动门禁全绿**（2026-11-25 实测）：typecheck 0 error / vitest **224 文件 · 3221 用例** / L2 **2422 fixtures 0 ❌** / L3 **104 组件 0 ❌** / L5 首帧 **2371 通过 · 0 ❌ · 51 ➖（173/176 组件）**；契约审计 0 阻塞
- 组件覆盖 **103/103** 公开名目录、**174/174** 公开名（`components/` 下 106 目录 = 103 + IntlProvider + Swipe/Resizable）
- 手势内核（G1 子项）、触摸命中带、motion 全量文件 + 消费方迁移（M1–M8）、i18n 体系、历法 16 种、CodeBlock 语法高亮、官网复刻、5 个官方模板
- 构建：`dist/index.js` 2.05 MB + `dist/core.css` 621 KB（w14 复跑通过）；根入口值导出可用

**跑全量验收**：
```bash
export PATH=$PWD/.tools/node/bin:$PATH
node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json   # 类型（0 error）
node_modules/.bin/vitest run                                        # 单测（224 文件 / 3221 用例）
node scripts/parity/parity-dom.mjs                                  # L2（2422 fixtures / 0 ❌）
node scripts/parity/parity-css.mjs                                  # L3（104 组件 / 0 ❌）
node scripts/parity/parity-visual.mjs                               # L5 首帧（约 5 分钟）
node scripts/parity/parity-visual-states.mjs                        # L5 交互态（默认 10 组件，约 8–10 分钟）
node scripts/audit-contract.mjs                                     # 契约审计（0 阻塞）
node scripts/gen-index.mjs --check                                  # 公共入口一致性
```

## 文档债（残留 prose，不阻塞）

- `components/SideNav/README.md` 的 renderMode/resizable 行、`components/Pagination/README.md` 的 `input` 变体行、`components/AppShell/README.md` 的移动形态行：代码与测试均已落地，但 README 仍写 TEMP-PENDING（`docs/components/` 由这些 README 生成，会沿用旧措辞）。
- `docs/08-subagent-brief.md` 已标注为历史文档，新任务请以 `docs/11-final-report.md` 与 `docs/10-todo.md` 为准。

---

## P5 · API 公开面补齐（2026-11-25 审计发现，详见 docs/api-parity.md）

现状（Wave 18 后）：模块级匹配率 **76.4%**，缺失 **206**（严重 1 / 中 85 / 低 120）；根入口匹配率 87.8%，去重覆盖率 87.5%。详见 `docs/12-status-handover.md` §3/§6。

| 顺序 | 任务 | 估算 | 状态 |
| --- | --- | --- | --- |
| 1 | 「只差导出」清零（86 → 53） | 1 人日 | 🟡 Wave 18 部分完成（utils 56 项已补，剩 53） |
| 2 | `utils` 剩 18 项 + `hooks` 可做 8 项 | 1–2 人日 | 未开始（清单见 docs/12 §9.1） |
| 3 | 主题 `syntax` 剩余（presets/useSyntaxTheme/SyntaxTheme.vue/barrel/defineTheme.syntax）+ `palette`(9) | 2 人日 | 🟡 部分完成（defineSyntaxTheme+tokens 已落地） |
| 4 | CodeBlock Highlight API 接线 + 低层浮层 API(`usePopover`) | 1–2 人日 | 🟡 6 个符号已导出、组件未接线；usePopover 未做 |
| 5 | SizeContext 组件接线（模块已就绪+10 例测试） | 1 人日 | 🟡 模块完成、0 个组件接线 |
| 6 | Markdown 插件族**渲染管线接线**（文件已移植并导出） | 2–3 人日 | 🟡 8 个文件已落地+已导出，`Markdown.vue` 未消费 `plugins` |
| 7 | 200 个类型补齐 | 1 人日 | 未开始 |

**总估算 16–24 人日**。建议先 1、2、7，再 3、4、5，最后 Markdown 全家。
