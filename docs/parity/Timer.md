# Timer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Timer/Timer.tsx`（274 行）+ `Timer.doc.mjs`
- Vue 实现：`packages/core/src/components/Timer/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（运行期文本由命令式 DOM 写入，与官方一致）
- 覆盖：fixtures 10 条，variants: default / clock / startTime / type / color / weight / className
- 已登记偏差：
1. **i18n（已接线，2026-11-25）**：locale 走共享 `useLocale()`（无 Provider 时 `'en'`，与官方一致）；时长单位由 `Intl` 按 locale 格式化。
  2. **formatElapsedDuration 本地化**：官方来自共享 `utils/timeFormat.ts`；Vue 版在 `Timer.format.ts` 中逐行复刻（Intl.ListFormat + NumberFormat unit/narrow），语义一致，待共享 utils 落地后改 import。
- 已修实现缺陷（2026-11-24 W8-decl，声明可渲染检测发现）：
  - **`styles.time` 未命中真实 DOM**：官方把 `styles.time`（`font-variant-numeric: tabular-nums` 等排版重置）作为 StyleX 类挂在 `<time>` 上；
    Vue 版此前写成内部类选择器 `.astryx-timer__time`，但模板的 `<time>` 不带该类（由 Text 组件包裹），
    导致 8 条声明全部不生效（等宽数字、字体继承重置缺失）。
    修复：选择器改为根稳定类下的元素选择器 `.astryx-timer time`（只改 SFC `<style>`），
    声明与官方一一对应且命中真实 DOM。复核：`parity:css Timer` ✅ 1/1（`time` 8 decls），
    `parity:dom Timer` ✅ 10/10（DOM 无变化）。
  - 根因类别：内部类选择器与真实 DOM 不匹配。`parity:css` 的「声明必须可渲染」检测可持续兜住此类问题
    （这类声明只会出现在不可渲染选择器里 → 报「声明面占位（无实现）」）。
- 未覆盖：无（`dateTime` 的 `<time>` 写入、1s/60s/1h 精度切换、startTime 未来时间分支均由单测覆盖）。
