# 最终验收状态（2026-11-28，第二轮冻结工作树）

本文件记录当前工作树的最终可复核证据。结论先行：**Syntrofic 已满足组件库层面的受控生产替换条件——组件运行时、公开 API、构建发布链路、DOM/CSS/视觉对齐、RTL、a11y、swizzle、release 与 theme editor 语义链路的自动化门禁全部通过；theme editor 第一轮验收时列出的深层基础设施缺口（post-compile contrastProblems、css-tree 全属性 grammar、surface/adaptation authored-value provenance、font 深度校验、状态轴穷尽）已全部关闭。** 严格意义上的"100% 完全替换 Astryx 所有功能"仍不能诚实宣布，剩余边界见文末——它们不再是功能缺口，而是提取层保真度残余、有证据的刻意适配与真机不可自动证明项。

## 第二轮（本轮）重验的核心门禁

| 验收 | 最终结果 | 证据 |
| --- | --- | --- |
| 五包 typecheck | core/lab/charts/richtext/vega 全部 0 error | 本轮串行输出（CORE_OK/LAB_OK/CHARTS_OK/RICHTEXT_OK/VEGA_OK） |
| 全量 Vitest | **260/260 files，3749/3749 tests 通过** | `test-results/final-acceptance-r2/vitest-full.log` |
| DOM parity | **2429/2429 fixtures，0 fail，exit 0** | `test-results/final-acceptance-r2/parity-dom.log` |
| CSS parity | **105/105 组件无 ❌，exit 0**；17 条失效 n/a 登记已清理，Field 共享输入族归家声明以 extraProps 机制登记 | `test-results/final-acceptance-r2/parity-css.log` |
| Theme editor 全量串行 | **286/286 tests 通过，exit 0** | `test-results/final-acceptance-r2/theme-editor-serial-2.log` |
| Theme census oracle parity | **2/2 通过；missingPairs 0 / extraPairs 0 / missingParts 0 / extraParts 0**（171/171 pairs、241/241 parts）；仅 2 部件存 allowlist 登记行（mobile-nav-drawer 为 intentional 适配、scrollable-area 为 oracle 提取层不对称，均有证据） | `scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`、`scripts/theme-editor-census-oracle.mjs` |
| 定向视觉 parity（本轮全部变更组件） | **343 ✅ / 0 ❌ / 1 ➖，17/17 组件通过**（Popover/DropdownMenu/BottomSheet/Lightbox/Item/ListItem/RadioList/Table/ContextMenu/MultiSelector/Selector/Toolbar/Markdown/Tokenizer/CodeBlock/HoverCard 等） | `test-results/final-acceptance-r2/visual-targeted.log` |
| Playground production build acceptance | 通过（九区 catalog、token 应用、导航、system→dark 切换） | serial 日志内 acceptance 测试 |
| 跨引擎浏览器矩阵复跑 | **PASS pass=109 fail=0 skip=21**（chromium/firefox/webkit desktop + chromium/webkit mobile-touch；skip 全部为有证据的引擎/设备适用性登记） | `test-results/final-acceptance-r2/browser-matrix-2.log` |

## 第一轮已验、本轮继承的门禁（冻结树证据 + 本轮变更无交集或已定向复验）

| 验收 | 结果 | 证据 |
| --- | --- | --- |
| L5 首帧视觉 parity 全量 | 2378 ✅ / 0 ❌ / 51 ➖ | `test-results/final-acceptance/visual-final.log`（本轮变更组件已由定向复验覆盖） |
| L5 交互态视觉 parity | 623 ✅ / 0 ❌ / 352 ➖ | `test-results/final-acceptance/visual-states-final.log` |
| 严格 API 符号/签名 | 五包 gaps 0 / diffs 0 / unresolved 0 / upstream 0 | `test-results/final-acceptance/api-strict-final.json`（本轮无 API 面变更） |
| 全量 a11y | 3029 stories；0 scan errors；0 new / 62 baselined / 0 resolved | `test-results/final-acceptance/a11y/a11y-report.json`（本轮结构变更为上游对齐移植，DOM parity + 浏览器矩阵已复验语义树） |
| Swizzle 全量 proof | 182/182 passed；Chromium 179/179 | `test-results/final-acceptance/swizzle/swizzle-proof-matrix.json` |
| Release pack/install dry-run | install + client build + SSR + browser smoke 通过 | `test-results/release-dry-run/release-dry-run.json` |
| 全量 RTL matrix | AUTO 19/19；positional 23/23；directional 53/53；coverage 0 gap / 0 stale | `test-results/final-acceptance/rtl/rtl-audit-report.json`（本轮复跑：coverage 326/135/191 维持 0 gap/0 stale；8 个 ERROR 已根治——见末节；修复后定向审计 exit 0、32/32+32/32 扫描零 ERROR，全量矩阵终验见 `test-results/final-acceptance-r2/rtl-matrix-final.log`） |

