# InternationalizationProvider（国际化上下文）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/i18n/)
> `src/i18n/InternationalizationProvider.tsx`（179 行）+ `InternationalizationContext.ts` +
> `resolve.ts`、`useTranslator/useLocale/useDirection/useCollator` 等 hooks +
> `generated-locales/`（31 份 catalog，13899 行）+ `generated-english/`（122 份，2025 行）。
> 一致性报告：[docs/parity/InternationalizationProvider.md](../../../../../docs/parity/InternationalizationProvider.md)。
> 底层模块文档：[`packages/core/src/i18n/README.md`](../../i18n/README.md)。

`<InternationalizationProvider>` 是**非视觉上下文边界**：向下游 Astryx 组件提供
`locale` / `direction` / `calendar` / `messages` / `overrides` / `translate`，
**不渲染任何 DOM 元素**（只渲染默认插槽），也不设置 DOM `dir` 属性。

没有 Provider 时组件仍可工作：translate 静默回退到 shipped `en` catalog。

方向语义与官方逐条一致（证据见 parity 文档 §「dir 传播」）：

- `direction = dir ?? getLocaleDirection(locale)`（`Intl.Locale.getTextInfo()`，失败回退 `ltr`）；
- **context 方向**供渲染期需要该值的组件读取（官方只有 `Markdown` 与
  `DateInput/MonthScroller` 用 `useDirection()`：块方向作用域、触摸月滚动的
  scrollLeft/方向键换算）；
- **视觉镜像**由祖先 `[dir="rtl"]` 的 CSS 触发（官方 `rtlStyles.mirror` →
  `:is([dir="rtl"] *)`），Provider 不写 DOM `dir`——官方 0.7.17 与 upstream main
  的 Provider JSDoc 都明确要求使用方自己设置 `<html dir>` 或包裹元素；
- `firstStrongDirection` 只用于「按文本自身方向渲染」的场景（Markdown 块、
  Badge/Token/InputGroupText 的 `dir` 隔离），不参与 locale 方向推导。

Vue 扩展：`locale` 可省略，省略时按运行环境推断（见下「locale 推断」）。
显式传 `locale` 时输出与官方完全确定一致。

## 文件

| 文件 | 内容 |
| --- | --- |
| `InternationalizationProvider.vue` | SFC：props → `provide(InternationalizationContextKey, computed(context))`；`normalizeMessages` 归一化；开发期 `locale` 必填守卫 |
| `InternationalizationProvider.types.ts` | `InternationalizationProviderProps`（与官方 interface 逐条对齐） |
| `InternationalizationProvider.fixtures.ts` | 6 条 parity fixtures（en / fr-FR runtime catalog / pt-BR rich catalog / overrides / RTL dir / persian calendar） |
| `InternationalizationProvider.test.ts` | 16 用例：SSR 无包裹 DOM / 上下文注入 / messages 归一化 / 响应式切换 / 嵌套覆盖 / locale 推断（languages→language→en、SSR、显式 locale 优先）/ 显式 null 的 devPropError |
| `index.ts` | 导出组件与 props 类型 |
| `README.md` | 本文件 |

hooks / 类型 / catalog 在 [`packages/core/src/i18n/`](../../i18n/)：`useTranslator`、
`useLocale`、`useDirection`、`useCollator`、`useListFormatter`、`useCalendarSystem`、
`getLocaleDirection`、`firstStrongDirection`、`shippedLocaleLoaders` 等。

## 用法

```vue
<script setup lang="ts">
import InternationalizationProvider from '@syntrofic/core/InternationalizationProvider';
import frFR from '@syntrofic/core/i18n/generated-locales/fr-FR.generated';
import {getLocaleDirection} from '@syntrofic/core/i18n';

const locale = 'fr-FR';
// 官方约定：Provider 的 dir 与 DOM dir 由使用方同步设置（官方文档示例同款）。
const dir = getLocaleDirection(locale);
</script>

<template>
  <InternationalizationProvider :locale="locale" :messages="{'fr-FR': frFR}" :dir="dir">
    <div :dir="dir"><slot /></div>
  </InternationalizationProvider>
</template>
```

RTL locale（`ar-SA` / `he-IL` / …）端到端：

