# AlertDialog 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/AlertDialog/AlertDialog.tsx`（364 行）+ `useAlertMotion.ts`（313）+ `index.ts` + `AlertDialog.doc.mjs`
- Vue 实现：`packages/core/src/components/AlertDialog/`（`AlertDialog.vue` / `.types.ts` / `.fixtures.ts` / `.test.ts` / `index.ts` / `README.md`）
- 现有 DOM、样式及行为结果来自下列快照。新增触摸运动待浏览器复验。
- 覆盖：fixtures 9 条：default / cancelLabel / actionVariant=secondary / isActionLoading / width 字符串 / width 数字 / inline / className / data-testid

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs AlertDialog`：**fixtures ✅ 9 / ❌ 0**
- `node scripts/parity/parity-css.mjs AlertDialog`：**keys 4 · ✅ 4 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
- `node_modules/.bin/vitest run packages/core/src/components/AlertDialog`：**11/11 ✅**
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 组合 `Dialog`（purpose="form"）+ role=alertdialog；inline 路径 role=group | 同左（Dialog 组合 + `:role`） | ✅ |
| `aria-labelledby` / `aria-describedby` 指向内部 h2 / span | 同左（`useLayerId` 生成 React 同形 id，L2 归一化后一致） | ✅ |
| 初始焦点钉在 Cancel（`data-autofocus`，耐久于 footer 顺序变化） | 同左：Cancel Button 带 `data-autofocus="true"`，Dialog 打开后聚焦 | ✅ |
| Escape = cancel；遮罩点击不关闭（purpose=form） | 同左（Dialog 关闭栈 + 遮罩规则） | ✅ |
| action 点击不自动关闭（由调用方 onOpenChange 决定） | 同左（`@click` 只调 `onAction`） | ✅ |
| 小屏（≤640px）动作按钮上下堆叠、动作在上、Cancel 在下 | 同左（`useMediaQuery('(max-width: 640px)')`；SSR false） | ✅ |
| 紧凑窗口和粗主指针默认宽 320，否则 400，显式 width 优先 | 共享 `useTouchPresentation` 读取主题定义的紧凑窗口 | 源码已接入 |
| 触摸入场缩放至原尺寸，退场淡出，保留模态直到退出结束 | 面板和遮罩用共享动画器，退出期间持有输入并忽略取消请求，重开接续呈现状态 | 待浏览器复验 |
| 触摸和触控笔的动作组按压，默认取消文案随语言变化 | 共享动作组跟踪器和组件翻译器 | 源码已接入 |

## 内部 DOM 复刻说明

Vue 版使用 `Layout`、`LayoutContent`、`LayoutFooter`、`Stack` 和 `Button`。下方是历史 DOM 对照中的结构：

```
<dialog role=alertdialog aria-labelledby aria-describedby class="astryx-dialog astryx-alert-dialog">
  <div class="astryx-dialog__inner">
    <div class="astryx-layout" data-height="fill">
      <div class="x-default-marker …">                ← 官方 stylex.defaultMarker 类名（L2 稳定类比较需要）
        <div class="…">                                 ← Layout middle row
          <div class="…">                               ← Layout content stack item
            <div class="astryx-layout-content" data-container="dialog"> h2 + span
        <div class="astryx-layout-footer" data-container="dialog"> Stack(cancel, action)
```

> `x-default-marker` 对应官方 StyleX `defaultMarker`。布局声明由共享 Layout 样式提供。

`useImperativeAlertDialog` 的 `show(options)` 替换选项，`hide()` 关闭并保留已渲染的 AlertDialog。

## 浏览器待复验

- 触摸入场和退场的首帧、触控笔滑选、退出途中重开时的焦点归还，以及 Reduced Motion。
- Dialog 提供的模态播报和层出口在跨文档环境中的行为。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：1/9 ❌ `inline` 官方 400×128 vs Vue 400×112。

**根因**：官方 `AlertDialog` 用 `<Layout content={<LayoutContent>…} footer={<LayoutFooter>…} />`，
由 Layout 的 **container block-bleed** 机制把 dialog 的 16px padding 换成 Layout 外层负 margin +
`height: calc(100% + padding)`（内容 64+64、负 margin 32、内层 padding 32 加起来恰为 128）。
Vue 版此前手写复刻了 Layout 的 DOM 骨架（`.astryx-layout` + 内部 marker 类），但没接上
block-bleed / LayoutContent / LayoutFooter 的 padding 链路 → LayoutContent 无 padding（64→48）、
footer 无 padding（64→32），整体少 16px。

**修法**：`AlertDialog.vue` 改为直接组合已移植的 `<Layout>` / `<LayoutContent>` / `<LayoutFooter>`
（与官方同构，Layout 的 block-bleed 与容器 padding 机制自动生效）。消费点显式补
`data-container="dialog"`：官方 LayoutContent/LayoutFooter 会从 Dialog 的 container context 输出该属性，
我们的 Layout 组件尚未输出（已在 §未覆盖 登记为上游待补）。

**修复后**：9/9 ✅、最大差异率 0.000%；`parity:dom` 9/9 ✅。

## props API 差异（审计残留说明）

- **`useImperativeAlertDialog` 调用签名差异 = 审计归一化盲区（非真实偏差）**：
  审计 `callSignatures` 报告它与官方不同，但逐项 probe（`vueTypeEquivalent`）
  证实差异片段全部类型等价：返回值 `isOpen: ComputedRef<boolean>` /
  `element: ComputedRef<VNode | null>` 是上游 React 渲染值在 Vue 响应式体系下的
  既定投影（审计不展开 `ComputedRef`）；`show(options)` 的 options 与官方逐字段一致，
  调用方 `ref` 经 options 透传合并（与官方 `useMergedRefs` 行为相同）。
  审计脚本不可改，差异在此登记为已核实适配。
- **`onOpenChange` 必填→可选**：官方为必填回调；Vue 版放宽为可选 prop
  （监听器/`v-model` 是 Vue 惯用路径），审计规则允许「必填→可选」单向放宽。
- `title` / `description` / `footer` 等内容字段为 `VNodeChild`（官方 `ReactNode`）；
  事件回调参数为原生 DOM 事件（官方 React 合成事件）——渲染器适配，不可消除。
