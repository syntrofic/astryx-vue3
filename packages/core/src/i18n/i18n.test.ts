// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * i18n composables / 辅助函数集成测试：
 * - getLocaleDirection / firstStrongDirection
 * - useLocale / useDirection / useTranslator / useCollator / useListFormatter /
 *   useCalendarSystem 在 Provider 内外的行为
 * - shipped catalog 的静态 + 懒加载路径（fr-FR / zh-CN / pseudo …）
 * - 无 Provider 的英文回退、overrides、区域 locale 链
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
  type PropType,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import InternationalizationProvider from '../components/InternationalizationProvider/InternationalizationProvider.vue';
import {__resetForTests} from './resolve';
import {
  CALENDAR_SYSTEMS,
  SHIPPED_LOCALES,
  enCatalog,
  firstStrongDirection,
  getLocaleDirection,
  getResolve,
  hasStrongRightToLeft,
  isCalendarSystem,
  isCalendarSystemAvailable,
  isGregorianAligned,
  shippedLocaleLoaders,
  registerEnglishFallback,
  useCalendarSystem,
  useCollator,
  useComponentTranslator,
  useDirection,
  useListFormatter,
  useLocale,
  useTranslator,
  type CalendarSystem,
} from './index';
import frFR from './generated-locales/fr-FR.generated';
import zhCN from './generated-locales/zh-CN.generated';
import kbdEnglish from './generated-english/Kbd/Kbd.generated';