```vue
<script setup lang="ts">
import {computed} from 'vue';
import InternationalizationProvider from '@syntrofic/core/InternationalizationProvider';
import {getLocaleDirection, useLocale} from '@syntrofic/core/i18n';

const locale = 'ar-SA';
const dir = getLocaleDirection(locale);   // 'rtl'
</script>

<template>
  <!-- Provider 不产出 DOM；包裹元素上的 dir 让 CSS 方向镜像生效 -->
  <InternationalizationProvider :locale="locale" :dir="dir">
    <div :dir="dir">
      <Calendar :value="'2026-01-15'" />
    </div>
  </InternationalizationProvider>
</template>
```

方向敏感组件在 RTL 下的表现（已逐组件核对官方）：

| 组件 | RTL 接线点 |
| --- | --- |
| Calendar | 上/下月 chevron 镜像（`rtlStyles.mirror`）；日格键盘导航按 DOM 计算方向互换左右 |
| DateInput | 触摸表面月份 chevron 镜像；MonthScroller 滚动几何（负向 scrollLeft）与横向方向键由 **context direction** 驱动 |
| Pagination | 首/前/后/末 4 个 chevron 镜像 |
| SideNav | 折叠按钮 chevron 镜像（mirror 与状态旋转分居两个元素） |
| TopNav | MegaMenu FeaturedCard 的 `→` 链接箭头镜像 |
| TabList | 左右滚动按钮 chevron 镜像 + 边缘 fade 的 RTL 渐变方向 |
| Markdown | 块方向作用域取自 **context direction**（`useDirection()`），嵌套块按文本首强方向收缩 |
| CodeBlock / DropdownMenu / Breadcrumbs / Carousel / Stepper / Lightbox / Table | chevron/方向图标镜像（Table 的 rowExpansion 内联 chevron 仍为最小实现，见 parity 文档） |

## locale 推断（Vue 扩展）

`locale` 省略时按 `resolveDefaultLocale()` 推断：

1. `navigator.languages` 中第一个可被 `Intl.Locale` 解析的非空 tag；
2. `navigator.language`；
3. `'en'`（SSR / worker / 无 navigator 的静默回退）。

SSR 输出恒为 `en`（与官方「无 Provider → shipped en」的首屏一致）；客户端
hydration 后按用户偏好更新。**官方 0.7.17 与 upstream main 的 `locale` 是必填**，
开发期缺失抛 `devPropError`；Vue 版把「省略」视为跟随运行环境，「显式传 null」仍在
开发期抛错。要确保 SSR/CSR 一致或与官方逐字节一致，请始终显式传入 `locale`。

按需加载语言包（Vue 版便捷表，官方为逐文件静态 import）：

```ts
import {shippedLocaleLoaders} from '@syntrofic/core/i18n';

const frFR = await shippedLocaleLoaders['fr-FR']();
```

在组件里读取上下文：

```ts
import {useTranslator, useLocale, useDirection} from '@syntrofic/core/i18n';

const t = useTranslator();          // (key, values?) => string，调用时读当前 Provider
const locale = useLocale();         // ComputedRef<Locale>
const direction = useDirection();   // ComputedRef<'ltr' | 'rtl'>
```

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `locale`（必填） | `locale`（可省略） | BCP 47；区域 tag 按 `pt-BR → pt` 链回退，再回退 en。省略时 `resolveDefaultLocale()` 推断（Vue 扩展；SSR = `en`） |
| `messages` | `messages` | rich `{defaultMessage}` 或 runtime string map 都接受；context.messages 归一化为 rich |
| `overrides` | `overrides` | per-locale 稀疏覆写，优先级最高（精确 locale → 父 locale） |
| `dir` | `dir` | 覆盖 direction 推导；**不**写 DOM `dir`（官方同款：使用方在包裹元素上设置 `:dir`） |
| `direction`（context） | `direction`（context） | `dir ?? getLocaleDirection(locale)`；`Markdown`/`MonthScroller` 用 `useDirection()` 读取 |
| `calendar` | `calendar` | 默认 `gregory`；非 Gregorian-aligned 需要 Temporal（缺失时消费者回退并告警） |
| `children: ReactNode` | 默认插槽 | Provider 不读具名插槽 |
| `InternationalizationContext` | `InternationalizationContextKey`（别名 `InternationalizationContext`） | Vue `InjectionKey<ComputedRef<Value>>` |
| `useTranslator` / `useLocale` / `useDirection` / `useCollator` | 同名 composable | 见 `i18n/README.md`；返回 `ComputedRef` 的是 Vue 响应式差异 |

