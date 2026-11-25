# Internationalization Provider

> 状态：**ported** · Tier 0 · 地基 · 官方分类：Utility / Utilities · 官方源码 `i18n`（17133 行）

Wraps your app to set the active locale and (optionally) merge additional translation catalogs + per-locale overrides. Astryx components inside the subtree resolve their strings against this context. If no provider is present, components fall back to the shipped English defaults.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `locale` | `string` | ✅ | `` | BCP 47 language tag for the active locale (e.g. "en", "pt", "pt-BR", "zh-Hans"). Regional tags fall back to their base language, then to the shipped "en" catalog. |
| `messages` | `ProviderMessagesByLocale` |  | `` | Optional map of BCP 47 tag to a rich or generated runtime catalog. Import compact shipped catalogs from `@astryxdesign/core/locales/*.generated.js`; the shipped "en" catalog is always available and does not need to be listed here. |
| `overrides` | `Overrides` |  | `` | Sparse per-locale key overrides applied on top of shipped defaults. Overrides are locale-keyed so a runtime locale swap picks up the correct set. |
| `dir` | `'ltr' \| 'rtl'` |  | `` | Explicit text-direction override for the context. When omitted, direction is derived from `locale` via `Intl.Locale.getTextInfo()`. This sets the direction Astryx reads, but it does NOT set the DOM `dir` attribute; you must set `dir` on `<html>` (or a wrapping element) yourself, since Astryx components mirror layout and directional icons from the DOM `dir`, not from this prop. Set both to the same value and keep them in sync. |
| `calendar` | `'gregory' \| 'iso8601' \| 'buddhist' \| 'roc' \| 'japanese' \| 'persian' \| 'indian' \| 'hebrew' \| 'chinese' \| 'dangi' \| 'coptic' \| 'ethiopic' \| 'ethioaa' \| 'islamic-civil' \| 'islamic-tbla' \| 'islamic-umalqura'` |  | `` | Calendar system of the subtree, such as 'persian', 'hebrew', or 'buddhist'. `Calendar`, `DateInput`, `DateRangeInput`, and `DateTimeInput` show it, and Timestamp, PowerSearch, and Lab's Schedule write their dates in it. When omitted, the calendar is Gregorian: a locale never selects it, neither by its default calendar nor by a `-u-ca-` keyword. A component's own `calendar` prop takes precedence. Values stay Gregorian ISO dates. Calendars other than gregory, iso8601, buddhist, roc, and japanese need `Temporal`; the context keeps the requested calendar, and where the runtime lacks `Temporal`, these components show Gregorian dates and warn in development. Load a polyfill such as `temporal-polyfill/full/global` on the server and in the browser. |
| `children` | `ReactNode` | ✅ | `` | Content to render with the internationalization provider. |

**关键词**：`i18n`、`internationalization`、`localization`、`locale`、`translation`、`translations`、`provider`、`language`

## Vue 用法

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

## 一致性

# InternationalizationProvider / i18n 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/i18n/`
  - 顶层代码 21 个文件 **1209 行**（`InternationalizationProvider.tsx` 179、`resolve.ts` 163、
    `InternationalizationContext.ts` 67、`firstStrongDirection.ts` 120、hooks 8 个 322 行、
    `types/translator/englishFallback/fullEnglishFallback/defaultTranslator/publicContext/translatingContext/
    getLocaleDirection/calendarSystem(use)/useListFormatter` 等）
  - `generated-locales/` **31 份 catalog / 13899 行**（en 689 key；en + pseudo + 29 语言）
  - `generated-english/` **122 份 per-component 英文 map / 2025 行**
  - 官方文档 `*.doc.mjs` 547 行（Provider + useTranslator/useLocale/useDirection/useCollator）
  - 合计 **17133 行**（代码 1209 + 生成数据 15924）
- Vue 实现：
  - 基础设施 `packages/core/src/i18n/`（自研/移植代码 1596 行，含 `messageFormat.ts` 387、
    `resolve.ts` 137、`calendarSystem.ts` 148、`localeLoaders.ts` 101 等）
  - 组件 `packages/core/src/components/InternationalizationProvider/`（`.vue` 126 行 +
    types/fixtures/index；测试 278 行）
  - 31 份 `generated-locales/` + 122 份 `generated-english/` **逐字节 vendor**（15924 行，与官方同）
- 结论：**DOM ✅ / 行为 ✅ / 样式 n/a（非视觉组件）** —— Provider 渲染面、上下文注入、
  locale/方向/日历解析、英文回退、区域 locale 链、overrides、ICU 格式化、31 份 catalog 加载路径全部就位。
- 覆盖：**118 用例**（本任务范围：`messageFormat.test.ts` 22 / `resolve.test.ts` 12 /
  `i18n.test.ts` 33 / `runtime.test.ts` 23 / `rtlWiring.test.ts` 12 /
  `InternationalizationProvider.test.ts` 16；Wave 9 另有并行任务的 `calendarMath.test.ts` 81）；
  （Wave 8 基线为 79 用例，Wave 9 补齐 runtime/RTL 后见 §「Wave 9」§6）
  parity:dom **6 fixtures ✅ 0 ❌**；parity:css 需 Lead 侧 spec 文件（见 §5，已验证可转 ✅ n/a）。

## 1. 公开 API 对照

