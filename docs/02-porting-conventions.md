# 移植契约（Porting Conventions）—— 所有子代理必须遵守

> 先读 [01-architecture.md](01-architecture.md)。本文是**施工规范 + 验收标准**，与官方源码冲突时以官方为准，并在 `docs/parity/<Name>.md` 登记。

> 事件绑定铁律：Vue 事件绑定禁止写 `:on-change` 这类 kebab event-prop：emit 只查找 `onChange`；内部模板统一写 `@change` 或 React 兼容的精确 camel `:onChange`。

## 0. 环境

```bash
# 第一步：使用仓库内 ad-hoc 重签的 node（DSH 原版 node 的 hardened runtime 会拒绝
# 加载 pnpm 安装的原生模块 rolldown，导致 vite/vitest 启动失败）。
# 若 .tools/node 不存在：bash scripts/setup-node.sh
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
export PNPM=/Users/fengyuchen/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs
# 运行 pnpm：node $PNPM <args>；测试：node_modules/.bin/vitest run <file>
```

- 工作区根：`/Users/fengyuchen/Desktop/syntrofic-ui`
- 官方参考源码：`.reference/node_modules/@astryxdesign/core/src/<Name>/`
- 官方组件文档：同目录 `*.doc.mjs`（props 表、示例、主题面）
- 已完成规格抽取时：`docs/specs/components/<Name>.json`（props + 源文件 + CSS 声明）

## 1. 文件布局（一个官方目录 = 一个 Vue 模块目录）

```
packages/core/src/components/<Name>/
  <Name>.vue            # 组件 SFC：<template> + <script setup lang="ts"> + <style>（非 scoped）
  <Name>.types.ts       # Props/类型，与官方 .d.ts 对齐；导出所有官方导出的类型
  <Name>.test.ts        # SSR 冒烟 + 变体用例（vitest）
  <Name>.fixtures.ts    # parity fixtures（见 §7），必须覆盖每个枚举值组合的关键项
  index.ts              # 导出组件 + 类型（对应官方 <Name>/index.ts 的导出集合）
  README.md             # 官方来源、API 映射、偏差登记、示例
```

复合导出（如 `Avatar/AvatarGroup.tsx`）→ 同目录多个 `.vue`，`index.ts` 全导出，且 `Avatar.Group = AvatarGroup` 形式挂载。
共享逻辑/样式放 `packages/core/src/composables/`、`packages/core/src/utils/`、`packages/core/src/styles/`，
**组件目录之间禁止互相 import 私有文件**；只能 import 对方 `index.ts` 的公开导出。

## 2. 施工步骤（严格顺序）

1. **通读官方源码**：`<Name>.tsx`（全部，含注释）、`*.stylex.ts`、`<Name>.doc.mjs`、`index.ts`、相关 hooks。
2. **抄 API**：把 props 接口逐条落到 `<Name>.types.ts`，默认值与官方一致；补 JSDoc（可从官方注释精简保留）。
3. **抄 DOM**：逐层还原 JSX 的标签、顺序、条件渲染、`aria-*`、`role`、`data-*`、`tabindex`、`id` 使用方式。**不得增加包裹元素**。
4. **抄样式**：`stylex.create` 里的每条声明 → CSS；枚举 props → `data-*` 选择器；动态值 → CSS 变量（ADR-4）。
5. **抄行为**：hooks → Vue 等价；事件名与载荷对齐官方回调（ADR-5）。
6. **写测试 + fixtures**（§7）。
7. **写 `docs/parity/<Name>.md`**：一致性结论、偏差、未覆盖项（模板见 §8）。
8. **自检**：`pnpm typecheck`、`pnpm test -- <Name>`、`pnpm parity:css -- <Name>`。

## 3. 样式契约（最容易出错，逐条遵守）

1. 根元素必须有**稳定类名**：`class="astryx-<kebab-name>"`（与官方 `themeProps('<kebab>')` 完全同名，
   例如 `astryx-aspect-ratio`、`astryx-button`、`astryx-avatar-group`）。
