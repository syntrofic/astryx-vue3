# 组件施工样板（供后续 100+ 组件代理参考）

> 本目录的 `AspectRatio`、`Stack`/`HStack`/`VStack`、`Text`/`Heading`/`Code`/`Blockquote`/`Link`/`Kbd`
> 是已通过 `typecheck + test + parity:css + parity:dom` 的样板。动手前请先读
> [`AGENTS.md`](../../../../AGENTS.md)、[`docs/02-porting-conventions.md`](../../../../docs/02-porting-conventions.md)、
> [`docs/01-architecture.md`](../../../../docs/01-architecture.md)（ADR-1/3/4/5），再读本页。

本文以 **Code**（最简单、含全部形状：稳定类 + data-* 反射 + 枚举 + 主题令牌）为完整示例，
并总结首批 12 个组件实测出的高频坑。文本组件组的完整实现见
[`Text/README.md`](./Text/README.md)（截断/tooltip/多根组件/上下文）。

---

## 1. 目录与 6 件套

```
components/<Name>/
  <Name>.vue          # SFC：<template> + <script setup lang="ts"> + <style>（非 scoped，@layer astryx-base）
  <Name>.types.ts     # Props/枚举类型，与官方 .d.ts / 源码 interface 逐条对齐
  <Name>.fixtures.ts  # parity:dom 输入（可 JSON 序列化），覆盖每个枚举值与条件分支
  <Name>.test.ts      # SSR 冒烟 + data-* 反射 + 关键交互/受控/事件
  index.ts            # 导出组件 + 类型（= 官方 <Name>/index.ts 的导出集合）
  README.md           # 官方来源、API 映射、DOM/样式契约、偏差、示例、验收命令
```

- 额外私有文件允许：`<Name>.vue` 依赖的 `<part>.vue`、resolver、临时等价物；
  跨组件只能 import 对方 `index.ts` 的公开导出。
- 共享逻辑优先用 `packages/core/src/composables/*`（已有 `useMergedRefs`、`useInteractiveRole`、
  `usePressFeedback`、`composeEventHandlers`、`isApplePlatform`、`devWarn/useDevWarning` 等）。
- 交付时**同时**写 `docs/parity/<Name>.md`（模板见契约 §8）。

## 2. 施工顺序（不要跳步）

1. 通读官方 `src/<Name>/*.tsx|*.stylex.ts|*.doc.mjs|index.ts` 与用到的 hooks/utils。
2. 抄 props → `<Name>.types.ts`（同名同类型；`children` → 默认插槽；回调 → emits）。
3. 抄 DOM → 模板（标签层级、条件渲染、`aria-*`/`role`/`data-*` 逐字符一致，**不得加包裹元素**）。
4. 抄样式 → `<style>`（`@layer astryx-base`；令牌 `var(--token)`；枚举 → `data-*` 选择器）。
5. 行为映射（hooks → composables；受控 → `v-model`/`update:value`；原生事件靠 attrs 透传）。
6. 写 fixtures（每个枚举值 + 每个条件分支至少一例）与测试。
7. 跑 parity / typecheck / test，写 README + parity 文档。

## 3. 完整示例：Code

### 3.1 `Code.types.ts`

```ts
import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

export type CodeColor = 'primary' | 'secondary' | 'inherit';
export type CodeSize = 'inherit';

export interface CodeProps {
  color?: CodeColor;
  size?: CodeSize;
  xstyle?: XStyle;          // 官方 StyleXStyles 的 Vue 投影（普通 CSS 对象）
  className?: string;       // 迁移别名；Vue 侧主用 class
  style?: CSSProperties;
}
```

### 3.2 `Code.vue`（模板 + setup 骨架）

