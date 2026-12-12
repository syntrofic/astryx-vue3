# InfoTip — 信息图标帮助按钮

- 官方来源：`src/InfoTip/InfoTip.tsx`（224 行）
- Vue 实现：`packages/core/src/components/InfoTip/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `content`（ReactNode） | `content` prop或 `content` 具名插槽（共享 Tooltip 控制器） |
| `label` | 同名 prop（缺省 `t('@astryx.infoTip.label')` = `"More information"`，`InfoTip.generated` 英文回退） |
| `size` | 同名 prop（IconSize：xsm/sm/md/lg，默认 sm） |
| `className` / `xstyle` / `style` | 同名 props / 原生 class / style |
| `ref`（按钮） | `defineExpose({el, button})` |

无 `emits`。行为：hover/焦点预览 → 点击/轻点/Enter/Space 钉住 → 再次触发、
Escape、外部按下、焦点离开关闭（Escape 由 Tooltip 的共享关闭栈处理）。

在 0.7.23 中，`aria-describedby` 从首次渲染起就能找到提示内容。`aria-controls` 仅在提示显示时指向浮层容器。
`aria-expanded` 表示是否钉住提示，仅悬停预览时仍为 `false`。

## 示例

```vue
<InfoTip content="Editors can change this field; viewers cannot." />
<InfoTip content="30-day rolling average." label="About this metric" size="md" />
```

## 已登记偏差

- i18n 已接线：`registerEnglishFallback(InfoTip.generated)` + `useComponentTranslator()`；默认 `label` = `t('@astryx.infoTip.label')`。
- Vue 按钮在原生事件上阻断 click 冒泡，避免激活父级可点击区域。
- 官方按钮没有 Astryx 稳定类（无 `themeProps` 目标），Vue 版同样只用内部 BEM 类
  `astryx-info-tip__trigger`（docs/02 §3.1 的官方现状例外）。

parity：CSS ✅ / DOM ✅（4 fixtures）。