2. 视觉 props / 运行时状态必须反射为**同名 `data-*` 属性**（官方 `themeDataAttributes` 的 kebab-case 规则：
   `listStyle` → `data-list-style`；数值 `level={1}` → `data-level="1"`；`null`/`undefined` 不输出）。
   官方主题 CSS 直接依赖这些，**错一个字符主题就失效**。
3. 组件的 `<style>` **不加 scoped**，全部包在 `@layer astryx-base { }` 内；选择器以 `.astryx-<name>` 开头。
   需要低特异度时用 `:where()`；不要用 `#id`、不要用高于 2 个类的复合选择器去竞争主题层。
4. 声明值**逐条复制**官方 StyleX 值：颜色/间距/字号/圆角/阴影/动效一律 `var(--token)`，禁止硬编码；
   官方偶尔硬编码（如 `borderRadius: '50%'`、`flexShrink: 0`）则照抄。
5. 官方 `:not([stylex-hack])` 是 StyleX 的「子选择器逃生舱」，语义就是**直接子元素**：翻译成 `> *`（必要时 `> :is(img, video)`）。
6. 官方 `stylex.firstThatWorks` / 条件数组 → 按条件展开为多个 CSS 类或 `:is()`；保持「后者覆盖前者」的顺序。
7. 官方 `@media`/`@container`/`@supports` → 原样保留，断点数值不得改。
8. 官方 `keyframes` → 同名 `@keyframes`（去掉 hash），放在同一 `@layer astryx-base` 内。
9. 不使用 `!important`（除非官方源码里就有）。
10. Vue 的 `class` 和 `style` 走 attrs 合并。固定版公开的 `className` 显式接入对应元素的 `class`，与稳定类一起计算。`xstyle` 走内联样式合并（ADR-5）。
11. **动态值形态必须镜像官方编译产物**（ADR-4）：官方 StyleX 动态样式编译成「类 + 内联变量」就照做（如 `AspectRatio` 的 `aspect-ratio`），
    编译成「内联属性」就必须内联（如 `Text` 的 `maxLines` → 内联 `-webkit-line-clamp`）。以 `parity:dom` 报的 `@style` 差异为判定依据。
    固定枚举 props（variant/size/tone/…）一律 `data-*` + 属性选择器，不内联。
12. **内部类命名强制约定**：内部元素类名只能是 `astryx-<组件kebab>__<part>` 或 `astryx-<组件kebab>--<modifier>`
    （`__`/`--` 后缀形式）。除此之外任何 `astryx-*` 类都会被 L2 当作**稳定契约类**比较（首批 12 个组件里 95% 的 L2 假失败都来自这里）。
    根元素**只**用 `v-bind="themeProps('<kebab>', {...})"`，不要手拼 class / 手写重复 data 属性。
13. **选择器平铺**：不使用 CSS nesting（避免后处理器/构建差异）。官方 `:not([stylex-hack]) > *` → `> *`；
    `:not([stylex-hack]) > :is(img, video)` → `> :is(img, video)`；二者是**两组独立规则**，不要合并。
14. 动态样式变量值用 `String()` 输出（`--astryx-x: String(props.ratio)`），布尔/数字同理，避免 Vue 序列化差异。

## 4. 逻辑映射速查

| React | Vue |
| --- | --- |
| `useState` | `ref` / `shallowRef`（DOM 节点用 `useTemplateRef`） |
| `useEffect(fn, [])` | `onMounted` / `onBeforeUnmount` |
| `useEffect(fn, [deps])` | `watch(deps, fn, {flush:'post'})` |
| `useLayoutEffect` | `onMounted` + `nextTick`（或 `watch(..., {flush:'post'})`） |
| `useMemo` | `computed` |
| `useCallback` | 普通函数 |
| `useReducer` | `reactive` 状态 + 函数 |
| `useRef` | `ref` |
| `forwardRef` + `useImperativeHandle` | `defineExpose` |
| `useContext` / Provider | `inject` / `provide`（`InjectionKey`，带默认值或 `inject` 守卫） |
| `createPortal` | `<Teleport to="body">` |
| `useId` | `useId()`（Vue 3.5+） |
| `useSyncExternalStore` | `shallowRef` + 订阅 composable |
| `React.memo` | 无需 |
| `key` 列表 | `v-for :key`，key 语义与官方一致 |
| `dangerouslySetInnerHTML`（Markdown 等） | `v-html`（必须先走官方同款清洗策略） |
| Suspense / lazy | `defineAsyncComponent`（按需） |