beforeEach(() => {
  __resetForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/**
 * SSR 输出里 Vue 会为插槽/多根节点注入 `<!--[-->` 片段标记；与 parity:dom 的
 * 归一化规则一致，断言前去除注释节点。
 */
function cleanSsr(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function ssrRender(node: ReturnType<typeof h>): Promise<string> {
  const app = createSSRApp({render: () => node});
  return renderToString(app).then(cleanSsr);
}

/** SSR 渲染 Provider + 子组件（可选子组件 props）。 */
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

const LocaleDirectionProbe = defineComponent({
  setup() {
    const locale = useLocale();
    const direction = useDirection();
    return () => `${locale.value}|${direction.value}`;
  },
});

/** 用 useTranslator 渲染一条 catalog key。 */
const TranslatorProbe = defineComponent({
  props: {
    messageKey: {type: String, required: true},
    values: {
      type: Object as PropType<Record<string, unknown>>,
      default: undefined,
    },
  },
  setup(props) {
    const translate = useTranslator();
    return () => translate(props.messageKey, props.values);
  },
});

const CollatorProbe = defineComponent({
  props: {
    left: {type: String, required: true},
    right: {type: String, required: true},
  },
  setup(props) {
    const collator = useCollator({numeric: true});
    return () => String(collator.value.compare(props.left, props.right));
  },
});

const ListProbe = defineComponent({
  setup() {
    const format = useListFormatter();
    return () => format(['a', 'b', 'c']);
  },
});

const CalendarProbe = defineComponent({
  props: {
    calendar: {type: String as PropType<CalendarSystem>, default: undefined},
    source: {type: String, default: 'test'},
  },
  setup(props) {
    const calendar = useCalendarSystem(props.calendar, props.source);
    return () => calendar.value;
  },
});

// ---------------------------------------------------------------------------
// getLocaleDirection / firstStrongDirection
// ---------------------------------------------------------------------------

describe('getLocaleDirection', () => {
  it.each([
    ['en', 'ltr'],
    ['fr-FR', 'ltr'],
    ['zh-CN', 'ltr'],
    ['ar-SA', 'rtl'],
    ['he-IL', 'rtl'],
    ['fa-IR', 'rtl'],
  ])('%s → %s', (locale, expected) => {
    expect(getLocaleDirection(locale)).toBe(expected);
  });

  it('非法 locale 回退 ltr（不抛错）', () => {
    expect(getLocaleDirection('not a locale!!')).toBe('ltr');
  });
});

describe('firstStrongDirection', () => {
  it('按第一个强方向字符判定', () => {
    expect(firstStrongDirection('Hello')).toBe('ltr');
    expect(firstStrongDirection('שלום')).toBe('rtl');
    expect(firstStrongDirection('مرحبا')).toBe('rtl');
    expect(firstStrongDirection('123 שלום')).toBe('rtl');
    expect(firstStrongDirection('abc שלום')).toBe('ltr');
  });

  it('没有强方向字符时返回 null（弱字符 / 空文本）', () => {
    expect(firstStrongDirection('')).toBeNull();
    expect(firstStrongDirection('123 !?')).toBeNull();
    expect(firstStrongDirection('١٢٣')).toBeNull();
  });

  it('跳过前导组合标记（标记继承基字符方向）', () => {
    expect(firstStrongDirection('\u05B0שלום')).toBe('rtl');
  });

  it('hasStrongRightToLeft 任意位置检测', () => {
    expect(hasStrongRightToLeft('abc שלום')).toBe(true);
    expect(hasStrongRightToLeft('abc')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Provider 上下文
// ---------------------------------------------------------------------------

describe('useLocale / useDirection', () => {
  it('无 Provider 时回退 en / ltr', async () => {
    expect(await ssrRender(h(LocaleDirectionProbe))).toBe('en|ltr');
  });

  it('Provider 提供 locale 与推导出的 direction', async () => {
    expect(await ssrWithProvider({locale: 'ar-SA'}, LocaleDirectionProbe)).toBe(
      'ar-SA|rtl',
    );
    expect(await ssrWithProvider({locale: 'fr-FR'}, LocaleDirectionProbe)).toBe(
      'fr-FR|ltr',
    );
  });

  it('dir prop 覆盖 locale 推导', async () => {
    expect(
      await ssrWithProvider({locale: 'en', dir: 'rtl'}, LocaleDirectionProbe),
    ).toBe('en|rtl');
  });

  it('Provider 的 locale 变化时消费者响应式更新', async () => {
    const locale = ref('en');
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            InternationalizationProvider as Component,
            {locale: locale.value},
            {default: () => h(LocaleDirectionProbe)},
          ),
      }),
    );
    expect(wrapper.text()).toBe('en|ltr');
    locale.value = 'ar-SA';
    await nextTick();
    expect(wrapper.text()).toBe('ar-SA|rtl');
    wrapper.unmount();
  });
});

describe('useTranslator', () => {
  it('无 Provider 时使用 shipped en 回退（公开路径注册整份英文）', async () => {
    const html = await ssrRender(
      h(TranslatorProbe, {messageKey: '@astryx.pagination.next'}),
    );
    expect(html).toBe('Go to next page');
  });

  it('Provider 的 locale catalog 生效，且区域 locale 回退父语言', async () => {
    expect(
      await ssrWithProvider(
        {
          locale: 'pt-BR',
          messages: {
            pt: {
              '@astryx.pagination.next': 'Ir para a próxima página',
              '@astryx.selector.placeholder': 'Selecionar…',
            },
          },
        },
        TranslatorProbe,
        {messageKey: '@astryx.pagination.next'},
      ),
    ).toBe('Ir para a próxima página');
    expect(
      await ssrWithProvider(
        {
          locale: 'pt-BR',
          messages: {pt: {'@astryx.selector.placeholder': 'Selecionar…'}},
        },
        TranslatorProbe,
        {messageKey: '@astryx.selector.placeholder'},
      ),
    ).toBe('Selecionar…');
  });

  it('overrides 优先于 shipped catalog', async () => {
    const html = await ssrWithProvider(
      {
        locale: 'en',
        overrides: {en: {'@astryx.selector.placeholder': 'Choose…'}},
      },
      TranslatorProbe,
      {messageKey: '@astryx.selector.placeholder'},
    );
    expect(html).toBe('Choose…');
  });

  it('带 values 时执行 ICU 格式化（number + plural）', async () => {
    const html = await ssrWithProvider(
      {locale: 'en'},
      defineComponent({
        setup() {
          const translate = useTranslator();
          return () => [
            translate('@astryx.pagination.previousBy', {step: 1}),
            ' / ',
            translate('@astryx.pagination.previousBy', {step: 3}),
          ];
        },
      }),
    );
    expect(html).toBe('Go back 1 page / Go back 3 pages');
  });

  it('shipped en catalog 的 select / 嵌套文案可用（无 Provider）', () => {
    const translate = getResolve('en', {});
    expect(
      translate('@astryx.diffViewer.lineNumberButton', {side: 'old', line: 7}),
    ).toBe('Original line 7');
    expect(translate('@astryx.diffViewer.stats', {added: 1, removed: 2})).toBe(
      '1 line added, 2 lines removed',
    );
    expect(translate('@astryx.chat.pastedText.label', {lines: 3, chars: 2})).toBe(
      '3 lines, 2 chars',
    );
  });
});

// ---------------------------------------------------------------------------
// shipped catalogs（≥2 个 locale 的加载路径）
// ---------------------------------------------------------------------------

describe('shipped locale catalogs', () => {
  it('静态 import 的 fr-FR / zh-CN catalog 可用', () => {
    expect(frFR['@astryx.pagination.next']).toBe('Aller à la page suivante');
    expect(zhCN['@astryx.pagination.next']).toBe('转到下一页');
    expect(enCatalog['@astryx.pagination.next']).toBe('Go to next page');
  });

  it('31 份 shipped catalog 全量在场，懒加载表与静态 import 一致', async () => {
    expect(SHIPPED_LOCALES).toHaveLength(31);
    expect(SHIPPED_LOCALES).toContain('en');
    expect(SHIPPED_LOCALES).toContain('pseudo');
    expect(SHIPPED_LOCALES).toContain('zh-CN');
    for (const locale of SHIPPED_LOCALES) {
      expect(typeof shippedLocaleLoaders[locale]).toBe('function');
    }
    const loadedFr = await shippedLocaleLoaders['fr-FR']();
    const loadedZh = await shippedLocaleLoaders['zh-CN']();
    expect(loadedFr).toEqual(frFR);
    expect(loadedZh).toEqual(zhCN);
  });

  it('Provider 加载 fr-FR shipped catalog 后翻译为该语言', async () => {
    expect(
      await ssrWithProvider(
        {locale: 'fr-FR', messages: {'fr-FR': frFR}},
        TranslatorProbe,
        {messageKey: '@astryx.pagination.next'},
      ),
    ).toBe('Aller à la page suivante');
  });

  it('Provider 加载 zh-CN shipped catalog 后翻译为该语言', async () => {
    expect(
      await ssrWithProvider(
        {locale: 'zh-CN', messages: {'zh-CN': zhCN}},
        TranslatorProbe,
        {messageKey: '@astryx.pagination.next'},
      ),
    ).toBe('转到下一页');
  });
});

// ---------------------------------------------------------------------------
// useCollator / useListFormatter
// ---------------------------------------------------------------------------

describe('useCollator', () => {
  it('绑定 Provider locale（de-DE 与 sv-SE 的 ä/z 排序不同）', async () => {
    const de = await ssrWithProvider(
      {locale: 'de-DE'},
      defineComponent({
        setup() {
          const collator = useCollator();
          return () => String(collator.value.compare('ä', 'z'));
        },
      }),
    );
    const sv = await ssrWithProvider(
      {locale: 'sv-SE'},
      defineComponent({
        setup() {
          const collator = useCollator();
          return () => String(collator.value.compare('ä', 'z'));
        },
      }),
    );
    expect(de).toBe(String(new Intl.Collator('de-DE').compare('ä', 'z')));
    expect(sv).toBe(String(new Intl.Collator('sv-SE').compare('ä', 'z')));
    expect(de).not.toBe(sv);
  });

  it('options 生效（numeric 排序）', async () => {
    const html = await ssrRender(h(CollatorProbe, {left: '10', right: '9'}));
    expect(html).toBe('1');
  });
});

describe('useListFormatter', () => {
  it('使用 narrow conjunction 列表格式', async () => {
    const expected = new Intl.ListFormat('en', {
      type: 'conjunction',
      style: 'narrow',
    }).format(['a', 'b', 'c']);
    expect(await ssrRender(h(ListProbe))).toBe(expected);
  });
});

// ---------------------------------------------------------------------------
// useCalendarSystem / calendar 元数据
// ---------------------------------------------------------------------------

describe('useCalendarSystem', () => {
  it('无 Provider 时为 gregory', async () => {
    expect(await ssrRender(h(CalendarProbe))).toBe('gregory');
  });

  it('Provider 的 calendar 生效（gregorian-aligned 不需要 Temporal）', async () => {
    expect(
      await ssrWithProvider(
        {locale: 'ja-JP', calendar: 'japanese'},
        CalendarProbe,
      ),
    ).toBe('japanese');
    expect(
      await ssrWithProvider(
        {locale: 'th-TH', calendar: 'buddhist'},
        CalendarProbe,
      ),
    ).toBe('buddhist');
  });

  it('组件自身的 calendar 优先于 Provider', async () => {
    expect(
      await ssrWithProvider(
        {locale: 'ja-JP', calendar: 'japanese'},
        defineComponent({
          setup() {
            const calendar = useCalendarSystem('buddhist', 'Calendar');
            return () => calendar.value;
          },
        }),
      ),
    ).toBe('buddhist');
  });

  it('16 种 ECMA-402 历法全部可用（纯 TS 实现，不依赖 Temporal）', async () => {
    expect(CALENDAR_SYSTEMS).toHaveLength(16);
    for (const calendar of CALENDAR_SYSTEMS) {
      expect(isCalendarSystemAvailable(calendar)).toBe(true);
    }
    // Provider 的 calendar 直接生效（不再回退 gregory）。
    expect(
      await ssrWithProvider(
        {locale: 'fa-IR', calendar: 'persian'},
        CalendarProbe,
      ),
    ).toBe('persian');
    expect(
      await ssrWithProvider({locale: 'he-IL', calendar: 'hebrew'}, CalendarProbe),
    ).toBe('hebrew');
  });

  it('未知日历标识回退 gregory 并告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(
      await ssrWithProvider({locale: 'en', calendar: 'nope'}, CalendarProbe),
    ).toBe('gregory');
    expect(warn).toHaveBeenCalled();
  });

  it('日历元数据与官方一致', () => {
    expect(CALENDAR_SYSTEMS).toHaveLength(16);
    expect(isCalendarSystem('japanese')).toBe(true);
    expect(isCalendarSystem('nope')).toBe(false);
    expect(isGregorianAligned('buddhist')).toBe(true);
    expect(isGregorianAligned('persian')).toBe(false);
    expect(isCalendarSystemAvailable('japanese')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 组件接线路径：useComponentTranslator + registerEnglishFallback
// ---------------------------------------------------------------------------

describe('useComponentTranslator + registerEnglishFallback', () => {
  it('vendor 的 generated-english 可直接注册（组件按官方模式只注册自己命名的英文）', async () => {
    expect(kbdEnglish['@astryx.kbd.shortcut']).toBe('{shortcut} + {key}');
    registerEnglishFallback(kbdEnglish);
    const html = await ssrRender(
      h(
        defineComponent({
          setup() {
            const t = useComponentTranslator();
            return () => [
              t('@astryx.kbd.key.controlShort'),
              ' / ',
              t('@astryx.kbd.shortcut', {shortcut: 'Ctrl', key: 'K'}),
            ];
          },
        }),
      ),
    );
    expect(html).toBe('Ctrl / Ctrl + K');
  });
});
