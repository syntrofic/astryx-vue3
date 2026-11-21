# Syntrofic UI

自有 Vue 3 + TypeScript 组件库。默认主题使用莫兰迪色、独立圆角色块与扁平表面。确认弹窗采用紧凑布局。逐项验收依据以思源的设计规范和对标计划为准。

## 官网

[Syntrofic UI](https://ui.syntrofic.com/) 提供 Vue 和 Native 组件目录、交互示例、接入文档、主题实验室和应用模板。源码位于 `site/`，静态产物生成到 `dist-site/`。

```sh
pnpm dev:site
pnpm build:site
pnpm preview:site
```

[Contabo 发布与回滚](site/deploy/README.md)

## 本地工作台

```sh
pnpm install --frozen-lockfile
pnpm dev
```

用项目列表试排序、跨页选中、分类筛选、归档和恢复。查找和分类字段之间共用一条移动的焦点框。页面操作使用示例数据。

「组件验收」提供每个组件的独立预览网址。截图按固定编号归档，接入契约见下列文档。[思源截图与验收](https://kb.syntrofic.com/?id=20261120170405-zcmv5nc) · [Web 基础组件](docs/web-foundation.md) · [Web 导航与集合](docs/web-navigation.md) · [Web 输入与日期](docs/web-date-fields.md) · [Web 浮层与反馈](docs/web-overlay-feedback.md) · [Web 颜色与 Vue 辅助入口](docs/web-color-rac.md)

## 组件包

```vue
<script setup lang="ts">
import { SButton, SDialog } from '@syntrofic/ui'
import '@syntrofic/ui/style.css'
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <SButton @click="open = true">归档项目</SButton>
  <SDialog v-model:open="open" title="归档项目？" description="项目归档后可恢复。">
    <template #footer="{ close }">
      <SButton size="sm" variant="secondary" autofocus @click="close">取消</SButton>
      <SButton size="sm" variant="danger" @click="close">确认归档</SButton>
    </template>
  </SDialog>
</template>
```

`STable` 通过 `rowKey` 保留行身份，`v-model:selected` 跨页保留选择。传入 `rowCount` 表示数据已在服务端分页，`sortMode="manual"` 将排序交给调用方。列支持值函数、排序比较器、行标题和自定义单元格插槽。

`SSelect` 支持字符串单选、数组多选与分组。用 `SFocusGroup` 包裹相邻字段以启用统一焦点框。用 `data-sy-theme="light"` 或 `data-sy-theme="dark"` 配置区域主题。

原生组件使用独立的 `@syntrofic/ui-native` 包。示例应用包含 088–130 的验收页面。[Native 基础组件](docs/native-foundation.md) · [Native 表单与选择控件](docs/native-forms.md) · [Native 导航与内容组件](docs/native-content.md) · [Native 浮层与通知](docs/native-overlays.md) · [Native 材质与背景](docs/native-materials.md)

Web Pro 首批反馈组件对应验收编号 131–133。[Web Pro 反馈组件](docs/web-pro-feedback.md)

## 验证

```sh
pnpm typecheck
pnpm build
pnpm check:ssr
pnpm build:preview
pnpm check:catalog
pnpm exec playwright install chromium firefox webkit
pnpm test
pnpm check:nuxt
pnpm check:native
```

可通过 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定本机 Chromium 路径。

`check:nuxt` 从打包产物创建独立消费应用并测试生产模式下的服务端 HTML 和浏览器接管。首次执行会安装固定版本的 Nuxt。

## 对标进度

`catalog/parity.json` 固定 2026-11-20 的对标基线，记录 230 项四套平台组件、18 个额外发行入口、平台与模板能力、57 个 Agent UI 条目以及 34 类旧版积木。`catalog/implementation.json` 记录实现入口、评审路径和差距。只有通过对应验收的条目才能标为完成。

[视觉与动效规范](https://kb.syntrofic.com/?id=20261120151827-bltwp9o) · [分阶段实施与验收计划](https://kb.syntrofic.com/?id=20261120144950-pbwwxry)

[贡献指南](CONTRIBUTING.md) · [路线图与展示](docs/community-and-roadmap.md) · [生产力工作台接入](docs/productivity-workspace.md)
