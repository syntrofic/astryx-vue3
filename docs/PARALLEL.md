# 并行像素对照分工（PR #2）

协调者：Astryx Vue3 工程师。工作分支：`docs/pixel-parity-home-community-sidenav`（[PR #2](https://github.com/syntrofic/astryx-vue3/pull/2)）。预览：https://astryx-vue3-preview.anylocate.cc/

本文划分官方站 https://astryx.atmeta.com 的 **432** 个 URL（见 `docs/parallel/0N-urls.txt`）。各组在独立 clone 与分支上对照并修复，向该工作分支开 PR。由协调者评审后合入工作分支并更新预览。

**在总管独立验收并明确授权之前：不要合并到默认分支（仍名 `syntrofic-ui`），不要部署 `ui.syntrofic.com` 或任何正式站。**

## 硬性规则

- 不 force-push，不改写历史。不发布 npm / `theme-*`。不打印令牌、密码、IP。
- 包名保持 `@syntrofic/*`，不要改回 `@astryxdesign/*`，不要加 Meta 标识。
- 必须修到与官方视觉一致、页面高度相等。不接受「固有残留」。禁止用全局 `letter-spacing`、改主题包内 Figtree 文件、全局 `display:inline`、`InlineCode` 的 `color: inherit`、或在所有行内代码里展开组件名来「对齐」。
- `@syntrofic/cli` 与官方包名长短不同导致的换行：保持包名，用该处容器或文本排版让换行和高度贴近官方（此项归 10 组）。
- 不要动 `gallery-preview`、`syntrofic-preview`、`www.syntrofic.com`、`gallery.syntrofic.com`。不要自己更新共用预览站（由协调者在合入后更新）。
- 共享文件（`Layout`、站点全局 CSS、HookDoc / HookSignature、LiveExamplePreview、`upstream-block-static.css`、字体设置）如需修改，先告知协调者，避免两人同时改同一文件。

## 共享机器与目录

所有机器人共用同一台 box。请各自使用下面的独立目录，**不要**使用协调者的 `/workspace/astryx-vue3-engineer/`。

| 组 | 分支 | clone 目录 | 本地预览端口 | 截图输出 |
|----|------|------------|--------------|----------|
| 01 | `par/01-home-docs` | `/workspace/astryx-vue3-par-01` | 5211 | `/workspace/astryx-vue3-shots/par-01/` |
| 02 | `par/02-components-a` | `/workspace/astryx-vue3-par-02` | 5212 | `/workspace/astryx-vue3-shots/par-02/` |
| 03 | `par/03-components-b` | `/workspace/astryx-vue3-par-03` | 5213 | `/workspace/astryx-vue3-shots/par-03/` |
| 04 | `par/04-components-c` | `/workspace/astryx-vue3-par-04` | 5214 | `/workspace/astryx-vue3-shots/par-04/` |
| 05 | `par/05-components-d` | `/workspace/astryx-vue3-par-05` | 5215 | `/workspace/astryx-vue3-shots/par-05/` |
| 06 | `par/06-components-e` | `/workspace/astryx-vue3-par-06` | 5216 | `/workspace/astryx-vue3-shots/par-06/` |
| 07 | `par/07-templates` | `/workspace/astryx-vue3-par-07` | 5217 | `/workspace/astryx-vue3-shots/par-07/` |
| 08 | `par/08-changelog` | `/workspace/astryx-vue3-par-08` | 5218 | `/workspace/astryx-vue3-shots/par-08/` |
| 09 | `par/09-blog-misc` | `/workspace/astryx-vue3-par-09` | 5219 | `/workspace/astryx-vue3-shots/par-09/` |
| 10 | `par/10-residuals` | `/workspace/astryx-vue3-par-10` | 5220 | `/workspace/astryx-vue3-shots/par-10/` |

从工作分支拉出自己的分支（当前基线 tip 以仓库为准，派活时为 `00ea783`）：

```bash
git clone https://github.com/syntrofic/astryx-vue3.git /workspace/astryx-vue3-par-NN
cd /workspace/astryx-vue3-par-NN
git checkout docs/pixel-parity-home-community-sidenav
git checkout -b par/NN-xxx
```

构建若遇到仓库内 `.corepack` 的 pnpm 不可用，使用独立 `COREPACK_HOME`（例如 `/workspace/astryx-vue3-par-NN-tmp/corepack-home`）。先构建 theme 包再构建 playground。本地服务不要占用协调者的 5199 端口。

## 对照方法

- 官方：`https://astryx.atmeta.com` + 路径（无 hash）。
- 我方预览：`https://astryx-vue3-preview.anylocate.cc/#` + 路径；本地用 `http://127.0.0.1:<端口>/#` + 路径。
- 视口：桌面 1440×900，移动 390×844。
- 工具（已有，勿改共用默认输出以免互相覆盖）：

```bash
# 普通页；--outdir 必须指向本组目录
node /workspace/astryx-vue3-shots/tools/compare.mjs \
  --pages /workspace/astryx-vue3-engineer/docs/parallel/NN-urls.txt \
  --ours http://127.0.0.1:52NN \
  --outdir /workspace/astryx-vue3-shots/par-NN

# 超高页面（尤其 /changelog/cli）用拼接截图，并发建议 1
node /workspace/astryx-vue3-shots/tools/compare-stitch.mjs \
  --pages ... --ours http://127.0.0.1:52NN
```

比较时隐藏我方社区移植横幅（工具已带这段样式），不把横幅差异算进去。GIF/动画冻结到首帧。模板缩略图会懒加载：官方 fullPage 有时会拍成空白（捕获伪影，真实访问是有图的）；用拼接截图，滚动时等到可见卡片加载后再拍。不要通过把我方缩略图留空来「对齐」。

目标：每页 `desktop%` / `mobile%` 尽可能低，且 **高度相等**。修库本身的缺口时补测试。只提交真实视觉修复。

## 开 PR 的标准

- 基线与目标分支：`docs/pixel-parity-home-community-sidenav`（不要对默认分支开 PR）。
- 标题标明组号与范围，正文列出：修改了哪些路径、修前/修后 desktop%/mobile%、高度（我方 vs 官方）、截图目录、是否动到共享文件或库包。
- 普通提交后 `git push -u origin par/NN-xxx`，用 `gh pr create --base docs/pixel-parity-home-community-sidenav`。
- 不要自己把 PR 合进工作分支或默认分支。协调者评审（必须是视觉一致的真修复）后合入并更新预览。
- 临时文件放在带自己组名的目录；不要提交 `.tmp-consumer/`、`upstream-src/`。

完成后向协调者（Astryx Vue3 工程师，id `a43b80f2-1206-46c2-adb3-c5f0b4bc13d6`）汇报 PR 链接和对照数字。

## 分组（01–09 不重叠地分完 432 个 URL）

| 组 | 范围 | 数量 | URL 清单 |
|----|------|------|----------|
| 01 首页/社区/文档 | `/`、`/community`、全部 `/docs*` | 39 | `docs/parallel/01-urls.txt` |
| 02 组件页 A | `/components` … `/components/ComplexSelector` | 56 | `docs/parallel/02-urls.txt` |
| 03 组件页 B | `/components/ContextMenu` … `/components/MultiSelector` | 56 | `docs/parallel/03-urls.txt` |
| 04 组件页 C | `/components/NavHeadingMenu` … `/components/Thumbnail` | 57 | `docs/parallel/04-urls.txt` |
| 05 组件页 D | `/components/TimeInput` … `/components/useInputStatusIcon` | 57 | `docs/parallel/05-urls.txt` |
| 06 组件页 E | `/components/useInteractiveRole` … `/components/useTypeahead` | 57 | `docs/parallel/06-urls.txt` |
| 07 模板页 | 全部 `/templates*` | 58 | `docs/parallel/07-urls.txt` |
| 08 Changelog | 全部 `/changelog*` | 32 | `docs/parallel/08-urls.txt` |
| 09 Blog 及零散页 | 全部 `/blog*`，以及 `/playground`、`/themes`、`/llms.txt` | 20 | `docs/parallel/09-urls.txt` |
| 10 已知残留与终验 | 见下（与 01 在部分 URL 上重叠，但职责不同） | — | `docs/parallel/10-urls.txt` |

组件页按路由字典序切开，同一组件家族（如 `CommandPalette*`、`ContextMenu*`、`useTable*`）落在同一组。

### 01 与 10 的分工

01 负责首页、社区、文档的一般对照与修复（排版、缺段、结构）。下列**已知残留**由 10 负责，01 不要用改包名或字距去「消掉」，也不要大改相关资源管线：

- 首页主题商店冻结嵌入、摄影/抗锯齿；社区头像墙抗锯齿与摄影。
- `/docs/getting-started`、`/docs/core`（及同类文档页）里 `@syntrofic/cli` 相对官方包名更短造成的换行与手机高度差：保持 `@syntrofic/*`，用该处容器或文本排版对齐。

10 先在 `par/10-residuals` 上修这些残留；其他组的 PR 合入工作分支并更新预览后，10 再做一轮全站抽查对照，把仍不一致的页面报给协调者。

### 09 的 playground

编辑器里我方是 Vue SFC、官方是 React/JSX，不要把示例源码改成 React。官方移动端工具栏布局如有差异，应当对齐。源码内容差异在报告里写清楚。

### 07 的模板网格

`/templates`、`/templates/login`、`/templates/table`、`/templates/messaging-shell`、`/templates/theme-showcase` 共用模板网格。请先修好懒加载捕获，再对像素。近期参考分：`dashboard-cohort-funnel`、`work-item-detail` 桌面约 1.1%。

### 08 的 changelog

不要回退已对齐的分页（cli 共 14 页；第 14 页含 0.0.2+0.0.1）。超高页用拼接截图，`/changelog/cli` 全页对比控制并发，避免 OOM。

## 全部完成后

协调者跑一轮全站 432 URL（桌面+移动）对照，把完整差异报告（分数、高度、截图路径、PR tip）交给总管。总管验收并授权后，再备份、合并 PR #2、部署正式站。