| 官方（`@astryxdesign/core/i18n`） | Vue 版 | 一致性 |
| --- | --- | --- |
| `InternationalizationProvider` 组件 | `components/InternationalizationProvider/InternationalizationProvider.vue`（根 barrel 导出） | ✅（位置按本仓库「组件=目录」约定） |
| `InternationalizationProviderProps` | `InternationalizationProviderProps`（同名 5 props + 默认插槽代替 children） | ✅ |
| `InternationalizationContext` | `InternationalizationContextKey`（别名 `InternationalizationContext`，`InjectionKey<ComputedRef<Value>>`） | ✅ 语义等价（Vue provide/inject） |
| `InternationalizationContextValue` | 同类型；`translate` 为 `ReturnType<typeof getResolve>` | ✅ |
| `useTranslator` / `TranslatorFn` | 同名 composable；返回稳定函数，调用时读当前上下文 | ✅ |
| `useLocale` | 同名；返回 `ComputedRef<Locale>` | ✅（Vue 响应式差异） |
| `useDirection` | 同名；返回 `ComputedRef<'ltr'\|'rtl'>` | ✅（同上） |
| `useCollator` | 同名；返回 `ComputedRef<Intl.Collator>` | ✅（同上） |
| `getLocaleDirection` | 同函数（`Intl.Locale.getTextInfo()` + accessor 兜底 + try/catch → 'ltr'） | ✅ 逐字 |
| `Translator` | 同 interface（供消费者实现自有 i18n 运行时；官方 Provider 本身也不接受该 prop） | ✅ |
| `CalendarSystem` | 同联合类型（16 个日历） | ✅ |
| `Locale`/`Catalog`/`MessageEntry`/`RuntimeCatalog`/`MessagesByLocale`/`ProviderMessagesByLocale`/`Overrides` | 同类型 | ✅ 逐字 |

Vue 版额外公开（官方为内部或不存在，均有注释标明）：

- `useComponentTranslator` + `registerEnglishFallback`（官方组件内部路径；Vue 组件可直接用）
- `useListFormatter`、`useCalendarSystem` / `resolveCalendarSystem` / `resolveShownCalendar`
- `isCalendarSystem` / `isCalendarSystemAvailable` / `isGregorianAligned` / `isGregorianCalendar` / `CALENDAR_SYSTEMS`
- `firstStrongDirection` / `hasStrongRightToLeft`
- `getResolve` / `resolveLocaleChain` / `formatMessage`
- `englishFallback` / `registerFullEnglishFallback` / `defaultTranslator`
- `SHIPPED_LOCALES` / `shippedLocaleLoaders` / `enCatalog`（31 份 catalog 的懒加载表，见 §3）

## 2. 行为对照（逐项）

| 官方行为 | Vue 实现 | 一致性 |
| --- | --- | --- |
| Provider 渲染 children，**不产生 DOM**、不写 DOM `dir` | 默认插槽，无包裹元素、不写 `dir` | ✅（parity:dom 6/6） |
| `locale` 必填，开发期缺失抛 `devPropError` | 显式 `null` 抛 `devPropError`；**省略**则按运行环境推断（Vue 扩展，见 §Wave 9） | ⚠️ 扩展（官方必填） |
| `direction = dir ?? getLocaleDirection(locale)` | 同 | ✅ |
| `calendar = calendarProp != null ? resolveCalendarSystem(id) : 'gregory'` | 同（未知 id → `'gregory'` + warnOnce；可用性由消费者 `useCalendarSystem` 判定） | ✅ |
| `messages` 归一化：含 runtime string 的 locale 整体转 rich `{defaultMessage}` | 同函数 `normalizeMessages`（逐字移植） | ✅ |
| 查找顺序：override（精确→父）→ catalog（精确→父）→ shipped en → key | 同（`resolve.ts` 逐字移植，仅替换格式化器） | ✅ |
| `values === undefined` 时跳过 ICU 解析、直接返回模板 | 同（快速路径） | ✅ |
| 缺失 key：`warnOnce` + 返回 key | 同（`astryx-i18n:<locale>::<key>` 去重） | ✅ |
| 区域 tag 规范化（`pt-br` → `pt-BR` → `['pt-BR','pt']`） | 同（`Intl.Locale.baseName`，非法输入回退原串） | ✅ |
| 公开路径注册整份英文；组件路径只注册自己命名的英文 | 同（`fullEnglishFallback` / `registerEnglishFallback`；122 份 generated-english 已 vendor） | ✅ |
| 无 Provider：locale='en'、direction='ltr'、translate→shipped en | 同（默认 `ComputedRef` 上下文 + `defaultTranslator` 槽） | ✅ |
| `useCollator` 按 locale+options memo；`useListFormatter` 用 `Intl.ListFormat(conjunction, narrow)` | 同（按 locale 缓存） | ✅ |
| `firstStrongDirection`（Unicode P2/P3 近似，含组合标记/弱字符/RTL 补充平面） | 逐字移植 | ✅（32 例中 4 组方向用例） |
| 非 Gregorian-aligned 日历缺 Temporal → 回退 gregory + warnOnce | 同（`isCalendarSystemAvailable` Temporal 探测） | ✅ |

## 3. 31 份 shipped catalog 与加载路径

