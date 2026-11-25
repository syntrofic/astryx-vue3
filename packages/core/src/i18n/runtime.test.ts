// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * i18n 运行时行为测试（Wave 9 补齐）：
 * - realm 级跨副本共享（englishFallback / defaultTranslator / InjectionKey）
 * - 默认 locale 推断（navigator.languages → navigator.language → 'en'，SSR 安全）
 * - shipped catalog 的懒加载触发时机与缓存（不调用不加载；并发只加载一次）
 * - formatter 行为（useCollator / useListFormatter 随 Provider locale 切换）
 * - 方向推导（getLocaleDirection / useDirection / Provider dir）
 *
 * 与 i18n.test.ts 的分工：那边覆盖 composable 的常规语义；本文件专门回归
 * 「运行时行为」里容易退化的共享/推断/懒加载/方向切换。
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import InternationalizationProvider from '../components/InternationalizationProvider/InternationalizationProvider.vue';
import {
  __resetEnglishFallbackForTests,
  englishFallback,
  registerEnglishFallback,
} from './englishFallback';
import {registerFullEnglishFallback} from './fullEnglishFallback';
import {
  __resetLocaleLoaderCacheForTests,
  isLocaleCatalogLoaded,
  isShippedLocale,
  loadLocaleCatalog,
  resolveShippedLocale,
  shippedLocaleLoaders,
} from './localeLoaders';
import {
  getNavigatorLocale,
  resolveDefaultLocale,
} from './defaultLocale';
import {getLocaleDirection} from './getLocaleDirection';
import {useCollator, useDirection, useListFormatter, useLocale} from './index';
import {formatFileSize} from '../components/FileInput/FileInput.format';
import {formatList} from '../components/FileInput/FileInput.format';

beforeEach(() => {
  __resetLocaleLoaderCacheForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function cleanSsr(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function ssrRender(node: ReturnType<typeof h>): Promise<string> {
  return renderToString(createSSRApp({render: () => node})).then(cleanSsr);
}

function ssrWithProvider(
  providerProps: Record<string, unknown>,
  child: Component,
  childProps?: Record<string, unknown>,
): Promise<string> {
  return ssrRender(
    h(
      InternationalizationProvider as Component,
      providerProps,
      {default: () => h(child, childProps)},
    ),
  );
}

// ---------------------------------------------------------------------------
// realm 级跨副本共享（官方 utils/sharedRealm / sharedContext 的 Vue 等价物）
// ---------------------------------------------------------------------------

describe('realm 级跨副本共享', () => {
  it('englishFallback 注册表在模块副本之间共享（Symbol.for 槽）', async () => {
    const key = '@astryx.test.realmShared';
    try {
      vi.resetModules();
      const copyA = await import('./englishFallback');
      copyA.registerEnglishFallback({[key]: 'Shared English'});

      vi.resetModules();
      const copyB = await import('./englishFallback');
      // B 是全新的模块实例（不同闭包），但读到同一张 realm 表。
      expect(copyB.englishFallback[key]).toBe('Shared English');
      expect(copyB.englishFallback).toBe(copyA.englishFallback);
    } finally {
      // 恢复共享表，避免影响本文件后续用例。
      vi.resetModules();
      delete (englishFallback as Record<string, string>)[key];
      registerFullEnglishFallback();
    }
  });

  it('defaultTranslator 槽在模块副本之间共享（无 Provider 上下文可翻译）', async () => {
    vi.resetModules();
    // 加载会翻译的模块 → 填充 realm 级 defaultTranslator 槽。
    await import('./translatingContext');
    vi.resetModules();
    const copyB = await import('./InternationalizationContext');
    expect(
      copyB.DEFAULT_INTERNATIONALIZATION_CONTEXT.translate(
        '@astryx.pagination.next',
        undefined,
      ),
    ).toBe('Go to next page');
  });

  it('InjectionKey 是 realm 级 Symbol：跨副本的 Provider 能覆盖另一副本的 inject', async () => {
    // A 副本：Provider 组件；B 副本：消费者 composables。
    vi.resetModules();
    const copyAProvider = (
      await import(
        '../components/InternationalizationProvider/InternationalizationProvider.vue'
      )
    ).default;
    vi.resetModules();
    const copyB = await import('./index');

    const Probe = defineComponent({
      setup() {
        const locale = copyB.useLocale();
        const direction = copyB.useDirection();
        return () => `${locale.value}|${direction.value}`;
      },
    });

    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            copyAProvider as Component,
            {locale: 'ar-SA'},
            {default: () => h(Probe)},
          ),
      }),
    );
    expect(cleanSsr(html)).toBe('ar-SA|rtl');
  });
});

