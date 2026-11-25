# `@syntrofic/core/theme` — 主题引擎（Vue 3 移植）

官方来源：`@astryxdesign/core@0.7.17` 的 `src/theme/`（`Theme.tsx`、`defineTheme.ts`、
`useTheme.ts`、`tokens.ts`、`generateThemeRules.ts` 等）。本目录是**逐项对齐后的裁剪版**，
未移植项统一登记在 [`docs/parity/Theme.md`](../../../../docs/parity/Theme.md)。

## 1. 目录结构

| 文件 | 角色 |
| --- | --- |
| `Theme.vue` / `Theme.types.ts` | Provider 组件：输出 `data-astryx-theme` / `data-theme` / `color-scheme`，注入未构建主题 CSS，根 Theme 同步 `<html>` |
| `MediaTheme.vue` / `MediaTheme.types.ts` | 反色表面 Provider：输出 `data-astryx-media="dark"\|"light"` |
| `defineTheme.ts` | 纯函数：`name`/`extends`/`tokens`/`localTokens`/`components`/`palette`/`onDark`/`onLight` |
| `tokens.ts` | `tokenVar` / `tokenVars` / `resolveThemeTokens` / `resolveThemeToken`（服务端安全） |
| `tokenValues.ts` / `tokenReferences.ts` / `color.ts` | `light-dark()` 拆边、`var()` 引用图解析、`color-mix()` 求值 |
| `tokenDefaults.ts` / `tokens.stylex.ts` / `domainTokenDefaults.ts` | 官方令牌默认值（逐字复制，含 core/domain 令牌） |
| `generateThemeRules.ts` | 主题 CSS 编译器（运行时注入与测试共用） |
| `compileThemeFamily.ts` | 主题族编译器，将多份主题定义合并成带作用域的 CSS、ESM、类型和收据 |
| `useTheme.ts` | `useTheme` / `useThemeName` / `useThemeDefinition` + 上下文 key |
| `themeRegistry.ts` | 按主题名的 SSR 安全注册表 |
| `themeInjection.ts` | 模块级 `<style>` 注入表（跨 Theme 实例共享） |
| `mergeComponents.ts` / `onMediaTokens.ts` / `derivedVarRegistry.ts` 等 | defineTheme / 生成器依赖的纯数据与合并工具 |

## 2. 与 vendor 主题 CSS 的分工（重要）

主题相关 CSS 有**两个来源**，职责不同：

1. **`@syntrofic/theme-<slug>` 的 `theme.css`（逐字节 vendor，官方 `astryx theme build` 产物）**
   - 提供**已构建主题**的完整令牌覆盖 + 组件覆盖 + prose 默认值 + on-media 表面规则；
   - 选择器是 `@scope ([data-astryx-theme="<slug>"]) to ([data-astryx-theme])`；
   - 因此 `<Theme theme={...}>` 的容器**必须**输出 `data-astryx-theme="<slug>"`（本实现已对齐）。
   - 使用已构建主题时**不要**再调用 `defineTheme`：传入一个 `{name: '<slug>', __built: true, tokens: {}}`
     的对象即可（`__built` 让 Theme 跳过运行时样式注入，属性照常输出）。
2. **`defineTheme()` + `Theme.vue` 运行时注入**
   - 仅用于官方同款场景：**运行时自定义/编辑主题**（品牌色、主题编辑器、原型）；
   - 注入两张 `<style>`：prose → `@layer reset`、组件与令牌 → `@layer astryx-theme`，
     属性 `data-astryx-theme-prose` / `data-astryx-theme` / `data-astryx-id` 与官方一致；
   - JS 侧 `resolveThemeTokens` / `useTheme` 读取令牌值时，**不依赖**样式表是否已加载。

**默认令牌（`:root` 上的 `--color-*` 等）**不在本模块产出：与官方一样，
由 core 的基础样式表（vendor 的 `astryx.css`）声明；`tokens.stylex.ts` 里的默认值只作为
JS 侧取值事实来源。所以页面必须导入 `reset.css` + `@syntrofic/core/styles.css`
（含默认令牌）+ 目标主题的 `theme.css`，再使用 `<Theme>`。

## 3. 用法

```vue
<script setup lang="ts">
import {Theme, defineTheme} from '@syntrofic/core/theme';

const ocean = defineTheme({
  name: 'ocean',
  tokens: {
    '--color-accent': ['#0077B6', '#48CAE4'],
    '--radius-container': '16px',
  },
});
</script>

<template>
  <Theme :theme="ocean" mode="dark">
    <slot />
  </Theme>
</template>
```

