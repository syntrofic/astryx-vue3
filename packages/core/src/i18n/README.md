# `@syntrofic/core/i18n` — 国际化基础设施（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` 的 `src/i18n/`（顶层 `.ts/.tsx` 21 个文件 1209 行 +
> `generated-locales/` 31 份 catalog 13899 行 + `generated-english/` 122 份 2025 行）。
> 一致性报告：[docs/parity/InternationalizationProvider.md](../../../../docs/parity/InternationalizationProvider.md)。

本目录是 i18n 的**非视觉基础设施**：React Context → Vue `provide/inject`，
hooks → composables，`intl-messageformat` → 无依赖的等价子集实现。
Provider 组件按本仓库「组件=目录」约定位于
[`components/InternationalizationProvider/`](../components/InternationalizationProvider/)。

## 1. 目录结构

| 文件 | 角色 |
| --- | --- |
| `types.ts` / `translator.ts` | `Locale` / `Catalog` / `MessageEntry` / `RuntimeCatalog` / `MessagesByLocale` / `ProviderMessagesByLocale` / `Overrides`；`Translator` 注入接口 |
| `realm.ts` | **realm 级共享槽**（`sharedKey`/`realmValue`/`sharedState`/`sharedMap`），官方 `utils/sharedRealm.ts` 在 i18n 侧的最小等价物：多份 `@syntrofic/core` 副本共享同一份 context key / 英文表 / translator 槽 / 懒加载缓存 |
| `defaultLocale.ts` | SSR 安全的默认 locale 推断：`navigator.languages[0]` → `navigator.language` → `'en'`（`resolveDefaultLocale` / `getNavigatorLocale`） |
| `messageFormat.ts` | **ICU MessageFormat 子集**（number / plural 与 selectordinal 含 `=N`·`offset`·`#`·嵌套 / select / 引号转义）；替代官方 `intl-messageformat` 依赖（禁止新增依赖） |
| `resolve.ts` | 查找顺序（override → catalog → 区域链 → shipped en → key）+ `getResolve` / `resolveLocaleChain` |
| `englishFallback.ts` / `fullEnglishFallback.ts` | shipped 英文回退注册表；`registerFullEnglishFallback()` 注册整份 `en` catalog |
| `defaultTranslator.ts` | 无 Provider 上下文的 translator 槽（由 `translatingContext` 填充） |
| `InternationalizationContext.ts` | `InjectionKey<ComputedRef<InternationalizationContextValue>>`、默认英文上下文、`injectInternationalizationContext()` |
| `translatingContext.ts` / `publicContext.ts` | 官方同构拆分：会翻译的模块 / 公开导出（后者注册整份英文） |
| `firstStrongDirection.ts` | 文本首个强方向字符（Markdown 等按自身文本方向渲染用），逐字移植 |
| `getLocaleDirection.ts` | `Intl.Locale.getTextInfo()` → `'ltr' \| 'rtl'`（服务端安全） |
| `calendarTypes.ts` / `calendarSystem.ts` | `CalendarSystem` 16 值元数据；官方 `utils/calendarSystem.ts` 全量等价物（月份定位/月年步进/标签与数字格式化），16 种 ECMA-402 历法纯 TS 实现、不依赖 Temporal |
| `calendarMath.ts` + `calendarData.*.ts` | Gregorian ISO ↔ 历法年月日引擎（JDN / 波斯历 / 希伯来历 / tabular+Umm al-Qura 伊斯兰历 / 印度历 / Coptic–Ethiopic / Chinese–Dangi 数据表），monthCode、reject/constrain |
| `calendarDateParser.ts` | 官方 `utils/calendarDateParser.ts` 逐行移植：任意 locale+calendar 的 lexicon、键入解析（月名/数字/闰月/年号）、`formatCalendarDateText`/`formatCalendarDateHint`/`calendarDisplayName` |
| `plainDate.ts` / `dateTypes.ts` / `unicodeDigits.ts` / `characters.ts` / `standaloneMonthCapitals.ts` | 官方共享日期工具（PlainDate 算术、TS 版精确格式化、Unicode 数字归一） |
| `useCalendarSystem.ts` | Provider 感知的历法解析（自身 prop → Provider → gregory；未知标识 warnOnce 回退） |
| `useLocale.ts` / `useDirection.ts` / `useCollator.ts` / `useListFormatter.ts` | Provider 感知 composables |
| `useTranslator.ts` / `useComponentTranslator.ts` | 公开 / 组件内部 translator（后者只注册自己命名的英文） |
| `localeLoaders.ts` | `SHIPPED_LOCALES` + `shippedLocaleLoaders`（31 份 catalog 的按需 `import()` 表，Vue 版便捷面）+ `resolveShippedLocale` / `isShippedLocale` / `loadLocaleCatalog` / `isLocaleCatalogLoaded`（懒加载触发时机与 realm 级缓存） |
| `generated-locales/` | 官方 31 份 runtime catalog，逐字节 vendor（en + pseudo + 29 语言） |
| `generated-english/` | 官方 122 份 per-component 英文 map，逐字节 vendor（供组件按官方模式注册） |