- 全量 vendor：`packages/core/src/i18n/generated-locales/` ⇄ 官方 `src/i18n/generated-locales/`
  （`af-ZA ar-SA ca-ES cs-CZ da-DK de-DE el-GR en es-ES fi-FI fr-FR he-IL hu-HU it-IT ja-JP ko-KR
  nl-NL no-NO pl-PL pseudo pt-BR pt-PT ro-RO ru-RU sr-SP sv-SE tr-TR uk-UA vi-VN zh-CN zh-TW`）。
- 静态路径（与官方 `@astryxdesign/core/locales/<tag>.generated.js` 等价）：
  `import frFR from '@syntrofic/core/i18n/generated-locales/fr-FR.generated'`。
- 懒加载路径（Vue 版便捷面，官方无此表）：`shippedLocaleLoaders['fr-FR']()` →
  `Promise<RuntimeCatalog>`；`SHIPPED_LOCALES` 为 31 项全表。测试覆盖 fr-FR / zh-CN 的
  静态 + 懒加载两条路径，且 `loaded === static import` 深比较一致。
- 122 份 `generated-english/` 同样逐字节 vendor，供组件按官方模式
  `registerEnglishFallback(english)` 接线。

## 4. 已登记偏差

| # | 项 | 类型 | 原因 / 影响 |
| --- | --- | --- | --- |
| 1 | ICU 格式化：自研子集替代 `intl-messageformat@^11` | **已登记偏差（核心）** | 仓库禁止新增第三方依赖。`i18n/messageFormat.ts` 实现官方 catalog 实际用到的语法：`{name}`、`{name, number}`、plural（`=N`、`offset:N`、`#`、嵌套）、select（含 `{{arg}}` 引用）、ICU 单引号转义。对 31 份 catalog 全量扫描确认仅出现 number×1847 / plural×598 / select×68。**未支持**：`selectordinal`、`{x, date}`/`{x, time}`、`number` skeleton（`::currency/…`）——遇到时抛明确错误而非静默错译；官方 catalog 均不使用。影响：若未来 catalog 引入这些语法需扩展 `messageFormat.ts`。 |
| 2 | composables 返回 `ComputedRef` | Vue 语义差异 | `useLocale`/`useDirection`/`useCollator`/`useCalendarSystem` 返回 ref，Provider props 变化时响应式更新（React 靠 context 重渲染）；`useTranslator`/`useListFormatter` 返回稳定函数、调用时读当前上下文。组件模板中自动解包。 |
| 3 | Provider 组件位置 | 结构差异 | 官方在 `src/i18n/InternationalizationProvider.tsx`；Vue 按「组件=目录」放 `components/InternationalizationProvider/`。为避免循环依赖，`i18n/index.ts` **不**重复导出组件（官方 i18n barrel 会导出）。从根 barrel `@syntrofic/core` 看公开 API 与官方一致（需 Lead 更新 `gen-index.mjs` 的 `MODULE_DIRS` 加入 `i18n`，见 §6）。 |
| 4 | 跨副本共享上下文/英文表 | ✅ 已对齐（Wave 9） | 官方用 `utils/sharedRealm.ts` + `sharedContext.ts` 的 realm 级 `Symbol.for` 槽；Vue 版新增 `i18n/realm.ts`（`sharedKey`/`realmValue`/`sharedState`/`sharedMap`，命名空间 `@syntrofic/core/...`），InjectionKey / `englishFallback` / `defaultTranslator` / catalog 懒加载缓存全部走 realm 槽：同一页面多份 `@syntrofic/core` 副本共享这些状态（`i18n/runtime.test.ts` 用 `vi.resetModules()` 双副本验证）。 |
| 5 | `calendarSystem`：16 历法全量实现，机制改为纯 TS（已实现） | ✅ 已对齐（机制偏差） | 官方 `utils/calendarSystem.ts` 依赖运行时 `Temporal`；本仓库无 Temporal，因此在 `i18n/` 落地：`calendarTypes.ts`（16 值元数据）、`calendarMath.ts`（Gregorian ISO ↔ 历法年月日、月长/年长/monthCode、reject/constrain）、`calendarData.lunar.ts` / `calendarData.umalqura.ts`（chinese/dangi 与 Umm al-Qura 数据表）、`calendarSystem.ts`（官方 API 全量等价物，含标签/数字格式化）、`calendarDateParser.ts`（官方 1385 行键入解析器逐行移植）。`isCalendarSystemAvailable` 对所有已知历法返回 true（不再有 Temporal 探测）。交叉验证：`i18n/calendarMath.test.ts` 81 例以宿主 `Intl`（ICU）逐日对照。 |
| 6 | `getLocaleDirection` 旧引擎 `.textInfo` 分支 | 已知限制 | 与官方同样保留 accessor 兜底；TS 5.9 的 `Intl` lib 未声明 `getTextInfo`，用局部结构类型读取（等价官方 `@ts-expect-error`）。JS 引擎支持 CLDR `textInfo` 时结果与官方一致，否则回退 `'ltr'`（与官方相同）。 |
| 7 | `Translator` 接口仅类型面 | 文档说明 | 官方 Provider 也不接受自定义 translator prop；该 interface 供消费者实现自己的 Provider。Vue 版同样只导出类型。 |
| 8 | 各组件硬编码英文尚未接线 | **TEMP-PENDING（W10-A02：i18n 已移植，剩余 shim 待替换）** |