**事件**：原生事件不声明 emits（透传）；非原生回调 `emit('<官方回调名去掉 on，首字母小写>')`，载荷与官方回调参数一致
（`onOpenChange(open)` → `emit('openChange', open)`）。

**受控/非受控**：官方 `useControllableState` 的语义（`value` 提供即受控）必须保留；同时提供 `update:value` 事件。

## 5. 禁止事项

- ❌ 修改共享文件：根 `package.json`、`pnpm-workspace.yaml`、`packages/core/src/index.ts`、`docs/04-component-parity-matrix.md`、`docs/05-progress-log.md`、其它组件的目录。
- ❌ 新增第三方依赖（需要时向 Lead 申请，说明必要性与体积）。
- ❌ 改变官方 props 名、默认值、DOM 结构、`data-*` 属性名。
- ❌ 用「差不多」的令牌值（如把 `--spacing-4` 写成 `16px`）——令牌值可能被主题改写。
- ❌ 留 TODO 不登记；未完成项必须写入 `docs/parity/<Name>.md`。

## 6. 兼容性

- 目标：ES2022 浏览器（与官方 browser-support 一致），SSR 安全（**禁止在 setup 顶层访问 window/document**）。
- Vue `>= 3.5`（用到 `useId`）。

## 7. 测试与 fixtures（强制）

`<Name>.fixtures.ts`：

```ts
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'primary-sm', props: {variant: 'primary', size: 'sm'}},
] as const;
```

- fixtures 是 **parity-dom 的输入**：React 版与 Vue 版用同一份 props 渲染，归一化后必须产生相同 DOM。
- props 必须能 JSON 序列化；**禁止出现 `xstyle`**（不可 JSON 化）。
- 插槽内容两种写法（harness 两侧用同一 schema 渲染）：
  - 文本简写：`slots: {default: '文本'}`
  - 元素 schema：`slots: {default: {tag: 'img', attrs: {src: '/a.png', alt: ''}, slots: {default: '可选子节点'}}}`
    （文案/嵌套均可递归；`fill`/`cover`/`contain` 这类子元素分支必须用元素 schema 覆盖）
- 每个枚举值至少一例；每个「条件渲染分支」至少一例；默认值单独一例（默认值也会反射 `data-*`，如 `AspectRatio` 的 `shape` 默认 `rectangle` 也要输出）。
- **不要**在 fixtures 里硬编码 React 生成的 id（`_R_0_`）或自行重编号：L2 会按文档顺序归一化 id 与 `aria-*`/`for` 引用关系，只校验存在性与连线正确性。

`<Name>.test.ts`（vitest + `@vue/server-renderer` 或 `@vue/test-utils`）最少覆盖：

1. SSR 渲染不抛错，根元素带正确 `astryx-<name>` 类与关键 `data-*`。
2. 每个 variant/size 产出对应的 `data-*`。
3. 官方文档中标注的关键交互（点击后状态、键盘、焦点）——用 `@vue/test-utils` 模拟。
4. `v-model` / `update:value` 双向绑定。

## 8. `docs/parity/<Name>.md` 模板