已构建主题（vendor CSS）：

```vue
<script setup lang="ts">
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {themeName} from '@syntrofic/theme-neutral';
import '@syntrofic/theme-neutral/theme.css';

// 官方主题包的 built 对象在 Vue 侧只需要名字与 __built 标记：
// 令牌与组件覆盖都在 theme.css 中。
const neutral: DefinedTheme = {name: themeName, __built: true, tokens: {}};
</script>

<template>
  <Theme :theme="neutral" mode="system"><slot /></Theme>
</template>
```

读取令牌（canvas / SVG / 图表等非 CSS 消费者）：

```ts
import {useTheme} from '@syntrofic/core/theme';

const theme = useTheme();
theme.name;  // 'ocean' | 'default'
theme.mode;  // 'light' | 'dark'（system 已解析）
theme.token('--color-accent');
theme.tokens;
```

## 4. 行为要点

主题族使用 `defineTheme({extends: …})` 连接成员。命令在根主题所在目录写出一份 CSS、一份带 `__built` 描述符的 ESM、两份类型声明和一份收据。

```sh
pnpm theme:compile --family --family-key ocean-family themes/ocean.ts themes/ocean-calm.ts
```

为同一组路径加上 `--check` 可比较当前产物。每个文件导出一个命名的 `defineTheme()` 结果，主题族包含一个选中的根。加载生成的 CSS 后，用生成的主题描述符设置 Theme，或切换 `data-astryx-theme`。如果一个成员新增 Vue 图标或指示器，可用 `--registry 'ocean=./icons.js#oceanRegistry'` 提供已编译的 ESM 绑定。该绑定提供相应的 `icons`、`componentIcons` 或 `indicators` 等已解析字段。与选中父主题共用的注册表自动继承。

- **根 / 嵌套 Theme**：第一个（没有父 Theme 的）Theme 会把 `data-theme`、`data-astryx-theme`、
  `data-astryx-scheme` 同步到 `<html>`，卸载时清理；嵌套 Theme 只作用于子树。
- **模式**：`mode="light" | "dark"` 时容器输出 `data-theme` 与 `color-scheme`；
  `mode="system"` 不输出 `data-theme`，并在强制模式的父 Theme 下声明 `color-scheme: light dark`。
  `light-dark()` 令牌依赖 `color-scheme`，这是主题切换的关键输出面。
- **SSR**：setup/渲染阶段不访问 `document`；SSR 只渲染容器元素，样式注入与 `<html>` 同步都在
  `onMounted` 之后（与官方 `useInsertionEffect`/layout effect 的客户端语义一致）。
- **非主题值**：`theme` 传入字符串（例如误写 `theme="dark"`）时应用「无主题」，子树沿用外层主题
  或默认令牌，同时照常应用本组件的 `mode`；开发期 `console.warn`（每类值一次）。

## 5. 测试

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
node_modules/.bin/vitest run theme
node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json
```

- `tokens.test.ts`：默认令牌 light/dark、`var()` 链、`color-mix()`、主题覆盖、状态角色别名、localTokens。
- `defineTheme.test.ts`：元组/字符串、`extends` 令牌与组件合并、localTokens 契约、裁剪字段报错、palette。
- `generateThemeRules.test.ts`：`@scope`/`:scope` 精确文本、prose 精确文本、组件选择器、伪类/按压、
  derived var 与容器 padding、`@dark` 三种模式分支。
- `Theme.test.ts`：SSR 输出面（属性/类/无 `<style>`）、嵌套、`useTheme` SSR 读取、客户端样式注入与清理、
  `<html>` 根同步、mode 切换响应性、无 Provider 时按注册表 + `<html>` 回退。
- `useTheme.test.ts`：SSR 无 Provider 渲染、客户端 `<html data-theme>` 回退，以及一条针对性回归——
  此前 `useRootAttrsVersion` 在 setup 里以 `flush: 'sync'` 创建 watcher；Vue 会把 SSR-setup 标志置位期间
  创建的 sync watcher 路由进 `useSSRContext()`，而该标志在 SSR 中断（组件 setup 抛错）后不会复位，
  导致同进程后续**客户端**挂载以 `TypeError: __watcherHandles` 崩溃。修复后 watcher 只在 `onMounted`
  内按默认 flush 创建（SSR 不产生任何订阅，与官方「server 读 null、不订阅」一致），
  回归用例验证 SSR 中断后的客户端挂载不再放大故障。

未覆盖 / 裁剪项见 `docs/parity/Theme.md`。