// ---------------------------------------------------------------------------
// 默认 locale 推断（navigator.language，SSR 安全）
// ---------------------------------------------------------------------------

describe('默认 locale 推断', () => {
  it('优先 navigator.languages 的第一个可用 tag', () => {
    vi.stubGlobal('navigator', {
      languages: ['he-IL', 'en-US'],
      language: 'en-US',
    });
    expect(getNavigatorLocale()).toBe('he-IL');
    expect(resolveDefaultLocale()).toBe('he-IL');
  });

  it('跳过非法/空 tag，继续看偏好列表', () => {
    vi.stubGlobal('navigator', {
      languages: ['', 'not a locale', 'ja-JP'],
      language: 'en-US',
    });
    expect(resolveDefaultLocale()).toBe('ja-JP');
  });

  it('languages 为空时回退 navigator.language', () => {
    vi.stubGlobal('navigator', {languages: [], language: 'pt-BR'});
    expect(resolveDefaultLocale()).toBe('pt-BR');
  });

  it('无 navigator（SSR / worker）或没有可用值时回退 en', () => {
    vi.stubGlobal('navigator', undefined);
    expect(getNavigatorLocale()).toBeUndefined();
    expect(resolveDefaultLocale()).toBe('en');

    vi.stubGlobal('navigator', {languages: ['x'], language: ''});
    expect(resolveDefaultLocale()).toBe('en');

    vi.stubGlobal('navigator', {});
    expect(resolveDefaultLocale()).toBe('en');
  });
});

// ---------------------------------------------------------------------------
// shipped catalog 懒加载的实际触发时机
// ---------------------------------------------------------------------------

describe('shipped catalog 懒加载', () => {
  it('resolveShippedLocale：精确命中 + 大小写规范化，不做任何 import()', () => {
    expect(resolveShippedLocale('fr-FR')).toBe('fr-FR');
    expect(resolveShippedLocale('fr-fr')).toBe('fr-FR');
    expect(resolveShippedLocale('pt-PT')).toBe('pt-PT');
    expect(resolveShippedLocale('ar-SA')).toBe('ar-SA');
    expect(resolveShippedLocale('pseudo')).toBe('pseudo');
    // 未 ship 的父语言/非法输入 → undefined
    expect(resolveShippedLocale('fr')).toBeUndefined();
    expect(resolveShippedLocale('pt')).toBeUndefined();
    expect(resolveShippedLocale('xx-YY')).toBeUndefined();
    expect(resolveShippedLocale('')).toBeUndefined();
    // 解析是纯同步查表：不会触发加载。
    expect(isLocaleCatalogLoaded('fr-FR')).toBe(false);
    expect(isShippedLocale('fr-FR')).toBe(true);
    expect(isShippedLocale('fr')).toBe(false);
  });

  it('首次 loadLocaleCatalog 才 import()，之后命中缓存（并发只加载一次）', async () => {
    expect(isLocaleCatalogLoaded('ja-JP')).toBe(false);
    const [first, second] = await Promise.all([
      loadLocaleCatalog('ja-JP'),
      loadLocaleCatalog('ja-JP'),
    ]);
    expect(first).toBeDefined();
    expect(second).toBe(first); // 同一个模块实例
    expect(isLocaleCatalogLoaded('ja-JP')).toBe(true);

    // 再次调用不再走动态 import（复用缓存的 Promise/模块）。
    const third = await loadLocaleCatalog('ja-JP');
    expect(third).toBe(first);
  });

  it('未 ship 的 locale 返回 undefined，调用方回退 en', async () => {
    await expect(loadLocaleCatalog('fr')).resolves.toBeUndefined();
    await expect(loadLocaleCatalog('xx-YY')).resolves.toBeUndefined();
    expect(isLocaleCatalogLoaded('fr')).toBe(false);
  });

  it('en catalog 随包静态加载（官方把 en 打进主包）', async () => {
    const en = await loadLocaleCatalog('en');
    expect(en).toBeDefined();
    expect(en?.['@astryx.pagination.next']).toBe('Go to next page');
  });

  it('静态加载器与懒加载返回同一份模块实例', async () => {
    const lazy = await loadLocaleCatalog('fr-FR');
    const direct = await shippedLocaleLoaders['fr-FR']();
    expect(lazy).toBe(direct);
  });
});

// ---------------------------------------------------------------------------
// formatter 行为（locale 驱动的组件级使用）
// ---------------------------------------------------------------------------