```vue
<template>
  <code v-bind="rootProps"><slot /></code>
</template>

<script setup lang="ts">
import {computed, useAttrs, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {CodeProps} from './Code.types';

defineOptions({name: 'AstryxCode', inheritAttrs: false});

const props = withDefaults(defineProps<CodeProps>(), {color: 'primary'});

// 1) 把 attrs 拆成 class/style 与其余 props：官方 mergeProps 的优先级靠手排。
const attrs = useAttrs();
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

// 2) 主题契约：稳定类名 + 官方 themeProps 反射的 data-*（不多不少，逐字符一致）。
const theme = computed(() => themeProps('code', {color: props.color, size: props.size}));
const themeAttrs = computed(() => {
  const {class: _class, ...data} = theme.value;
  return data;
});

// 3) 唯一 rootProps 对象（不要写多个 v-bind="..."：Vue 模板编译器会报 Duplicate attribute）。
//    顺序 = 官方展开顺序：dir="ltr" → {...props} → mergeProps(themeProps, stylex, className, style)。
const rootProps = computed<Record<string, unknown>>(() => {
  const root: Record<string, unknown> = {dir: 'ltr'};
  Object.assign(root, restAttrs.value);
  Object.assign(root, themeAttrs.value);   // 官方反射属性在 {...props} 之后 → 覆盖调用方同名
  root.class = cx(theme.value.class, props.className, callerClass.value);
  const style = toStyle(props.xstyle, callerStyle.value, props.style);
  if (style !== undefined) {
    root.style = style;                     // 无样式时不要放 style 键（否则 SSR 输出 style=""）
  }
  return root;
});
</script>
```

### 3.3 `Code.vue` `<style>`（逐条抄官方 stylex）

```css
@layer astryx-base {
  .astryx-code {
    font-family: var(--font-family-code);
    font-size: var(--text-code-size);
    line-height: inherit;
    background-color: var(--color-background-muted);
    padding-inline: var(--spacing-1);
    padding-block: var(--spacing-0);
    border-radius: var(--radius-inner);
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .astryx-code[data-color='primary'] { color: var(--color-text-primary); }
  .astryx-code[data-color='secondary'] { color: var(--color-text-secondary); }
  .astryx-code[data-color='inherit'] { color: inherit; }
  .astryx-code[data-size='inherit'] { font-size: inherit; line-height: inherit; }
}
```

映射规则：`colorVars['--color-text-primary']` → `var(--color-text-primary)`；
`spacingVars['--spacing-1']` → `var(--spacing-1)`；数值 `paddingBlock: spacingVars['--spacing-0']` 同样用令牌，
不写 `0`；官方硬编码（`lineHeight: 'inherit'`、`borderRadius: '50%'`）照抄。

### 3.4 `Code.fixtures.ts`

```ts
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'const count = 0'}},
  {name: 'color-secondary', props: {color: 'secondary'}, slots: {default: 'const x = 1'}},
  {name: 'size-inherit', props: {size: 'inherit'}, slots: {default: 'npm run build'}},
] as const;
```

props 必须可 JSON 序列化（禁止函数/`xstyle`）；文本用 `slots.default: '文本'`，元素分支用
`{tag: 'img', attrs: {...}}`；不写 `xstyle`（harness 会拒绝）。

### 3.5 `Code.test.ts`

```ts
import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Code from './Code.vue';

async function render(props: Record<string, unknown> = {}, slot = 'x'): Promise<string> {
  return renderToString(
    createSSRApp({render: () => h(Code as Component, props, {default: () => slot})}),
  );
}

describe('Code', () => {
  it('SSR 渲染稳定类 + data-* + dir', async () => {
    const html = await render();
    expect(html).toMatch(/<code[^>]*dir="ltr"/);
    expect(html).toContain('class="astryx-code');
    expect(html).toContain('data-color="primary"');
  });
});
```

### 3.6 `index.ts`（= 官方导出集合）

```ts
export {default as Code} from './Code.vue';
export type {CodeProps, CodeColor, CodeSize} from './Code.types';
```

