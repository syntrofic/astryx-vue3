# Selector Option

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Selector · 官方源码 `Selector`（4228 行）

Helper component for custom item rendering inside an Selector renderOption prop.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` | ✅ | `` | Primary label text for the item. |
| `icon` | `ReactNode \| IconType` |  | `` | Icon displayed before the label; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `description` | `ReactNode` |  | `` | Secondary description text displayed below the label. |
| `layout` | `'stacked' \| 'inline'` |  | `'stacked'` | How the label and description sit together. 'stacked' puts the description on its own line; 'inline' keeps both on one line so the row fits a fixed-height host. Inside a Selector trigger the trigger's padding sizes itself to whichever layout you pick, so both land on the 4px rhythm; an InputGroup pins the row height and forces 'inline'. |
| `endContent` | `ReactNode` |  | `` | Additional content rendered after the label and description. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。