## DOM 契约

```html
<!-- Provider 自身不产生元素（官方 SSR 同款） -->
<div class="consumer">…</div>
```

- Provider 不产出任何 DOM、不写 `dir`；RTL 时需要使用方在 `<html>` 或包裹元素上
  设置 `dir`（官方 Provider JSDoc 与 `docs/specs/components/InternationalizationProvider.json`
  的 bestPractices 都如此要求）。
- 官方文档的 RTL 示例 `<Provider locale dir><div dir>{children}</div></Provider>`
  在 Vue 侧的等价 SSR 输出与 React 官方逐节点一致（本任务用
  `<Provider locale="ar-SA" dir="rtl"><div dir="rtl">…</div></Provider>` 手工对比验证）。
- parity:dom 的 6 条 fixture 全部通过（归一化后与 React 官方 SSR 一致：仅插槽内容）。

## 偏差 / TEMP-PENDING

| 项 | 类型 | 说明 |
| --- | --- | --- |
| ICU 格式化实现 | 已登记偏差 | 官方依赖 `intl-messageformat@^11`；本仓库禁止新增依赖，用 `i18n/messageFormat.ts` 的等价子集（number / plural 含 =N、offset、#、嵌套 / select / 引号转义）。31 份 shipped catalog 未使用 `date/time/selectordinal/number skeleton`；遇不支持语法显式抛错 |
| `useLocale` / `useDirection` / `useCollator` / `useCalendarSystem` 返回值 | Vue 语义差异 | 返回 `ComputedRef`（Provider props 变化时响应式更新）；官方直接返回值 |
| 组件位置 | 结构差异 | 官方在 `src/i18n/InternationalizationProvider.tsx`；Vue 按「组件=目录」放 `components/InternationalizationProvider/`，`i18n/index.ts` 不重复导出组件（根 barrel 由 `gen-index` 统一导出） |
| 跨副本共享上下文/英文表 | ✅ 已对齐（Wave 9） | `i18n/realm.ts` 用 `Symbol.for('@syntrofic/core/.../v1')` realm 槽共享 InjectionKey / englishFallback / defaultTranslator / catalog 懒加载缓存；多副本 provide/inject 可跨副本命中（`i18n/runtime.test.ts` 覆盖） |
| `locale` 可省略（默认 `navigator.language`） | **Vue 扩展** | 官方必填且从不读 `navigator.language`；省略时 SSR=`en`/CSR=用户偏好。显式传 locale 时与官方一致 |
| 各组件硬编码英文接线 | **TEMP-PENDING（部分完成）** | Calendar（Wave 9）、导航类（Wave 7）已完成接线；仍存本地英文 shim：`DateInput/DateInput.i18n.ts`、`FileInput/FileInput.i18n.ts`、`PowerSearch/PowerSearch.i18n.ts`、`Selector/Selector.i18n.ts`、`CommandPalette/CommandPalette.i18n.ts`、`Carousel/Carousel.i18n.ts`、`Stepper/translations.ts` 等。格式化使用点审计见 parity 文档 §「格式化用法审计」 |
| `parity:css` | 工具限制 | Provider 无自有样式、官方样式源码在 `src/i18n/`；`parity-css` 按组件目录名找官方源码会 ❌。需 Lead 生成 `docs/specs/css/InternationalizationProvider.json`（`"styleKeys": {}`）转为 ✅ n/a（已验证有效） |

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/i18n packages/core/src/components/InternationalizationProvider
# 118 passed（i18n 102 = messageFormat 22 / resolve 12 / composables 33 / runtime 23 / rtlWiring 12；
#   Provider 16。另有并行任务的 calendarMath 81 不计入本表）
node scripts/parity/parity-dom.mjs InternationalizationProvider   # ✅ 6/6
node scripts/parity/parity-css.mjs InternationalizationProvider   # 需 Lead 的 spec 文件（见上）；无 spec 时 harness 报 ❌（非样式缺陷）
node scripts/audit-contract.mjs                                    # 6 件套齐全（非视觉组件仅有 🟡 提醒）
```