## 5. parity 结果

- **parity:dom（L2）**：`node scripts/parity/parity-dom.mjs InternationalizationProvider` →
  **✅ 6 / ❌ 0**（en-default / fr-FR-runtime-catalog / pt-BR-rich-catalog / overrides-en /
  rtl-dir-override / calendar-persian）。Provider 两侧都只渲染插槽内容；Vue SSR 的
  `<!--[-->` 片段注释由 `normalize.mjs` 忽略，双方归一化树一致。
- **parity:css（L3）**：Provider **无自有样式**，n/a。当前 harness 按组件目录名去
  `官方 src/<Name>/` 找官方源码，而官方 Provider 在 `src/i18n/`，因此无 spec 时会报
  ❌「官方组件目录不存在或不可读」（harness 数据源限制，非样式缺陷）。
  已验证的修复：新增 `docs/specs/css/InternationalizationProvider.json`：

  ```json
  {
    "format": "syntrofic/css-spec@1",
    "component": "InternationalizationProvider",
    "sources": ["src/i18n/InternationalizationProvider.tsx"],
    "source": "src/i18n/InternationalizationProvider.tsx",
    "importedStyleModules": [],
    "styleKeys": {}
  }
  ```

  → `parity:css InternationalizationProvider` 输出 `✅ 无自有样式（n/a）`（实测已通过；文件由
  Lead 维护 `docs/specs/`，本任务未保留）。同理 `docs/specs/css/i18n.json`（目录级 spec）不参与
  组件级比对，不能替代该文件。
- **audit-contract**：6 件套齐全；非视觉组件只有 🟡 提醒（无稳定类名/无 `data-*`/无
  `@layer astryx-base`/无 `var(--token)`），属预期（Provider 不渲染 DOM、无样式）。

## 6. 未覆盖 / Lead 待办

| 项 | 说明 |
| --- | --- |
| `gen-index.mjs` 增加 i18n 模块 | `MODULE_DIRS` 目前为 `utils/composables/theme`；需加 `{dir: 'i18n', note: '国际化'}`，否则 `@syntrofic/core` 顶层没有 `useTranslator/useLocale/useDirection/useCollator/getLocaleDirection`（组件 `InternationalizationProvider` 会被自动扫描到）。加在 components 之前可避免同名消歧。 |
| `packages/core/package.json` exports | 建议加 `"./i18n": {"types": "./src/i18n/index.ts", "default": "./src/i18n/index.ts"}` 与 `"./locales/*.generated": {"types": "./src/i18n/generated-locales/*.generated.ts", "default": "./src/i18n/generated-locales/*.generated.ts"}`，对齐官方 `@astryxdesign/core/i18n` + `/locales/*.generated.js`。 |
| `docs/specs/css/InternationalizationProvider.json` | 见 §5，使全量 `parity:css` 对该组件为 ✅ n/a。 |
| `docs/specs/css/i18n.json` | 已存在（目录级 spec，`component: "i18n"`），可保留；不影响组件级比对。 |
| 全量 ICU 语义 | `selectordinal` / `date` / `time` / number skeleton 未实现（官方 catalog 不使用）。如需与 `intl-messageformat` 完全等价，需 Lead 批准依赖或以等价扩展补齐。 |
| 组件接线 | 见 §7；属其它组件目录，本任务按写入范围限制未改动。 |
| `sharedRealm` 多副本共享 | 未移植（Vue 单实例假设）。 |
| Playground 演示 | 未新增（Lead 统一维护 apps/playground）。 |

## 7. 组件接线现状与建议替换点

**已接线（验证通过）**：`DateRangeInput` / `DateTimeInput`（由并行日期组件代理完成）已经按官方模式使用
本模块：`registerEnglishFallback(english)` + `useComponentTranslator()` + `useLocale()`（`.value`），
并直接 import `i18n/generated-english/<Name>/<Name>.generated`。其 34 个用例在本模块落地后全部通过，
可作为其它组件接线的模板。

仍硬编码英文、且官方 `generated-english/` 已有对应 key 的位置（按「最易替换」排序；
这些目录不在本任务写入范围，留给 Lead 排期）：

1. **Kbd**：`components/Kbd/i18n.ts` 内联了官方 `@astryx.kbd.*` 英文 + `{name}` 插值
   （文件内注释即写明「i18n 移植后删除本文件」）。替换为
   `registerEnglishFallback(KbdEnglish)` + `useComponentTranslator()`，并把插值交给 ICU
   （`@astryx.kbd.shortcut` = `'{shortcut} + {key}'`）。
2. **Selector / MultiSelector / ComplexSelector**：`components/Selector/Selector.i18n.ts` 内联
   `@astryx.selector.*` / `@astryx.multiSelector.*` 文案与复数逻辑（`resultCount` 手写
   `count === 1`）；改成 `registerEnglishFallback` + `t('@astryx.commandPalette.resultCount', {count})`
   之类的 ICU plural（key 取自 generated-english，含 `@astryx.input.statusButton.*`）。
3. **Pagination**：`@astryx.pagination.*`（16 key，5 处英文可直接对上：
   `Go to first page` / `Go to last page` / `Go to next page` / `Page indicators` 等）。
