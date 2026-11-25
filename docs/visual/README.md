# docs/visual — L5 视觉回归产物

由两个 harness 生成/维护（方法见 [scripts/parity/README.md §5](../../scripts/parity/README.md)）：

- `scripts/parity/parity-visual.mjs` —— **首帧**：两侧 SSR + 逐像素 diff（`report.md` / `report.json`）。
- `scripts/parity/parity-visual-states.mjs` —— **交互态**：hover / focus-visible / active /
  disabled / open（打开态浮层），两侧客户端挂载 + 同一套交互脚本（`report-states.md` / `report-states.json`）。

## 目录

| 路径 | 内容 | 何时生成 |
| --- | --- | --- |
| `report.md` | 最近一次运行的报告：环境、摘要、逐组件逐 fixture 明细、差异归因、容差建议、限制 | 每次运行覆盖 |
| `report.json` | 与 report.md 同源的机器可读结果（`format: syntrofic/parity-visual@2`；`summary.components` 的 `failed` / `skipped`（n/a）/ `errored` 是分开的数组） | 每次运行覆盖 |
| `artifacts/<Component>/<fixture>.{react,vue,diff}.png` | **仅差异项**的三张证据图（diff 里红=强差异、橙=软差异） | 有 ❌ 时 |
| `baselines/<Component>/<fixture>.png` | `--update` 接受的 Vue 截图基线（= 当前已验收状态） | `--update` |
| `.debug/<Component>__<fixture>.json` | 调试快照（两侧 SSR HTML + `#stage` 子树逐元素外接盒/计算样式/滚动尺寸），**不参与判定** | 设置 `PARITY_VISUAL_DEBUG=1`（或逗号分隔的组件名/fixture 子串）时 |
| `report-states.md` | **交互态**报告：方法、组件 × 状态矩阵、逐组件逐状态明细、真差异/登记、覆盖与跳过口径、限制 | 每次 `parity:visual:states` 覆盖 |
| `report-states.json` | 与 `report-states.md` 同源的机器可读结果（`format: syntrofic/parity-visual-states@1`） | 每次覆盖 |
| `artifacts-states/<Component>/<fixture>__<state>[->variant].{react,vue,diff}.png` | **仅差异项**的三张证据图（与首帧 `artifacts/` 分开） | 有 ❌ 时 |
| `archive/full-suite-2026-11-24.md` | 一次性全量运行快照（用于评估可扩展性与分波修复；不随代码更新） | 手工归档 |

## 重新生成

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-visual.mjs Text Button Card      # 只跑指定组件
node scripts/parity/parity-visual.mjs Text --update         # 更新基线（只写通过项）
node scripts/parity/parity-visual.mjs                      # 全量（约 5 分钟）

# 交互态（默认 10 个代表组件；约 5-8 分钟）
node scripts/parity/parity-visual-states.mjs
node scripts/parity/parity-visual-states.mjs Button Dialog
node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible --fixtures=default --verbose