describe('formatter 随 Provider locale 生效', () => {
  const CollatorProbe = defineComponent({
    props: {left: {type: String, required: true}, right: {type: String, required: true}},
    setup(props) {
      const collator = useCollator();
      return () => String(collator.value.compare(props.left, props.right));
    },
  });

  const ListProbe = defineComponent({
    setup() {
      const formatList = useListFormatter();
      return () => formatList(['a', 'b', 'c']);
    },
  });

  it('useCollator 使用 Provider locale（sv-SE 的 ä 排在 z 之后）', async () => {
    const sv = await ssrWithProvider({locale: 'sv-SE'}, CollatorProbe, {
      left: 'ä',
      right: 'z',
    });
    const en = await ssrWithProvider({locale: 'en'}, CollatorProbe, {
      left: 'ä',
      right: 'z',
    });
    expect(sv).toBe(String(new Intl.Collator('sv-SE').compare('ä', 'z')));
    expect(en).toBe(String(new Intl.Collator('en').compare('ä', 'z')));
    expect(sv).not.toBe(en);
  });

  it('useListFormatter 使用 Provider locale（en 与 ja-JP 的连接符不同）', async () => {
    const en = await ssrWithProvider({locale: 'en'}, ListProbe);
    const ja = await ssrWithProvider({locale: 'ja-JP'}, ListProbe);
    const expected = (locale: string) =>
      new Intl.ListFormat(locale, {type: 'conjunction', style: 'narrow'}).format([
        'a',
        'b',
        'c',
      ]);
    expect(en).toBe(expected('en'));
    expect(ja).toBe(expected('ja-JP'));
    expect(ja).toBe('a、b、c');
  });

  it('locale 响应式切换时 collator / list formatter 重建（不缓存旧 locale）', async () => {
    const locale = ref('sv-SE');
    const Probe = defineComponent({
      setup() {
        const collator = useCollator();
        const formatList = useListFormatter();
        const current = useLocale();
        return () =>
          `${current.value}|${collator.value.compare('ä', 'z')}|${formatList([
            'a',
            'b',
          ])}`;
      },
    });
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            InternationalizationProvider as Component,
            {locale: locale.value},
            {default: () => h(Probe)},
          ),
      }),
    );
    const before = wrapper.text();
    locale.value = 'en';
    await nextTick();
    const after = wrapper.text();
    wrapper.unmount();
    expect(before.startsWith('sv-SE|')).toBe(true);
    expect(after.startsWith('en|')).toBe(true);
    expect(before.split('|')[1]).toBe(
      String(new Intl.Collator('sv-SE').compare('ä', 'z')),
    );
    expect(after.split('|')[1]).toBe(
      String(new Intl.Collator('en').compare('ä', 'z')),
    );
  });
});

// ---------------------------------------------------------------------------
// 组件级格式化使用点（官方 useLocale / Intl.* 的审计回归）
// ---------------------------------------------------------------------------

describe('组件级 locale 格式化（Provider 驱动）', () => {
  it('Calendar 的月份标签与日格 aria-label 用 Provider locale 格式化', async () => {
    const Calendar = (await import('../components/Calendar/Calendar.vue')).default;
    const html = await ssrWithProvider({locale: 'ar-SA'}, Calendar, {
      defaultValue: '2026-01-15',
    });
    // 阿拉伯语月份名 + Arabic-Indic 数字（Intl.DateTimeFormat('ar-SA') 产物）。
    expect(html).toContain('يناير');
    expect(html).toMatch(/[\u0660-\u0669]/);
    expect(html).toContain('الأحد'); // 星期的阿拉伯语名称（日格 aria-label）
    // en 下保持英文（无 Provider 的默认语境）。
    const enHtml = await ssrWithProvider({locale: 'en'}, Calendar, {
      defaultValue: '2026-01-15',
    });
    expect(enHtml).toContain('January 2026');
    expect(enHtml).not.toMatch(/[\u0660-\u0669]/);
  });

  it('TimeInput 的显示值用 Provider locale 格式化', async () => {
    const TimeInput = (await import('../components/TimeInput/TimeInput.vue')).default;
    const ar = await ssrWithProvider({locale: 'ar-SA'}, TimeInput, {
      label: 't',
      value: '09:30',
    });
    const en = await ssrWithProvider({locale: 'en'}, TimeInput, {
      label: 't',
      value: '09:30',
    });
    expect(ar).toMatch(/[\u0660-\u0669]/); // ٩:٣٠ ص
    expect(en).toContain('9:30 AM');
    expect(en).not.toMatch(/[\u0660-\u0669]/);
  });

  it('FileInput 的文件大小/错误列表格式化跟随 locale', () => {
    // 数字用 Intl.NumberFormat（1 位小数、无分组），阿拉伯语下是 Arabic-Indic 数字。
    expect(formatFileSize(1024 * 1024, 'en')).toBe('1.0 MB');
    expect(formatFileSize(1024 * 1024, 'ar-SA')).toMatch(/[\u0660-\u0669]/);
    // 列表连接符用 narrow conjunction。
    expect(formatList(['a', 'b'], 'en')).toBe('a, b');
    expect(formatList(['a', 'b'], 'ja-JP')).toBe('a、b');
    // 未提供 locale 时保持官方默认语境 'en'（向后兼容）。
    expect(formatList(['a', 'b'])).toBe('a, b');
  });

  it('NumberInput：静息显示与官方一致（String(value)），locale 参与可编辑文本/解析', async () => {
    const NumberInput = (await import('../components/NumberInput/NumberInput.vue')).default;
    // 官方 formattedValue = formatValue?.(value) ?? String(value)：ar-SA 静息仍是
    // ASCII 数字（locale 只影响聚焦时的可编辑文本与解析，避免静息态被本地数字
    // 破坏表单序列化）。
    const html = await ssrWithProvider({locale: 'ar-SA'}, NumberInput, {
      label: 'n',
      value: 1234.5,
    });
    expect(html).toContain('value="1234.5"');
  });
});

