# AGENTS.md — 子代理入场须知（Syntrofic UI / Astryx Vue 3 迁移）

> 本项目是 Astryx Design System（React 19 + StyleX）的 Vue 3 迁移版，目标是**与官方完全一致**。
> Lead（root agent）负责统筹；子代理只在自己的写入范围内施工。

## 必读顺序（动手前）

1. `docs/00-overview.md` — 目标、事实来源、范围
2. `docs/01-architecture.md` — ADR：为什么这样移植（尤其 ADR-1/3/4/5）
3. `docs/02-porting-conventions.md` — **施工契约，逐条遵守**
4. `docs/06-verification.md` — 验收命令与状态定义
5. 你负责组件的官方源码：`.reference/node_modules/@astryxdesign/core/src/<Name>/`

## 环境

使用 Node.js 22+ 与 pnpm 11。若 macOS 上的 Node 因代码签名无法加载 Rolldown，在仓库根目录运行：

```bash
DSH_NODE=/path/to/node bash scripts/setup-node.sh
export PATH="$PWD/.tools/node/bin:$PATH"
```

```bash
pnpm test packages/core/src/components/Text/Text.test.ts
pnpm typecheck
```

- 根依赖已安装（vue 3.5 / vite 8 / vitest 5 / jsdom / typescript **5.9**）。TypeScript 锁定 5.x，**不要**升级到 7（与 vue-tsc 不兼容）。
- 并行开发期间：`vue-tsc` / 全量 `vitest` 可能因**其它代理尚未完成的文件**报错。只对你的文件负责，汇报时注明「非本人范围的既有错误」。

## 硬性约束

- **只改你的写入范围**（任务描述里列出的目录/文件）。共享文件（根 `package.json`、`pnpm-workspace.yaml`、
  `packages/core/src/index.ts`、`docs/04-*`、`docs/05-*`）由 Lead 维护，禁止修改。
- **禁止新增第三方依赖**；需要时向 Lead 申请。
- **禁止猜测视觉**：一切以官方源码 + `theme.css` 为准；令牌必须用 `var(--token)`。
- 不得修改 `.reference/` 下的官方包。
- 不要运行 `pnpm install` / `pnpm add`（Lead 统一管理，同时安装会破坏 lockfile）。

## 完成标准（Definition of Done）

1. `node $PNPM typecheck` 通过。
2. `node $PNPM test -- <Name>` 通过（SSR 冒烟 + 变体）。
3. `node $PNPM parity:css -- <Name>` 无 ❌（⚠️ 需在 parity 文档解释）。
4. `docs/parity/<Name>.md` 已写（模板见契约 §8）。
5. 组件目录含：`<Name>.vue`、`<Name>.types.ts`、`<Name>.test.ts`、`<Name>.fixtures.ts`、`index.ts`、`README.md`。

## 并行施工三大高频坑（来自首批 12 组件实测）

1. **动态值落点**：官方 DOM 若是**内联 `style` 属性**（如 `-webkit-line-clamp`、动态 `width`），Vue 必须同样内联；
   官方若是「StyleX 动态类 + CSS 变量」（如 `aspect-ratio`），才用「内联变量 + 类规则」。先跑 `parity:dom` 看 `@style` 差异再定，别猜。
2. **内部类越界**：内部元素只能用 `astryx-<kebab>__part` / `astryx-<kebab>--modifier`；任何其它 `astryx-*` 类都会被当作稳定契约类比较（首批 95% 假失败来源）。
   根元素只用 `v-bind="themeProps('<kebab>', {...})"`，不要手拼 class / 重复 data 属性。
3. **id / aria 连线**：Vue `useId()` 与 React `useId()` 值不同，L2 会按文档顺序归一化；只需保证 id 存在与 `aria-labelledby/describedby/controls/owns`、`for` 引用关系正确，
   不要在 fixtures 里硬编码 React 的 `_R_0_`。

补充：fixtures 必须可 JSON 序列化（禁止 `xstyle`）；子元素分支用元素 schema（见 docs/02 §7）。

## 汇报格式（返回给 Lead）

```
组件：<Name>（官方 <LOC> 行）
文件：<新增/修改文件列表>
验收：typecheck ✅ / test ✅(N cases) / parity:css ✅ / parity:dom ✅|未跑
偏差：<无 | 逐条：位置/原因/影响>
未覆盖：<无 | 逐条>
```