4. **AppShell**（2 key：`@astryx.appShell.mobileNavigation` / `.skipToContent`）。
5. **SideNav / SideNavCollapseButton**（`@astryx.sideNav.label`、`.collapseSidebar`、`.expandSidebar`）。
6. **InfoTip**（`@astryx.infoTip.label`）、**Link**（`@astryx.link.newTab`）、
   **MoreMenu**（`@astryx.moreMenu.label`）、**Popover**（`@astryx.popover.close`）、
   **Outline**（`@astryx.outline.label`）、**AvatarGroup**（`@astryx.avatarGroup.keyboardHint`）、
   **ContextMenu**（`@astryx.contextMenu.label`）——均为 1 key 的小改动。
7. **Table**（`@astryx.table.selection.*`）、**Toast**（`@astryx.toast.*`）、
   **TextInput/TextArea**（`@astryx.field.errorFallback`）等其它含英文常量的组件，可在各自
   parity 文档里登记后逐步接入。

接线方式（官方模式，无需改本任务文件）：

```ts
import {registerEnglishFallback, useComponentTranslator} from '@syntrofic/core/i18n';
import english from '@syntrofic/core/i18n/generated-english/<Name>/<Name>.generated';

registerEnglishFallback(english);

// 组件内
const t = useComponentTranslator();
t('@astryx.<component>.<key>', {count});
```

