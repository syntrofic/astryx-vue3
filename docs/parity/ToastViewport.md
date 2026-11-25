# ToastViewport 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Toast/ToastViewport.tsx`（1089 行，含
  ToastRow / host / 堆栈 / 播报 / F6 / 焦点交接）+ `src/Layer/toastHost.tsx`（242 行）
  + `ToastViewport.generated`（i18n 英文 `Notifications`）
- Vue 实现：`packages/core/src/components/Toast/`（`ToastViewport.vue`、
  `ToastViewportHost.vue`、`ToastStack.vue`、`ToastRow.vue`、`toastStore.ts`）
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（已登记偏差见下）
- 覆盖：fixtures 4 条（SSR 可比的两种宿主形态：顶层 outlet 占位 / 就地视口）；
  vitest 覆盖队列、uniqueID overwrite/ignore、role=region+aria-label、popover、
  live region（role=status/alert）、F6、焦点交接、dismiss
- 已登记偏差：
1. **LayerProvider 视口**：LayerProvider 使用 Toast 注册表自动挂载视口。显式视口也可以
   读取 LayerProvider 注入的 toast 与 inset 配置。
2. **模态出口**：顶层宿主跟随其文档中最新的模态出口，在新顶层元素进入时重新提升，
   保留当前焦点。播报按视口实际所在的模态路由。F6 和退场焦点归还从视口自己的文档读取，
   卡片计时在该文档窗口失焦时暂停。
  3. **popover 能力探测**：官方无条件 `popover="manual"` + `showPopover()`；Vue 版仅在
     运行时存在 `showPopover` 时才写 popover 属性（jsdom / 老浏览器有
     `[popover]{display:none}` UA 规则但无 API，无条件写会永久隐藏视口）。真实浏览器
     与官方一致（顶层提升 + showPopover）。
  4. **`layerTextReset` / `layerStructureReset`**：官方视口根应用两者；Vue 版把声明原样
     内联进 `.astryx-toast__viewport`（`--step-connector-gap: initial`、
     `--_astryx-text-overflow-wrap: initial`、文字基线重置），parity:css 由
     `importedStyleModules`（Layer.json）容忍。
  5. **`LayerContentBoundary` / `layerClickBoundary`**：Vue 无等价上下文/React 树截断，
     仅保留 `data-astryx-layer-root` 标记（其它 Layer 消费方同此约定）。
  6. **i18n**：已接线。`ToastViewportHost` 模块级 `registerEnglishFallback(ToastViewport.generated)`
     + `useComponentTranslator()`，`aria-label` = `props.label ?? t('@astryx.toast.viewport')`
     = `Notifications`；`ToastViewport` 不再传硬编码文案，`useToast()` 兜底视口走同一条解析
     （无 Provider → 英文）。
  7. **批量语义**：官方用 `toastsRef`/`renderedToastsRef`/`pendingEntriesRef` 处理并发渲染
     的同一 handler 内多 toast 时序；Vue 的 ref 同步更新，实现用最新列表直接判断，
     对外行为等价（包含「批内被 repeat 替换的 toast 仍能被同批 dismiss 找到」的
     `replaced` 映射）。
- 未覆盖/后续：
  - 客户端 DOM 的逐节点 parity（SSR 无 toast，视口行/堆栈只存在于客户端）：由 vitest
    行为用例覆盖；如需截图级验证可后续接入 parity:visual；
  - 多模态 modal outlet 重挂载、真实过渡动画时序（jsdom 不运行 CSS transition，单测里
    手动派发 `transitionend` 驱动退场完成）。
