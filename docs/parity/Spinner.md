# Spinner 一致性报告

- 官方来源：`packages/core/src/Spinner/Spinner.tsx`（766 行）+ `spinnerRotor.ts` + `SpinnerOwnerContext.ts` + `index.ts`
- Vue 实现：`packages/core/src/components/Spinner/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（旋转动画逐帧照抄）**
- 覆盖：`Spinner.fixtures.ts` 17 条；4 尺寸 × 4 色调代表组合、字符串 label（Text + aria-labelledby）、显式 aria-label、aria-hidden 组合、data-testid、className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Spinner` → fixtures ✅ 17 / ❌ 0
  - `node scripts/parity/parity-css.mjs Spinner` → keys 21 · ✅ 21 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/Spinner` → 23/23 ✅

## 复用（Button 等组件）

Spinner 不依赖 Button/Tooltip，可安全 `import {Spinner} from '../Spinner'`。
官方 Button 的 loading 状态即组合 `<Spinner size="sm" shade="inherit" />`（Button 内部还带
`aria-hidden` 包裹层），Button 的 parity:css 也已因不再内联 spinner 样式而恢复。导出的 props/DOM 见 README。

## DOM 一致性

```html
<span role="progressbar" aria-label="Loading" class="astryx-spinner" data-size="md" data-shade="default"
      style="width:var(--_spinner-box-size, 20px);height:var(--_spinner-box-size, 20px)">
  <svg width="0" height="0" aria-hidden="true">…track circle…</svg>
  <span aria-hidden="true">…rotor svg + arc circle…</span>
</span>
```

- 4 尺寸：r = 5/7/9/14、stroke-width = 2/3/3/4、盒 = 14/20/24/36px（内联 var 兜底值逐项）✅
- `stroke-dasharray` 精确复刻官方 `π·d·0.375` 浮点值 ✅
- label 分支：外层 wrapper 是主题 target（`data-size`/`data-shade` + 公开变量），
  内层 progressbar 用 `aria-labelledby` 指向 Text 的 id（Vue `useId` 与 React 不同，parity 归一化）✅
- 尺寸/色调 data-* 逐字符反射；`--spinner-*` 公开变量按官方 sizeStyles/shadeStyles 声明 ✅

## 样式映射（逐条照抄官方 `stylex.create` + `sizeStyles` + `shadeStyles` + `trackOpacityStyles` + `spinnerRotorStyles`）

| 官方 key | 要点 |
| --- | --- |
| `themeSpinner` | 主题指示器占据相同网格区域及尺寸 |
| `wrapper` | inline-flex 列 + `gap: var(--spacing-2)` |
| `spinner` | inline-grid / place-items center / 3 个私有 calc 变量 / `flex-shrink: 0` |
| `ring` / `rotor` / `circle` / `arc` / `track` | 逐条声明；`r`、`stroke-width`、`stroke-dasharray` 用 `calc(var(--_spinner-ring-*))` |
| `sm/md/lg/xl` | `--spinner-diameter` / `--spinner-stroke-width` / `--spinner-arc-fraction` |
| `shadeStyles.*` | 4 组 `--spinner-color` / `--spinner-track-color`（含 `currentColor`） |
| `trackOpacityStyles.*` | 1 / 1 / `0.30196078431372547` / `0.3` |
| `spinnerRotorStyles.turn` | will-change + 时长 `calc(var(--_astryx-pre-tempo-duration-slow-min, var(--duration-slow-min)) * 100)` + infinite + linear；reduced-motion `calc(3s * 100)` |
| keyframes | `spinner-rotation`：0% rotate(0deg) → 100% rotate(36000deg)（逐帧照抄） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `useThemeIndicator('spinner')` | 最近的主题可以替换默认环形指示器 | 自定义组件接收 `state="busy"`，外层保留进度语义与大小 |
| i18n 已接线 | `registerEnglishFallback(Spinner.generated)` + `useComponentTranslator()`；兜底文案 = `t('@astryx.spinner.loading')` = "Loading" | 有 Provider 时本地化；无 Provider 时英文回退（DOM 不变） |
| 转子相位 | 复用 `syncRotationPhase` | 多个 Spinner 的旋转相位待浏览器复验 |
| 渲染文本播报 | 共享 `useAnnounceRenderedText` | 独立 Spinner 在后续显示时使用可见文本或本地化名称。隐藏元素、已有 live region 与非 progressbar 角色维持静默。 |
| 内部类 `astryx-spinner__*` | ADR-1 | 不承诺稳定 |

## 未覆盖 / 后续

- 主题指示器渲染、真实读屏及重复播报路径待复验。