## 2. 公开 API（`i18n/index.ts`）

与官方 `@astryxdesign/core/i18n` 一致的公开面：

- `InternationalizationProvider`（组件，从 `components/InternationalizationProvider` 导出；
  根 barrel 统一导出）
- `useTranslator` / `useLocale` / `useCollator` / `useDirection`
- `getLocaleDirection`
- 类型：`Translator`、`CalendarSystem`、`Locale`、`Catalog`、`MessageEntry`、`RuntimeCatalog`、
  `MessagesByLocale`、`ProviderMessagesByLocale`、`Overrides`、`InternationalizationContextValue`
- `InternationalizationContext`（Vue 版为 `InjectionKey` 的别名）

Vue 版额外导出（官方为内部或不存在）：

- `useComponentTranslator` + `registerEnglishFallback`：供已移植组件把硬编码英文换成 catalog key
- `useListFormatter`、`useCalendarSystem`、`resolveCalendarSystem`、`resolveShownCalendar`、
  `isCalendarSystem`、`isCalendarSystemAvailable`、`isGregorianAligned`、`CALENDAR_SYSTEMS`
  （历法运算/格式化函数按官方做法留在 i18n 内部模块，组件以私有路径引用；公开面只导出元数据与 hook）
- `firstStrongDirection`、`hasStrongRightToLeft`
- `getResolve`、`resolveLocaleChain`、`formatMessage`
- `resolveDefaultLocale`、`getNavigatorLocale`（locale 推断）
- `resolveShippedLocale`、`isShippedLocale`、`loadLocaleCatalog`、`isLocaleCatalogLoaded`（catalog 懒加载）
- `englishFallback`、`registerFullEnglishFallback`、`defaultTranslator`
- `SHIPPED_LOCALES`、`shippedLocaleLoaders`、`enCatalog`

> 根 barrel `packages/core/src/index.ts` 由 Lead 的 `scripts/gen-index.mjs` 生成；该脚本的
> `MODULE_DIRS` 目前只含 `utils/composables/theme`，需 Lead 增加 `{dir: 'i18n', note: '国际化'}`
> 后 i18n hooks 才会出现在 `@syntrofic/core` 顶层（组件本身会被自动扫描到）。
> `packages/core/package.json` 的 `exports` 也建议增加 `"./i18n"` 与
> `"./locales/*.generated"` 子路径（见 parity 文档「Lead 待办」）。

## 3. 用法

```vue
<script setup lang="ts">
import {InternationalizationProvider} from '@syntrofic/core/InternationalizationProvider';
import {useTranslator, useLocale} from '@syntrofic/core/i18n';
import frFR from '@syntrofic/core/i18n/generated-locales/fr-FR.generated';

const t = useTranslator();       // 在子组件里使用
const locale = useLocale();      // ComputedRef<Locale>
</script>

<template>
  <InternationalizationProvider locale="fr-FR" :messages="{'fr-FR': frFR}">
    <button>{{ t('@astryx.pagination.next') }}</button>
  </InternationalizationProvider>
</template>
```