# 定位「尺寸不符」：dump 两侧元素树（写到 docs/visual/.debug/，不参与判定）
PARITY_VISUAL_DEBUG=TextArea node scripts/parity/parity-visual.mjs TextArea
```

> 注意：`report.md` / `report.json` 每次运行都会覆盖；多个 agent 并行跑 L5 时以**最后一次全量**为准
> （合并门禁前请重跑一次全量）。

## 当前状态（2026-11-25 收尾全量复跑）

- **首帧 L5**：全量 176 组件 / 2422 fixtures → ✅ 2371 / ❌ 0 / ➖ 51，组件 173/176 通过
  （3 个 n/a：Chat / Indicator / Layer），所有非 ➖ fixtures 差异率 `0.000%`。
- **交互态 L5**：默认 10 个代表组件 / 975 条「fixture × 状态」→ ✅ 623 / ❌ 0 / ➖ 352，**组件 10/10 通过**；
  G27/G28/G29/G31 与 Selector/DateInput 的交互态差异均已归零（详见 `report-states.md`）。
- **边界**：交互态只覆盖 10 个代表组件的截图状态，**不是全组件覆盖**，也不比较动画过程帧；
  「真实浏览器交互态视频级一致」无法用本 harness 自动证明（见 `docs/06-verification.md` §3.3）。

## 注意

- 一致性判定的基准**永远是当场渲染的官方 React 截图**；`baselines/` 只用于检测 Vue 实现自身的
  时间漂移（信息项）。
- 基线对 Chromium 版本、系统字体回退、DPR 敏感：升级浏览器或换机器后请重新 `--update`。
- `artifacts/` 只保存失败项，全部通过时该目录不存在。
- **组件级 n/a**（官方无对应 React 组件导出 / fixtures 为空，如 Chat、Indicator、Layer）在报告里
  记为 `➖ 跳过（n/a）`，单列在摘要的 skipped 名单中，**不计入未通过**；`report.json` 的
  `summary.components.skipped` 与 `.failed` 是两个独立数组（`.errored` 是真正加载失败）。
  此前这类组件曾因 `fixtures: undefined` 被误显示成 `❌ 未通过`（2026-11-25 修正）。
- Vue 侧样式装配**包含 `src/theme/*.vue` 的 SFC `<style>`**（`Theme.vue` / `MediaTheme.vue`）；
  `MediaTheme` 的 `display:contents` + `color` 是 Overlay/Toast/Lightbox 等媒体上下文的
  绘制前提，漏采会让这些组件出现与实现无关的假差异（2026-11-24 Wave 10 修复）。
- `docs/visual/.debug/*.json` 只在 `PARITY_VISUAL_DEBUG=<Component|fixture>` 时生成，
  含两侧 DOM + 计算样式快照，用于定位差异，不参与判定。

## 已定位的 L5 根因模式（供后续分波修复参考）

2026-11-24 修复 ComplexSelector / Typeahead / TypeaheadItem（全部降到 0 ❌、0.000%）时
确认了一类会同时骗过 L2 与 L3 的根因——**共享控件盒 `inputWrapperStyles.base` 与组件
自有 styles 的级联方向被反转**：

- 官方写法是 `stylex.props(inputWrapperStyles.base, styles.<component>, …)`，StyleX 在编译期
  让「后出现的 style 对象」覆盖先出现的（padding / border / background / transition 等）。
- Vue 版把组件规则与 Field 的 `.astryx-field-input__box` 放在同一个 `@layer astryx-base`；
  L5 harness 按目录名排序拼接样式表，`Field` 恰好排在多数组件之后，于是**单类选择器**
  会让 base 反过来压过组件声明（典型表现：内边距 8/12→4/8、边框 0→1px、文字整体偏移
  4px、secondary/ghost 背景变成白色）。
- L2 看不到（`astryx-field-input__box` 等内部类会被归一化丢弃），L3 也看不到（声明集
  两边都齐全，只是优先级不同），只有 L5 会暴露。
- 修法：把与 base 冲突的声明改成复合选择器（如
  `.astryx-complex-selector.astryx-field-input__box`、`.astryx-typeahead.astryx-field-input__box`），
  复刻 StyleX 的覆盖方向；不要改官方声明值、也不要依赖样式表拼接顺序。
- 另一类同源问题是**漏组合共享类**：官方根节点带 `inputWrapperStyles.base/textField`、
  状态边框/悬停/焦点类、禁用类，Vue 只渲染了自有类 → 边框/圆角/背景/`opacity` 全缺。
  按官方 `stylex.props(...)` 的实参顺序逐个映射即可（具体见 `docs/parity/Typeahead.md` 的
  L5 修复节）。

判定提示：若某组件「L2 ✅ + L3 ✅ + L5 尺寸相同但差异集中在文字/边框/整块背景」，
优先按上述两条排查。