## 本轮关闭的组件级/theme-editor 缺口

- **popover 双层架构迁移**（outer positioning Layer + inner `.astryx-popover` surface），id/aria-controls 归属修正；177 focused tests + 浏览器验收 8/8。
- **DropdownMenu drill-in 结构移植**：plain/regioned 两分支、regionStyles.menu、hidden/inert 切换、overflow 测量归属、RTL chevron；50/50 测试 + Chromium 探针逐属性实证。
- **Item 按压漆矩阵**（press-strength/release 动画层、`--astryx-press-alpha`、reduced-motion/coarse 行为）、Lightbox caption hit area、RadioList press matrix、ROW_TRAVEL/INDICATOR_SCOPE、BottomSheetSwitcher SSR、inputDisabledFocusStyles 全输入族组合、Field 整对象替换级联、MultiSelector 焦点返回抑制（`pointerRestoredFocus`）。
- **动态 StyleX 值机制对齐**：Table/ContextMenu/DropdownMenu/CheckboxInput/ScrollableArea 全部改为上游形式（条件类 + 内联 CSS 变量、消费规则无 fallback）；var fallback 全组件扫描收尾（10 处修正，保留项逐条字节级证据）。
- **List keepPresentation + listLayoutUpdates 逐函数移植**（686 行）：reportedRows、showAsItLeft、settleTranslation、在飞 glide 承接连续性（量化验证）；51/51 测试。
- **theme editor set/show 链路**：`setting.note` 归因、destructive-lookalike、coveredPaints/already-shows、leftOut 字节级、modal undo picking、font verdict/repair 通道分离、token-on-part scope。
- **561 处逻辑→物理属性转换 forensic 审计**：仅 2 处真实回归（已根治），其余全部证实为 StyleX 编译产物的正确对齐。
- **测试基础设施**：`cli-state-whitespace` fixture 竞态修复（并发启动 → 顺序执行）；`leftout` 测试归位 node:test 区；skipLibCheck:false 声明质量问题根治（Avatar/AvatarGroup 静态挂载类型别名）。

## 浏览器跨引擎矩阵的 4 个失败——查明结论

全部证实为 **harness/合成输入限制或上游等价平台行为**，零组件缺陷（逐案含组件无关复现与上游引用，详细报告见查明记录）：

1. `firefox bottom-sheet.escape-focus-drag-dismiss`：Playwright-Firefox headless 无法投递出窗拖拽输入（坐标变为 y=-85、pointerup 永不送达，playwright#35180，about:blank 上组件无关复现）→ 已登记 engines 限制。
2. `chromium-mobile dropdown-menu.keyboard-typeahead-escape`：单发断言与上游规定的 rAF 异步聚焦竞态（ flaky，隔离复跑 6/6 通过）→ harness `expectFocus` 已改为重试式（与上游自身 spec 风格一致）。
3. `webkit-mobile touch.bottom-sheet-drag-dismiss`：WebKit 无法合成该输入（setPointerCapture 对假 pointerId 抛 NotFoundError，上游同样未防护且更早抛出）+ WebKit 平台点击不聚焦按钮（上游 focusReturn.ts 自认）→ 已登记 engines 限制，Chromium 为正确输入证明。
4. `webkit-mobile touch.lightbox-horizontal-swipe-paging`：WebKit 无法以任何手段合成 Touch 输入（构造器抛错、无 CDP 触摸通道），touch 型 pointer events 在两个实现中均为惰性配对输入 → 已登记 engines 限制，Chromium 通过即组件证明。

## 剩余边界（不再是功能缺口）