组件内部（官方模式，只注册自己命名的英文）：

```ts
import {registerEnglishFallback, useComponentTranslator} from '@syntrofic/core/i18n';
import english from '@syntrofic/core/i18n/generated-english/Button/Button.generated';

registerEnglishFallback(english);

function useButtonText() {
  const t = useComponentTranslator();
  return () => t('@astryx.button.loading');
}
```

## 4. Vue 语义差异

| 项 | 官方 | Vue 版 |
| --- | --- | --- |
| context | `createContext` + `use()` | `InjectionKey` + `inject()`；值为 `ComputedRef` |
| `useLocale` 等返回 | 值 | `ComputedRef`（响应 Provider props 变化） |
| translator 函数 | 每次渲染取得绑定值 | 稳定函数，调用时读当前上下文 |
| Provider 组件位置 | `src/i18n/InternationalizationProvider.tsx` | `components/InternationalizationProvider/`（组件=目录约定） |
| ICU 解析 | `intl-messageformat@^11` | 自研等价子集（见 `messageFormat.ts` 文件头） |
| 跨副本共享 | `sharedRealm/sharedContext`（`Symbol.for` realm 槽） | `i18n/realm.ts` 的 `Symbol.for('@syntrofic/core/.../v1')` 槽：InjectionKey / englishFallback / defaultTranslator / catalog 缓存跨副本共享（命名空间换成本仓库包名） |
| 默认 locale | 无默认（Provider 的 `locale` 必填，官方从不读 `navigator.language`） | **Vue 扩展**：Provider 的 `locale` 可省略 → `resolveDefaultLocale()`（navigator → en；SSR `en`） |
| DOM `dir` | Provider 不写；官方要求使用方在 `<html>`/包裹元素上自行设置 | 同官方：Provider 不渲染 DOM、不写 `dir`；方向经 context `direction` 传播，视觉镜像由祖先 `[dir=rtl]` 的 CSS 触发 |
| 日历运算 | `utils/calendarSystem.ts` 全量，依赖 `Temporal` | `i18n/calendarSystem.ts` 全量等价物 + `calendarMath.ts` 纯 TS 历法引擎；16 种 ECMA-402 历法（TEMP-PENDING 已清），以宿主 Intl/ICU 交叉验证 |
| locale → 默认历法 | **不映射**：省略 Provider `calendar` 时恒为 `gregory`，locale 与 `-u-ca-` 关键字都不选择历法（官方文档语义） | 同官方：`useCalendarSystem(undefined)` → Provider calendar（默认 gregory）；locale 只影响月名/数字系统/年号等格式化 |

## 5. 验收

```bash
node_modules/.bin/vitest run packages/core/src/i18n packages/core/src/components/InternationalizationProvider
# 208 passed（2026-11-27 复跑：i18n 目录 192 = messageFormat 30 / resolve 12 /
#   i18n composables 34 / runtime 23 / rtlWiring 12 / calendarMath 81；Provider 16）
node scripts/parity/parity-dom.mjs InternationalizationProvider   # ✅ 6/6
```

运行时行为的重点回归（`runtime.test.ts` / `rtlWiring.test.ts`）：

- realm 级跨副本共享（`englishFallback` / `defaultTranslator` / InjectionKey）；
- 默认 locale 推断（`navigator.languages` → `navigator.language` → `en`，SSR 安全）；
- catalog 懒加载触发时机（首次 `loadLocaleCatalog` 才 `import()`；并发只加载一次；realm 级缓存）；
- formatter 行为（`useCollator` / `useListFormatter` 随 Provider locale 切换）；
- 组件级 locale 格式化（Calendar 月份/aria-label、TimeInput 显示值、FileInput 大小/列表、NumberInput 静息值）；
- RTL 接线审计（官方全部 `rtlStyles.mirror`/`centerInline` call site vs 本仓库实现）与方向行为
  （MonthScroller / Calendar 键盘互换）。
