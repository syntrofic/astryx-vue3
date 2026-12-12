# Astryx Vue 3

[Meta Astryx](https://github.com/meta/astryx) 设计系统的社区 Vue 3 移植版，原名 Syntrofic UI，与 Meta 无附属关系。包含 Vue 组件、七套主题、模板、文档、源码复制工具及 Lab、Charts、Rich Text 和 Vega 集成。

## 从 GitHub 获取

从 [GitHub Releases](https://github.com/syntrofic/astryx-vue3/releases) 下载同一版本的 `astryx-vue3-vX.Y.Z.tar.gz` 和 `SHA256SUMS`。选择带版本号的构建产物，GitHub 自动生成的 Source code 压缩包只含源码。

- **直接在浏览器使用**　校验、解压后，用静态 HTTP 服务打开 `astryx-vue3/browser.html`。示例包含本地 Vue 运行时、Core、主题和字体，无需安装 npm 包或连接 CDN。
- **接入 Vue 3.5 项目**　解压至项目的 `vendor/`，从项目根目录运行 `node vendor/astryx-vue3/link.mjs`。保留 `@syntrofic/*` 导入路径，不下载同名 npm 包。重建 `node_modules` 后重跑一次。也可直接按相对路径导入 Core。

```vue
<script setup lang="ts">
import {Button, Theme} from '@syntrofic/core';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import '@syntrofic/core/reset.css';
import '@syntrofic/core/styles.css';
import '@syntrofic/theme-neutral/fonts.css';
import '@syntrofic/theme-neutral/theme.css';
</script>

<template>
  <Theme :theme="neutralTheme" mode="system">
    <Button label="保存" variant="primary" />
  </Theme>
</template>
```

[下载、验证和更新](docs/15-github-release.md) · [CLI 与源码复制](packages/cli/README.md) · [按需加载样式](docs/16-on-demand-css.md) · [模板](docs/templates.md)

## 兼容范围

主要对照 [Astryx 0.7.17](https://github.com/meta/astryx/tree/v0.7.17)。新版移入 Core 的 `CommentPin`、`SelectableCardGroup`、`TransferList` 家族，以及拖拽手柄、标签栏边距、时间戳链接、日期范围底部面板和聊天发送图标另按 [0.7.23](https://github.com/meta/astryx/tree/v0.7.23) 核对，保留原 Lab 入口。Vue 用组件插槽、事件和组合函数实现相应行为。React JSX、Hooks 和 StyleX 构建需要迁移，无法直接把 React 代码的包名换成 Vue 包名。

[本轮复核](docs/17-compatibility.md) · [架构](docs/01-architecture.md) · [移植规范](docs/02-porting-conventions.md) · [验证方法](docs/06-verification.md) · [真机清单](docs/14-manual-device-checklist.md)

## 源码开发

维护仓库需要 Node.js 22+ 和 pnpm 11.28.5。开发依赖和官方对照包仅用于开发、构建和验证。发布目标为 GitHub Releases。

```sh
pnpm install --frozen-lockfile
pnpm setup:reference
pnpm release:build
pnpm dev
```

`pnpm check` 运行类型检查、组件和 CLI 单测、CSS 与 SSR DOM 比对。浏览器测试需要先运行 `pnpm exec playwright install`。运行 `pnpm release:github` 在本地生成并验证发布文件。只有版本标签触发 GitHub 发布。

- [packages/core/src/components](packages/core/src/components) 包含组件实现、说明和测试。
- [apps/playground](apps/playground) 提供文档站、主题和模板预览。
- [scripts/parity](scripts/parity) 对比官方 React 与 Vue 渲染结果。

## 许可

移植代码采用 [MIT 许可证](LICENSE)，保留 [Astryx 许可](LICENSES/Astryx-MIT.txt)与[第三方署名](ACKNOWLEDGEMENTS.md)。字体和其他依赖的许可随发行文件提供。