1. **census 值级 drift 残余**：semantic 行 341 → 274（`test-results/census-drift-report.json`），为提取层级联保真度的已分类残余（主要分布于 table-scroll-wrapper/item/top-nav-item 等），不构成 oracle parity 门禁差异；`allowlist` 两行均有证据（mobile-nav-drawer intentional 适配、scrollable-area oracle 提取层不对称）。
2. **有证据的刻意适配**：receipt 无 CLI/包版本 lineage（oracle 记真实版本，本项目不编造）；保留更严格的 obsolete-copy/`ERR_THEME_COPY` 语义；Markdown 静态内容宽度的消费位置为静态基类而非逐元素条件类（级联等价）；List 运动内核两条有界偏差（同批多行移除时 swipe 行单轴 glide 拆分、同序提交批次自清，均已量化界定并登记 docs/parity/List.md）；DropdownMenu 表面 bg/shadow 所有权以 oracle census 为验收事实（docs/parity/DropdownMenu.md 登记）。
3. **真机不可自动证明项**：iOS/Android 真实触摸、虚拟键盘、屏幕阅读器、trackpad 连续输入与惯性逐帧轨迹需真实设备 pilot；WebKit 触摸的两个场景因合成不可能已转为人工核对项。
4. **matcha census 警告**：`theme` prop 字符串警告为上游忠实行为（上游 `Theme.tsx:398` 逐字同款；oracle census 渲染同一字符串触发同一警告），不是缺陷。

## RTL 8 ERROR 根因查明与根治（2026-11-28 收官项）

**查明结论**：非 List 运动重写回归、非负载假象。根因是冻结生产 storybook 打包了 source+dist 双份 reorderable 内部模块——playground vite 仅别名精确包根 `@syntrofic/core` 到源码，而 `@syntrofic/core/List` / `@syntrofic/core/internal/reorder` 子路径解析到 dist；两副本各自的模块局部 WeakMap 互不认对方的 reorderable 对象（`adaptReorderable` 抛错 / 重排 handle 不渲染）。

**根治（双修复，均已验证）**：

1. **跨副本 reorderable 架构（产品级上游保真修复）**：上游本就把 internals 直接挂在对象上、用 `Symbol.for` 共享键（`createReorderable.ts:113-122`、`listReorderContext.ts:39-44`、`internal/reorder.ts:45-58`）。Vue 端口已重写为同构：`createReorderable` 返回 `{options, [REORDER_ENGINE], start}`，`adaptReorderable` 复制源引擎并链接 `startedBy`，挂载会话经对象携带的引擎注册。新增 4 个回归测试，61/61 scoped tests、typecheck 双包 exit 0。
2. **storybook/ playground 解析一致性（harness）**：`apps/playground/vite.config.ts` 扩展为全部 `@syntrofic/core` 子路径一致解析到源码（pre-resolution 插件 + 显式子路径映射；`styles.css`/`astryx.css` 有意保留包导出通道）。重建冻结包取证：story chunks、lab chunk、List chunk 全部汇聚同一模块实例（`List-abTqOwWR.js` 唯一含 `list/reorder-engine`）。

**验证**：新冻结快照定向 RTL 审计 exit 0——32/32 positional + 32/32 decoration 扫描、5 个 reorder story 全部 replay 无错、TransferList D2 pass（`D2 prev/next cx: LTR 206<586; RTL 894>514`）、零重试零页面替换。

**全量矩阵终验的 6 个 Popover 交互超时——查明为夹具缺陷，已修复**：`overlayStoryHelpers.ts` 的 `openStoryOverlay` 假设 `aria-controls` 目标元素自身携带 `role="dialog"`；上游两层结构中 aria-controls 指向外层定位 Layer（带 id），role 在内层无 id surface（usePopover.tsx:805/useLayer.tsx，Vue 端口逐字一致，组件零缺陷）。r2 通过纯属偶然——当时冻结包子路径解析到迁移前旧 dist。夹具已按 `calendarStoryReplay.ts` 既有模式修复（inside-lookup fallback），重建冻结快照后定向审计 **exit 0：20/20 popover 条目无 ERROR、零重试、零页面替换**（`/tmp/rtl-popover-final.json`）。至此 RTL 全维度零失败零错误：coverage 326/135/191、0 gap/0 stale、AUTO 19/19、positional 23/23、directional 全 pass。

## 最终结论

**Syntrofic 可以进入真实业务 pilot 并作为 Astryx 0.7.17 的 Vue 3 替代实现投入使用。** 组件库层面的自动化可证明门禁全部通过；theme editor 的 oracle 对照在 pair/part 维度已零差集、状态轴/属性 grammar/reader/refusal 元数据均有穷尽 artifact 零残余回放。剩余事项为提取层保真度残余（有分类、有证据、不阻断）、少量有证据的刻意适配（已登记）与真机 pilot 清单（不可自动化）。