## 8. 复现命令

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/i18n packages/core/src/components/InternationalizationProvider
# 118 passed（messageFormat 22 / resolve 12 / i18n 33 / runtime 23 / rtlWiring 12 / Provider 16）
node scripts/parity/parity-dom.mjs InternationalizationProvider    # ✅ 6/6
node scripts/parity/parity-css.mjs InternationalizationProvider    # 需 §5 的 spec 文件 → ✅ n/a
node scripts/audit-contract.mjs                                    # 6 件套齐全；nonvisual 仅有 🟡
node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json   # 本目录 0 error
```

---

## Lead 更新（Wave 7 i18n 接线后）

以下组件**已完成 i18n 接线**（`useComponentTranslator` + `registerEnglishFallback`），不再属于"硬编码待排期"：

- 导航类：`Pagination`（12 key）、`AppShell`（2）、`SideNav`（1）、`SideNavCollapseButton`（2）、`SideNavHeading`（1）、`TopNav`（1）、`TopNavHeading`（2）、`MobileNav`（2）、`MobileNavToggle`（1）、`Outline`（1）
- 其余接线（另一代理）：`Kbd`/`Link`/`InfoTip`/`MoreMenu`/`Popover`/`AvatarGroup`/`ContextMenu`/`Table`/`TextInput`/`TextArea`/`Toast`/`DropdownMenu`/`Spinner`

验收证据：`parity:dom` 11 组件 83/83 不变；临时 fr-FR 端到端用例 8 条断言全过（含 ICU plural 与数字本地化）。
剩余「已注册未渲染」的 key 对应尚未移植的子系统：Pagination `input` 变体 4 key、`sideNav.resizeSidebar`、`sideNavItem.*` 3 key。


---

## Wave 9（i18n 运行时补齐）

> 任务范围：i18n 运行时语义（Provider/方向/格式化/共享/懒加载）+ RTL 端到端接线。
> 验收：`vitest run i18n InternationalizationProvider Calendar Pagination SideNav TopNav`、
> `parity:dom` 不回退、`audit:contract`。

### 1. 先用官方源码校准任务假设（重要）

任务描述里的两条「官方行为」经逐字核对**与官方 0.7.17 / upstream `main` 不符**，本实现按官方源码为准：

| 任务假设 | 官方事实（证据） | 本实现 |
| --- | --- | --- |
| Provider 的 locale 缺省从 `navigator.language` | `InternationalizationProvider.tsx:73` `locale: Locale;`（必填）；`:146-152` dev 期 `locale == null` 抛 `devPropError`；全包 `grep navigator.language` 只命中 `useLocale.ts` 的注释（明确禁止绕过 Provider 去读 navigator） | 官方语义保留（显式 null 抛错）；**额外**支持省略 locale → `resolveDefaultLocale()`（Vue 扩展，显式 locale 时输出与官方完全一致） |
| 在组件根输出 `dir`，与官方 SSR 一致 | 官方 Provider `:172-176` 只渲染 children；JSDoc `:104-110` 明确「This sets the direction astryx reads via context; it does NOT set the DOM `dir` attribute. You must set `dir` on `<html>` (or a wrapping element) yourself」；`docs/specs/components/InternationalizationProvider.json` bestPractices 同款；官方所有组件源码中 `dir={` 只出现在 Markdown 块/InputGroupText 的文本方向隔离 | **不**在 Provider/组件根输出 `dir`（否则 parity:dom 回退）。方向经 context `direction` 传播；视觉镜像由祖先 `[dir=rtl]` 触发；官方文档示例的 `<div dir={dir}>` 由使用方提供（Vue 示例见 Provider README） |
| `firstStrongDirection` 参与 locale 方向 | 官方 `getLocaleDirection` 只用 `Intl.Locale.getTextInfo()`；`firstStrongDirection` 只服务「文本自身方向」（Markdown 块方向、Badge/Token/InputGroupText 的 `dir` 隔离） | 同官方（`i18n/runtime.test.ts` 分别覆盖两条路径） |

结论：`dir` 的「端到端」= ①context direction 正确（Provider 推导/覆盖，`Markdown`/`MonthScroller`
消费）②DOM 侧 `[dir=rtl]` 的镜像规则齐全（本任务逐组件补齐并用审计测试守护）。
**官方 SSR 输出本身不含 Provider 的 `dir` 属性**，任何在组件根加 `dir` 的实现都会让 parity:dom 回退。

### 2. 运行时补齐项

| 项 | 实现 | 测试 |
| --- | --- | --- |
| realm 级跨副本共享 | 新增 `i18n/realm.ts`（官方 `utils/sharedRealm` 的 i18n 子集）；`InternationalizationContextKey` 改为 `Symbol.for('@syntrofic/core/context/InternationalizationContext/v1')`；`englishFallback` / `defaultTranslator` / catalog 缓存都在 realm 槽上 | `runtime.test.ts`：`vi.resetModules()` 构造两份模块副本，注册表/translator 槽共享、副本 A 的 Provider 能覆盖副本 B 的 inject |
| 默认 locale 推断 | 新增 `i18n/defaultLocale.ts`：`navigator.languages` 首个可解析 tag → `navigator.language` → `'en'`；非法/空 tag 跳过；SSR/worker 无 navigator 回退 `'en'`；永不上抛 | `runtime.test.ts`（6 组 navigator 形状 + Provider 5 用例：languages/language/fallback/SSR/显式 locale 优先/null 抛错） |
| catalog 懒加载触发时机 | `resolveShippedLocale`（纯同步区域链查表，不 import）、`isShippedLocale`、`loadLocaleCatalog`（首次调用才 `import()`，realm 级 Promise 缓存，并发只加载一次）、`isLocaleCatalogLoaded`；`en` 仍随包静态加载（官方同款） | `runtime.test.ts`（首次调用前 `isLocaleCatalogLoaded` false / 并发同一实例 / 非 shipped 返回 undefined / 与静态 loader 同一模块实例） |
| formatter 行为 | `useCollator`/`useListFormatter` 已随 Provider locale 切换（Vue 用 computed 响应式重建）；本次补组件级使用点（见 §3） | `runtime.test.ts`：sv-SE vs en 排序、ja-JP 列表连接符、locale 响应式切换后重建；组件级 Calendar/TimeInput/FileInput/NumberInput 断言 |
| 方向推导 | `direction = dir ?? getLocaleDirection(locale)`（Provider 已等价）；`useDirection` 供渲染期消费；`Markdown` 与 `DateInput/MonthScroller` 接上 context direction（官方仅这两处 `useDirection()` 调用点） | `runtime.test.ts`（rtl locale 矩阵/dir 覆盖/响应式切换/官方示例 SSR）；`rtlWiring.test.ts`（useDirection call-site 审计 + 行为） |

### 3. 格式化用法审计（官方使用点 → 本仓库）

`grep -rn "useCollator|useListFormatter|Intl.DateTimeFormat|Intl.NumberFormat"` 官方组件源码后的逐一核对：

| 官方使用点 | 官方行为 | 本仓库状态 |
| --- | --- | --- |
| `Table/plugins/sortable/useTableSortableState.tsx:281` `useCollator(COLLATOR_OPTIONS)` | 表头排序用 Provider locale 的 Collator | ⚠️ `Table/plugins/sortable.ts` 用模块级 `new Intl.Collator(undefined,{numeric:true})`（运行时默认 locale）。`useTableSortableState` 是普通函数（非 setup 内 composable），改成 `useCollator()` 需要调用方保证 setup 语境 → 登记为待办（不影响现有排序语义，只影响非 en 排序） |
| `FileInput/FileInput.tsx:510` `useListFormatter()` + `formatFileSize` 的 number 参数 | 错误列表按 locale 连接；大小数字按 locale 格式化（1 位小数、无分组） | ✅ Wave 9 接线：`formatList(items, locale)` / `formatFileSize(bytes, locale)`（`Intl.NumberFormat(locale,{min/maxFractionDigits:1,useGrouping:false})` 等价 number skeleton）；`FileInput.vue` 用 `useLocale()` 传入（默认 'en' 保持向后兼容） |
| `TimeInput/TimeInput.tsx:525,1037` `useLocale()` | 显示/解析时间按 locale（12/24h、数字系统） | ✅ Wave 9 接线：`TimeInput.vue` 的 `LOCALE='en'` 常量改为 `useLocale()`，`resolveHourFormat/formatLocaleTime/parseLocaleTime` 全部传 `locale.value`；`ar-SA` SSR 输出 `٩:٣٠ ص` |
| `NumberInput/NumberInput.tsx:746` `useLocale()` | 可编辑文本/解析/拒绝消息按 locale；静息显示仍 `String(value)` | ✅ Wave 9 接线（同上，`LOCALE` → `useLocale()`）；静息值保持 `String(value)`（官方同款，避免本地数字破坏表单序列化） |
| `Calendar/Calendar.tsx:300,913,1342` `useLocale()` | 月标签/日格 aria-label/星期头按 locale（Intl 数字系统） | ✅ Wave 9 接线（原 `Calendar.i18n.ts` shim 删除）：`useComponentTranslator()` + `registerEnglishFallback(generated-english/Calendar)` + 真实 `useLocale()`；`ar-SA` 下月标签 `يناير ٢٠٢٦`、日格 aria `الأحد، ٢٨ ديسمبر ٢٠٢٥`（与官方 SSR 逐节点一致，见 §5） |
| `DateInput/*`（`useLocale` 于 Typed/Touch/Native/MonthScroller/MonthYearWheels） | 输入/触摸表面按 locale；MonthScroller 读 `useDirection()` | ⚠️ **仍缺**：`DateInput.date.ts` 的 `DATE_LOCALE='en'`、`DateInput.monthModel.ts` 的固定 `'en'` 格式化器（文件属 w9-calendar-systems / w9-temp-a 范围，避免并发冲突未改）。**已补**：MonthScroller 的 context direction（scrollLeft 负向换算 + 横向方向键互换）与触摸表面月份 chevron 镜像 |
| `PowerSearch/*`（`useLocale` ×4 + `formatFilterValue` 的 `Intl.NumberFormat(locale)`） | 过滤值/日期按 locale | ⚠️ `PowerSearch.i18n.ts` 仍为内联英文 shim（locale 固定 'en'）；登记待办 |
| `Timestamp/Timer/useSpeechRecognition`（`useLocale`） | 时间显示/语音语言按 locale | ⚠️ `Timestamp.vue`/`Timer.vue` 注释仍写「i18n 基础设施已移植（本组件尚未接线，G3），固定 'en'」；登记待办 |
| `utils/timeFormat.ts` / `utils/plainDate.ts` / `utils/calendarSystem.ts` | 时间/日期/日历格式化工具（locale 参数由调用方给） | 组件侧已按上表接线；工具层在各自组件目录逐字移植 |

### 4. RTL 接线覆盖（本任务实际改动 + 审计守护）

官方 `rtlStyles.mirror` / `rtlStyles.centerInline` 是**调用点**的 StyleX 组合（来自共享
`utils/rtlStyles.ts`），不在组件自己的 style spec 里 → `parity:css` 看不到。本任务新增
`i18n/rtlWiring.test.ts` 做源码级审计：官方每个 call site 都必须在对应组件目录里有等价
实现（`mirror` → `[dir=rtl]` 下的 `scaleX(-1)`；`centerInline` → 物理 `left/inset-inline-start:50%`
+ `translate(-50%)`），未移植表面用带原因的 allowlist（防遗漏也防过期）。

**本次接线/修复（8 个组件）**：

| 组件 | 接线点 | 说明 |
| --- | --- | --- |
| Pagination | 首/前/后/末 4 个 chevron | 原 `iconNode()` 已加 `astryx-pagination__rtl-mirror` 类但**没有 CSS 规则**（死类）；补 `:is([dir='rtl'] *) { transform: scaleX(-1) }` |
| SideNav | SideNavCollapseButton chevron | 原 `SideNav.vue` 里有 `.astryx-side-nav__chevron-mirror` 等 3 条规则，但 `SideNavCollapseButton.vue` 用的是另一套类名（**类名不匹配 → 样式从未生效**）；改回家族类名并补 RTL mirror 规则（mirror 在包裹 span，旋转在内层 Icon，官方同款分层） |
| TabList | 左右滚动按钮 chevron | 补 mirror 类 + `[dir=rtl]` 规则（边缘 fade 的 RTL 渐变原本已对齐） |
| DateInput | 触摸表面月份 chevron | 补 mirror 规则（官方 `TouchDateField.tsx` 两处） |
| DateTimeInput | 触摸表面月份 chevron | 补 mirror 规则（官方 `TouchDateTimeField.tsx` 两处） |
| CodeBlock | 折叠 chevron | 补 mirror 规则（官方 `CodeBlock.tsx` 把 mirror 放在 chevron 外层 span） |
| DropdownMenu | 子菜单触发行 caret | 补 mirror 规则（官方 `DropdownMenuSubMenu.tsx` 的 chevronRight Icon） |
| Calendar / TopNav | 既有接线核对 | 已有正确规则（Calendar navIcon、TopNav FeaturedCard link arrow），本次未改逻辑 |

**方向传播（context → 行为）**：

| 组件 | 官方点位 | 本仓库改动 |
| --- | --- | --- |
| DateInput/MonthScroller | `const isRTL = useDirection() === 'rtl'`；`scrollOffsetForRow`/`rowAtScrollOffset` 取负；`forward = isRTL ? ArrowLeft : ArrowRight` | 新增 `useDirection()` + 两个换算函数（`scrollOffsetForRow`/`rowAtScrollOffset`）+ 横向方向键互换 + `goToRow`/`onMounted`/`handleScroll` 全部走换算；行为测试：Provider `dir=rtl` 下 ArrowLeft = 后一天 |
| Markdown | `const direction = useDirection()`：根方向作用域 `{provider, around}`，嵌套块经 `innerDirectionScope` 收缩 | 原硬编码 `{provider:'ltr', around:'ltr'}` → 改为 computed 读 `useDirection()`（`renderContext.direction` 响应式） |
| Calendar（日格键盘） | 官方同样按 DOM 计算方向惰性互换左右 | 既有实现已正确（`getComputedStyle().direction === 'rtl'` → ArrowLeft/Right 互换）；补行为测试 |

**审计 allowlist（未移植表面，随对应子系统接线时移除）**：

| 组件 | 原因 |
| --- | --- |
| Resizable | 组件目录未移植（官方 `Resizable/ResizeHandle.tsx` 的 mirror/centerInline） |
| ContextMenu | 仅 bottom-sheet 呈现的头部返回按钮（adaptive 呈现未移植） |
| PowerSearch | 仅 `PowerSearchBottomSheet` 字段行 chevron（该行样式尚未落地） |
| DropdownMenu | 仅 bottom-sheet 返回按钮 / `MenuBottomSheetActionList`（子菜单 caret 已接线） |
| Table | 仅 rowExpansion 内联展开 chevron 的 transform 状态类（最小实现用 Button icon 字符串） |
| Markdown | 仅 `HeadingLinksRenderer` 的标题链接锚点定位（heading-links 插件未移植） |

### 5. 手工 RTL SSR 对比（官方 React vs Vue，带 Provider）

方法：与 parity:dom 同一套归一化（`scripts/parity/normalize.mjs`），两侧都用
`<Provider locale={ar-SA|he-IL} dir="rtl"><div dir="rtl">{component}</div></Provider>`
渲染后逐节点比较：

| fixture | ar-SA | he-IL | 结论 |
| --- | --- | --- | --- |
| Calendar（defaultValue=2026-01-15） | ✅ | ✅ | locale 日期格式化 + RTL 结构一致 |
| SideNav（默认） | ✅ | ✅ | 一致 |
| TopNav（默认） | ✅ | ✅ | 一致 |
| TabList（默认） | ✅ | ✅ | 一致 |
| DateInput（value=2026-01-15） | ✅ | ✅ | 最终复验一致（w9-calendar-systems 随后完成 DateInput 的 locale/calendar-aware 格式化：`١٥ يناير ٢٠٢٦`，与本任务 §3 审计结论对应） |
| Pagination（count=10,page=3） | ❌ | ❌ | 官方在可聚焦控件后渲染 `<template>` 占位（官方 tooltip 哨兵；本仓库 Tooltip 未移植，已在 Pagination parity 文档登记）——**与 RTL 无关**，en 下同样差异（L2 fixtures 不覆盖该变体故 parity:dom 仍绿） |

结论：**在 RTL locale 下，已接线组件的 DOM 与官方一致（12 组 fixture：10 ✅）**；
唯一 ❌ 是已登记的非-RTL 欠账（Pagination 的 Tooltip 哨兵），不是方向接线缺陷。

**已固化为自动化回归**：`i18n/rtlWiring.test.ts` 的「RTL locale 下与官方 React SSR
的 DOM 对照」用同一套 `normalize.mjs` 对 `ar-SA` / `he-IL` 分别渲染
Calendar / SideNav / TopNav / TabList（Provider + `<div dir>` 包裹）并与官方逐节点比较，
2 组 fixture 全部一致；Pagination / DateInput 的两个已知差异按上述结论登记（不纳入断言）。

### 6. 验收结果（本任务）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/i18n packages/core/src/components/InternationalizationProvider
# 118 passed（i18n 102：messageFormat 22 / resolve 12 / i18n composables 33 / runtime 23 / rtlWiring 12；Provider 16）
node_modules/.bin/vitest run packages/core/src/components/Calendar packages/core/src/components/Pagination \
  packages/core/src/components/SideNav packages/core/src/components/TopNav packages/core/src/components/TabList \
  packages/core/src/components/DateInput packages/core/src/components/DateTimeInput
# 全绿（Calendar 28 / Pagination 9 / SideNav 13+10 / TopNav / TabList / DateInput 51 / DateTimeInput）
node scripts/parity/parity-dom.mjs Calendar Pagination SideNav TopNav TabList InternationalizationProvider \
  DropdownMenu CodeBlock Markdown FileInput TimeInput NumberInput
# ✅ 234 fixtures / 0 ❌ · 组件 12/12（RTL 接线不改变 LTR fixture）
node scripts/parity/parity-dom.mjs        # 全量：✅ 2420 fixtures / ❌ 0（173/176 组件，3 个官方无对应组件 n/a）
node scripts/parity/parity-css.mjs Calendar DateInput Pagination SideNav TabList TopNav DropdownMenu CodeBlock Markdown
# 9/9 无 ❌（2 个既有 ⚠️ 声明面占位 / 2 个 n/a 登记不变）
node scripts/audit-contract.mjs   # 0 阻塞项
```

### 7. 仍缺项（登记，供 Lead 排期）

| 项 | 说明 |
| --- | --- |
| DateInput / Timestamp / Timer 的 locale 接线 | ✅ 已接线（2026-11-25）：三者均走共享 `useLocale()`；PowerSearch 仍为 shim（W10-A02） |
| Table sortable 的 Provider locale 排序 | `useTableSortableState` 需改为 setup 内 composable（或增加 locale/collator 入参） |
| Table rowExpansion 内联 chevron RTL | 最小实现未移植官方 transform 状态类 |
| 剩余英文 shim（**TEMP-PENDING，W10-A02**） | `FileInput` / `PowerSearch` / `Selector` / `CommandPalette` / `Carousel` / `Chat` / `Citation` / `Tokenizer` / `Calendar` / `TreeList` 等（文本接线，非方向） |
| 根 barrel / package exports | 新增 i18n 导出（`resolveDefaultLocale` 等）需 Lead 跑 `gen:index`；`packages/core/package.json` 的 `./i18n` 子路径导出仍是 Lead 待办 |

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。