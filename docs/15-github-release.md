# GitHub Releases 分发与接入

## 下载和校验

在 [GitHub Releases](https://github.com/syntrofic/astryx-vue3/releases) 选择项目所用的渲染器。下面的命令均在包含 `package.json` 的项目根目录执行。使用空的目标目录，避免将新版本解压到旧版本上。自动生成的 Source code 归档仅供查阅源码。

### Vue 3.5

```sh
tag=v0.7.20
base="https://github.com/syntrofic/astryx-vue3/releases/download/$tag"
file="astryx-vue3-$tag.tar.gz"
curl -fL "$base/$file" -o "$file"
curl -fL "$base/SHA256SUMS" -o SHA256SUMS
shasum -a 256 -c SHA256SUMS && mkdir -p vendor && tar -xzf "$file" -C vendor
```

Linux 也可以用 `sha256sum -c SHA256SUMS`。下载页面的 Source code 不含编译结果。归档中包含 13 个模块、CLI、类型声明、主题与字体、Vue 浏览器运行时、许可文件及 `release.json`。

### React 19

原版 CLI 需要 Node.js 22.13.0 或更高版本。此归档用固定的 [Meta Astryx v0.7.23](https://github.com/meta/astryx/tree/3141e144832bf0e10a9ab9ffceb3b5e2dac395d1) 源码构建。保留 `@astryxdesign/*`、JSX、React Hooks、ref、原 CSS 导入和原版 CLI。归档附带常规运行依赖与许可证，应用继续提供 React 19、React DOM、StyleX 等宿主依赖。Rich Text、Vega 等集成所需的宿主依赖和版本见 `release.json` 的 `modules[].peers`。使用 Vega 时请保留 React 和 React DOM 19.2 或更高版本。使用 Rich Text 时，Lexical 0.52 的声明依赖 `Disposable`。若 TypeScript 项目的 `lib` 列表仅含 ES2022 和 DOM，请保留原有条目并加上 `ESNext.Disposable`。

```sh
tag=v0.7.20
base="https://github.com/syntrofic/astryx-vue3/releases/download/$tag"
file="astryx-react-$tag.tar.gz"
curl -fL "$base/$file" -o "$file"
curl -fL "$base/REACT-SHA256SUMS" -o REACT-SHA256SUMS
shasum -a 256 -c REACT-SHA256SUMS && mkdir -p .astryx-vendor && tar -xzf "$file" -C .astryx-vendor
```

归档也包含 `@astryxdesign/build` 的全部六个入口。仅在使用 Astryx 源码编译时需要对应构建工具的宿主依赖，详见 `release.json` 中 build 模块的 `peers`。使用 Vite 源码插件时，项目还要提供适合本机平台的 `lightningcss`，版本范围见同一模块的 `platformDependencies`。使用预编译组件的应用无需这些构建插件。

请使用保留符号链接的解压工具。建议保留 `.astryx-vendor/` 目录名，让原版 CLI 的项目扫描和常规 TypeScript 文件匹配跳过归档中的示例、模板和源码。先将原有 Astryx 模块从项目依赖清单和锁文件中移除，保留宿主依赖，然后在干净的依赖目录上运行以下命令。链接器会拒绝覆盖已有安装，包括同名命令。只读检查会验证所有模块的解析路径。

```sh
node .astryx-vendor/astryx-react/link.mjs
node .astryx-vendor/astryx-react/link.mjs --check
node_modules/.bin/astryx --version
```

两个归档都支持把链接步骤放在项目 CI 安装宿主依赖之后。同一项目的 `@astryxdesign/*` 只能指向一个渲染器。React 应用无需启用 Vue 的 `--astryx` 选项。

## Vue 静态页面

进入 `vendor/astryx-vue3/`，使用任意 HTTP 静态服务器。例如有 Python 3 时可运行以下命令。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

打开 [browser.html](http://127.0.0.1:8080/browser.html)，点击按钮验证计数变化。这个示例只读取本地文件。浏览器的原生模块加载要求通过 HTTP 打开。复制示例时保留 import map、四份样式和相对目录，主题字体由 CSS 相对引用。

## 已有 Vue 项目

项目需要 Vue 3.5 及兼容的构建工具。若 TypeScript 配置匹配整个项目，请在 `exclude` 中加入 `vendor/astryx-vue3`，避免把归档内的源码当作应用文件再次编译。Core 可以直接从 `vendor/astryx-vue3/core/dist/index.js` 导入，样式路径见归档中的 `browser.html`。在已有项目里复用项目自己的 Vue，避免同时加载两份运行时。

如需保留原导入路径、使用扩展模块或 CLI，在项目已有依赖就绪后执行以下命令。

```sh
node vendor/astryx-vue3/link.mjs
# 如需把组件查询指引写入本项目的 AGENTS.md
node vendor/astryx-vue3/cli/bin/syntrofic.mjs init
node vendor/astryx-vue3/cli/bin/syntrofic.mjs doctor
```

如果 Vue 项目使用 `@astryxdesign/*` 路径，请执行 `node vendor/astryx-vue3/link.mjs --astryx`。这会同时链接两个命名空间和 `astryx`、`syntrofic` 两个命令。两个命名空间加载同一个 Vue 模块，`@astryxdesign/core/astryx.css` 对应 `@syntrofic/core/styles.css`。该选项用于 Vue 源码。要保留现有 React 代码，请选择上方独立的 React 归档。

链接脚本仅在当前项目的 `node_modules` 下建立本地入口，不修改项目的依赖清单，不覆盖已有安装。迁移旧项目时先从依赖清单移除原有 `@syntrofic/*` 依赖并按该项目的方式更新依赖，保留 Vue 和使用中的第三方运行时。CI 安装依赖之后也要执行一次链接。Windows 用目录联接。源码复制、主题和模板查询见 [CLI 指南](../packages/cli/README.md)。

Rich Text 需要 Lexical 相关运行时，Vega 需要对应的可视化运行时。精确依赖见归档内 `release.json`。这些扩展由使用它们的项目提供依赖，基础浏览器示例不需要它们。

升级时先在独立目录解压并校验新版，保留旧目录以便回退。整体替换 `vendor/astryx-vue3`，重跑链接并检查应用。不要把新版覆盖解压到旧文件树上，残留的入口可能掩盖兼容问题。

## 维护者发布流程

仓库中的模块均标记为私有，保留的 `publishConfig.exports` 用于生成构建后的本地模块入口。工作流不要求 npm 写权限、令牌或注册表签名密钥。源码开发仍通过 pnpm 安装第三方依赖。

1. 同步根清单及 `packages/*/package.json` 的版本号，检查组件导出与文档。在干净检出中运行下列命令。
2. 推送到 `verify/github-release-*` 分支可以预演构建与校验。预演会生成 Actions 产物，发布步骤只在版本标签上运行。
3. 把已验证的提交合入默认分支，推送指向该提交的新标签 `vX.Y.Z`。工作流要求标签版本等于 Core 版本，所有模块版本一致，标签提交属于默认分支历史。
4. GitHub Actions 的 [GitHub Release](../.github/workflows/github-release.yml) 在只读任务中构建、验证并上传归档。全部检查通过后，单独的写入任务复核标签与 SHA-256，再创建 Release。已发布标签不覆盖。失败时检查任务日志，修复代码后使用新的版本号。

```sh
pnpm install --frozen-lockfile
pnpm setup:reference
pnpm exec playwright install chromium
pnpm check:themes
pnpm release:github
pnpm check
pnpm release:verify --browser
```

上述命令验证 Vue 归档。输出在 `dist/github/`。独立消费验证会解压归档，检查模块导出、类型、CLI、Vue 构建和服务端渲染。`--browser` 另在 Chromium 中加载本地页面并触发交互。

发布工作流还会独立检出固定的上游 Git 提交。在源码构建任务中安装锁定的开发依赖，运行上游构建和打包步骤，再由 `react-pack.mjs` 将 14 个模块及其依赖整理成独立归档。`react-verify.mjs` 从解压结果创建独立 React 应用，验证入口来源、SSR、TypeScript、主题和 CLI。所有发布文件仅通过 GitHub Releases 分发。