// ---------------------------------------------------------------------------
// 方向推导与传播
// ---------------------------------------------------------------------------

describe('方向推导与 dir 传播', () => {
  it('RTL 语言得到 rtl，其余 ltr，非法输入回退 ltr', () => {
    for (const tag of ['ar', 'ar-SA', 'he', 'he-IL', 'fa', 'ur', 'ps']) {
      expect(getLocaleDirection(tag)).toBe('rtl');
    }
    for (const tag of ['en', 'en-US', 'fr-FR', 'zh-CN', 'ja-JP', 'de']) {
      expect(getLocaleDirection(tag)).toBe('ltr');
    }
    expect(getLocaleDirection('')).toBe('ltr');
    expect(getLocaleDirection('not a locale')).toBe('ltr');
  });

  it('Provider 由 locale 推导 direction；dir prop 覆盖推导', async () => {
    const Probe = defineComponent({
      setup() {
        return () => useDirection().value;
      },
    });
    expect(await ssrWithProvider({locale: 'ar-SA'}, Probe)).toBe('rtl');
    expect(await ssrWithProvider({locale: 'he-IL'}, Probe)).toBe('rtl');
    expect(await ssrWithProvider({locale: 'en'}, Probe)).toBe('ltr');
    expect(
      await ssrWithProvider({locale: 'en', dir: 'rtl'}, Probe),
    ).toBe('rtl');
    expect(
      await ssrWithProvider({locale: 'ar-SA', dir: 'ltr'}, Probe),
    ).toBe('ltr');
  });

  it('SSR：Provider 与官方文档示例一样由使用方在包裹元素输出 dir（Provider 自身不产出 DOM）', async () => {
    // 官方文档示例：<Provider locale={locale} dir={dir}><div dir={dir}>{…}</div></Provider>
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'ar-SA', dir: getLocaleDirection('ar-SA')},
        {
          default: () => [
            h('div', {dir: getLocaleDirection('ar-SA')}, [
              h(
                defineComponent({
                  setup() {
                    return () => useLocale().value;
                  },
                }),
              ),
            ]),
          ],
        },
      ),
    );
    // 官方 SSR 同样是「只有使用方的 div，dir 由使用方输出」。
    expect(html).toBe('<div dir="rtl">ar-SA</div>');
  });

  it('响应式：Provider 切换 rtl/ltr locale 时 useDirection 更新', async () => {
    const locale = ref('ar-SA');
    const Probe = defineComponent({
      setup: () => () => useDirection().value,
    });
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            InternationalizationProvider as Component,
            {locale: locale.value},
            {default: () => h(Probe)},
          ),
      }),
    );
    expect(wrapper.text()).toBe('rtl');
    locale.value = 'en';
    await nextTick();
    expect(wrapper.text()).toBe('ltr');
    wrapper.unmount();
  });
});

// 注册的英文表在文件末尾恢复，避免影响其它测试文件（isolation 模式下其实独立）。
afterEach(() => {
  __resetEnglishFallbackForTests();
  registerFullEnglishFallback();
});