```md
# <Name> 一致性报告

- 官方来源：`packages/core/src/<Name>/<Name>.tsx`（<LOC> 行）+ `<Name>.doc.mjs`
- Vue 实现：`packages/core/src/components/<Name>/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（或列出偏差）
- 覆盖：fixtures N 条，variants: ...
- 已登记偏差：<列表，含原因与影响；无则写「无」>
- 未覆盖/后续：<虚拟化、快捷键、测量类行为等；无则写「无」>
```

## 9. 一个完整范例（AspectRatio）

官方（`src/AspectRatio/AspectRatio.tsx`）核心：

```tsx
const styles = stylex.create({
  container: {position:'relative', width:'100%', overflow:'clip', minHeight:0, flexShrink:0},
  ellipse: {borderRadius:'50%'},
  child: {position:'absolute', top:0, insetInlineStart:0, width:'100%', height:'100%'},
  childCenter: {display:'flex', alignItems:'center', justifyContent:'center'},
  childFill: {':not([stylex-hack]) > *': {width:'100%', height:'100%'}},
  childCover: {':not([stylex-hack]) > :is(img, video)': {objectFit:'cover'}},
  childContain: {':not([stylex-hack]) > :is(img, video)': {objectFit:'contain'}},
});
const dynamicStyles = stylex.create({ratio: (ratio:number) => ({aspectRatio: ratio})});
// 渲染：themeProps('aspect-ratio', {shape}) + stylex.props(styles.container, dynamicStyles.ratio(ratio), shape==='ellipse'&&styles.ellipse, xstyle)
// 子元素：data-astryx-aspect-ratio-override={fit}
```

Vue 版：

```vue
<template>
  <div
    class="astryx-aspect-ratio"
    :data-shape="shape"
    :style="ratioStyle">
    <div :data-astryx-aspect-ratio-override="fit" class="astryx-aspect-ratio__child">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import type {AspectRatioProps} from './AspectRatio.types';

defineOptions({inheritAttrs: true});
const props = withDefaults(defineProps<AspectRatioProps>(), {shape: 'rectangle'});
const ratioStyle = computed(() => ({'--astryx-aspect-ratio': String(props.ratio)}));
</script>

<style>
@layer astryx-base {
  .astryx-aspect-ratio {
    aspect-ratio: var(--astryx-aspect-ratio);
    position: relative;
    width: 100%;
    overflow: clip;
    min-height: 0;
    flex-shrink: 0;
  }
  .astryx-aspect-ratio[data-shape='ellipse'] { border-radius: 50%; }
  .astryx-aspect-ratio__child {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    width: 100%;
    height: 100%;
  }
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='center'] {
    display: flex; align-items: center; justify-content: center;
  }
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='cover'],
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='contain'] { > * { width: 100%; height: 100%; } }
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='cover'] > :is(img, video) { object-fit: cover; }
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='contain'] > :is(img, video) { object-fit: contain; }
}
</style>
```

要点：`data-shape` 来自 `themeProps('aspect-ratio',{shape})` —— **即使取默认值 `rectangle` 也始终输出**；
比值走 CSS 变量（官方此属性是「类 + 变量」形态，可被响应式覆写）；内层包裹元素**始终渲染**，
`data-astryx-aspect-ratio-override` 仅在有值时输出、属性名逐字符保留；`children` → 默认插槽。
（注：本范例属于「类 + 变量」形态；若官方动态值编译为内联属性，见 §3 第 11 条改为内联。）
15. **StyleX 的「样式对象覆盖方向」必须用复合选择器复刻，不能依赖样式表拼接顺序**（L5 实测的系统性根因）。
    官方写法 `stylex.props(inputWrapperStyles.base, styles.triggerContainer, …)` 中，**后出现的 style 对象获胜**，这是编译期决定的。
    Vue 把组件规则与共享盒（Field 的 `.astryx-field-input__box` 等）放在同一个 `@layer astryx-base`，谁生效取决于构建后的样式表顺序——
    顺序一变，共享 base 就会反压组件自己的 padding/background/border，表现为「L2/L3 全过、L5 尺寸偏移 2-8px」。
    修法：把冲突声明写成**复合选择器**（如 `.astryx-typeahead.astryx-field-input__box`、`.astryx-complex-selector--ghost.astryx-field-input__box`）
    显式表达覆盖方向；不要靠调整 CSS 文件顺序（那是构建产物顺序，不可靠）。
    另注意「漏组合共享类」：官方 `stylex.props(...)` 的每个实参都要在 Vue 侧找到等价组合，漏一个就会丢一层样式。
