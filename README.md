# Astryx Vue 3

[Meta Astryx](https://github.com/meta/astryx) 设计系统的社区 Vue 3 移植版，原名 Syntrofic UI，与 Meta 无附属关系。包含 Vue 组件、七套主题、模板、文档、源码复制工具及 Lab、Charts、Rich Text 和 Vega 集成。

## 从 GitHub 获取

[GitHub Releases](https://github.com/syntrofic/astryx-vue3/releases) 直接提供两种独立归档。下载同一版的归档和校验清单，按[接入指南](docs/15-github-release.md)校验并解压到项目的 `vendor/`。项目无需从 npm 安装 Astryx。

| 使用场景 | 构建归档与校验清单 | 在项目根目录执行 |
| --- | --- | --- |
| Vue 3.5 使用 `@syntrofic/*` | `astryx-vue3-vX.Y.Z.tar.gz` 和 `SHA256SUMS` | `node vendor/astryx-vue3/link.mjs` |
| Vue 3.5 同时使用 `@astryxdesign/*` 路径 | 同一份 Vue 归档 | `node vendor/astryx-vue3/link.mjs --astryx` |
| 现有 React 19 项目保留 JSX、Hooks 和 `@astryxdesign/*` | `astryx-react-vX.Y.Z.tar.gz` 和 `REACT-SHA256SUMS` | `node vendor/astryx-react/link.mjs` |

Vue 与 React 各自使用项目已有的运行时。只在一个项目中为 `@astryxdesign/*` 选用一种实现。链接器会保护已有安装。重建 `node_modules` 后需重跑链接命令。

纯静态示例可以用 HTTP 服务打开 Vue 归档中的 `browser.html`。它自带 Vue、Core、主题与字体，无需包管理器或 CDN。

## Vue 示例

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

基准是 [Meta Astryx v0.7.23](https://github.com/meta/astryx/tree/v0.7.23)。Vue 版以插槽、组件事件、模板引用和组合函数适配 React 的渲染约定。已有 React 应用应使用独立的 React 归档，它从固定的上游提交构建，保留原组件、类型、样式和 CLI。Vue 主包不依赖 React。两个归档的发布版本号与上游独立。

[本轮复核](docs/17-compatibility.md) · [架构](docs/01-architecture.md) · [移植规范](docs/02-porting-conventions.md) · [验证方法](docs/06-verification.md) · [真机清单](docs/14-manual-device-checklist.md)

## 源码开发

维护仓库需要 Node.js 22+ 和 pnpm 11.28.5。开发依赖和官方对照包仅用于开发、构建和验证。发布目标为 GitHub Releases。

```sh
pnpm install --frozen-lockfile
pnpm setup:reference
pnpm release:build
pnpm dev
```

`pnpm check` 运行类型检查、组件和 CLI 单测、CSS 与 SSR DOM 比对。浏览器测试需要先运行 `pnpm exec playwright install`。运行 `pnpm release:github` 在本地生成并验证 Vue 发布文件。只有版本标签触发 GitHub 发布。

- [packages/core/src/components](packages/core/src/components) 包含组件实现、说明和测试。
- [apps/playground](apps/playground) 提供文档站、主题和模板预览。
- [scripts/parity](scripts/parity) 对比官方 React 与 Vue 渲染结果。

## 许可

移植代码采用 [MIT 许可证](LICENSE)，保留 [Astryx 许可](LICENSES/Astryx-MIT.txt)与[第三方署名](ACKNOWLEDGEMENTS.md)。字体和其他依赖的许可随发行文件提供。