### 3.7 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Code/Code.test.ts
node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json   # 只对你的文件负责
node scripts/parity/parity-css.mjs Code
node scripts/parity/parity-dom.mjs Code
```

---

## 4. 常见坑（来自首批 12 组件实测，逐条都踩过）

1. **动态值落点必须镜像官方编译产物**（最高频）。
   官方 DOM 若是内联 `style`（如 `Text` 的 `-webkit-line-clamp`、动态 `width`），Vue 必须同样内联；
   官方若是「StyleX 动态类 + 内联 CSS 变量」（如 `AspectRatio` 的 `aspect-ratio`），才用「变量 + 类规则」。
   **先跑 `parity:dom` 看 `@style` 差异再定，不要猜**。内联 vendor 属性请用 `'-webkit-line-clamp'`
   这种带连字符的 key（`WebkitLineClamp` 在 Vue SSR 会输出 `webkit-line-clamp` 缺前导 `-`）。
2. **内部类命名**：只允许 `astryx-<kebab>__part` / `astryx-<kebab>--modifier`。任何其它 `astryx-*`
   都会被 parity:dom 当成**稳定契约类**参与比较（首批 95% 假失败来源）。根元素的稳定类只能来自
   `themeProps('<kebab>', ...)`；不要把内部类拼进 `themeProps` 的 class 参数。
3. **`data-*` 只能反射官方 `themeProps` 的 props**。多输出一个 `data-weight`（Text 的 weight 官方不反射）
   或 `data-justify` 都会让 parity:dom ❌。官方不反射的视觉 props 用内部修饰类
   （`.astryx-text--weight-bold`、`.astryx-text--justify-center`），并保证按官方 stylex 顺序后者覆盖前者。
4. **原生事件在 computed props 里的 key 大小写**：模板 `@pointerenter` 编译为 `onPointerenter`
   （`onKeydown`、`onPointerdown`……），不是 React 的 `onPointerEnter`/`onKeyDown`。用错大小写监听器不会触发，
   且 SSR/测试都看不出来（只有交互测试能发现）。
5. **一个元素只能有一个 `v-bind="..."` 对象**：`v-bind="a" v-bind="b"` 会编译报 `Duplicate attribute`。
   把所有属性合并进一个 `computed rootProps`，顺序按官方展开顺序排。
6. **不要给 `style` 放空值**：`mergeProps` 遇到 `style` 键会归一化成 `{}`，SSR 输出 `style=""`。
   `if (style !== undefined) root.style = style;`。
7. **模板里不要写 HTML 注释**：Vue 会把它渲染进 DOM（开发构建）；注释请写在 `<script>` 里。
   Vue SSR 的 `<!--[-->`/`<!--v-if-->` 片段标记由 parity:dom 归一化忽略，不必处理。
8. **多根组件不要断言 `wrapper.element`**：`@vue/test-utils` 的 `wrapper.element` 是片段节点，
   `trigger()`/`find()` 会落空。交互测试请外包一层 `h('div', [h(Component, ...)])` 再 `find('button')`。
9. **`:ref` 合并用 composable**：`useMergedRefs<HTMLElement>(rootEl, composableRef)` 返回的函数可直接绑
   `:ref`，类型满足 Vue 的 `VNodeRef`；不要手写 `(el: HTMLElement | null) => void`（vue-tsc 会报
   VNodeRef 交叉类型错误）。
10. **SFC `<script setup>` 不能具名导出**：官方从组件文件具名导出的 resolver/工具（如 Text 的
    `resolveStyleColor`）要拆到同目录 `.ts` 模块，再经 `index.ts` 或相对路径共享；跨组件目录的私有
    import 要写明「镜像官方 import 图」并在 parity 文档登记。
11. **令牌禁止硬编码**：`8px`、`#fff`、`0.25rem` 一律换成官方源码里的 token（`var(--spacing-2)` 等）。
   官方偶发硬编码（`'50%'`、`flexShrink: 0`、`lineHeight: 'inherit'`）才照抄。
12. **依赖尚未移植的组件**：不要为跑通自造完整组件；先在组件目录内实现最小等价物，文件头写
    `TEMP-PENDING <Component> port`，并在 `docs/parity/<Name>.md` 的「TEMP-PENDING」表登记替换点。
    （例：Text/Heading 的截断 tooltip 依赖 Tooltip/Layer；Link 的 `tooltip` prop 同理。）
13. **fixtures 可用但 React 侧有行为差异的 props**：函数/`xstyle`/`ref` 不能进 fixtures，放单测；
    枚举每个值、条件渲染每个分支至少一例，否则 Lead 的矩阵判定为「覆盖不足」。
14. **parity:css 的 style key 归属**：spec 以官方 `.stylex.ts` 文件为来源。共享模块（如 `Text/text.stylex.ts`
    被 Heading 复用）会在 Text spec 里包含 Heading 的 style key——Text 的 SFC 需要完整抄录这些声明才能
    62/62 ✅；Heading 的 spec 会显示「覆盖不足 ⚠️」（非实现缺陷，在 parity 文档登记即可）。

## 5. 验收清单（DoD）

- [ ] `vue-tsc --noEmit -p packages/core/tsconfig.json` 无**本组件**错误。
- [ ] `vitest run components/<Name>/<Name>.test.ts` 通过。
- [ ] `node scripts/parity/parity-css.mjs <Name>`：无 ❌；⚠️ 必须在 parity 文档解释。
- [ ] `node scripts/parity/parity-dom.mjs <Name>`：fixtures 全 ✅。
- [ ] `docs/parity/<Name>.md` + 组件 `README.md` 已写。
- [ ] 6 件套文件齐全；`index.ts` 的导出集合 = 官方 `index.ts`。
