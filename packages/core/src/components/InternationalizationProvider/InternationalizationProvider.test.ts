// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * InternationalizationProvider 组件测试：
 * - SSR 只渲染插槽内容（非视觉上下文边界，不产生包裹 DOM）
 * - place/inject：locale / direction / calendar / messages / translate 向下传递
 * - messages 归一化（runtime string catalog → rich catalog）
 * - 开发期 locale 缺失的 devPropError
 * - 与 useTranslator 的组合与 props 变化的响应式更新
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
import InternationalizationProvider from './InternationalizationProvider.vue';
import {__resetForTests} from '../../i18n/resolve';
import {
  injectInternationalizationContext,
  useDirection,
  useLocale,
  useTranslator,
  type InternationalizationContextValue,
} from '../../i18n';
import type {MessagesByLocale} from '../../i18n/types';

beforeEach(() => {
  __resetForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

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

function ssrWithProvider(
  props: Record<string, unknown>,
  child: Component,
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  return ssrRender(
    h(
      InternationalizationProvider as Component,
      props,
      Object.keys(slots).length > 0 ? slots : {default: () => h(child)},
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

const ContextProbe = defineComponent({
  props: {
    field: {type: String as PropType<keyof InternationalizationContextValue>, required: true},
  },
  setup(props) {
    const context = injectInternationalizationContext();
    return () => JSON.stringify(context.value[props.field]);
  },
});

/** 把 messages 归一化后的 rich 形状读出来。 */
const MessagesProbe = defineComponent({
  setup() {
    const context = injectInternationalizationContext();
    const messages = () =>
      (context.value.messages as MessagesByLocale)['fr-FR']?.[
        '@astryx.pagination.next'
      ] ?? null;
    return () => JSON.stringify(messages());
  },
});

describe('InternationalizationProvider — DOM 面', () => {
  it('SSR 只输出插槽内容，不产生包裹元素', async () => {
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'en'},
        {default: () => 'Provider content'},
      ),
    );
    expect(html).toBe('Provider content');
  });

  it('渲染元素插槽时也不包裹', async () => {
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'fr-FR'},
        {default: () => h('div', {class: 'child'}, 'Contenu')},
      ),
    );
    expect(html).toBe('<div class="child">Contenu</div>');
  });

  it('不设置 DOM dir 属性（方向只进上下文，与官方一致）', async () => {
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'ar-SA'},
        {default: () => h('div', 'محتوى')},
      ),
    );
    expect(html).not.toContain('dir=');
  });
});

describe('InternationalizationProvider — 上下文', () => {
  it('向下游提供 locale / direction', async () => {
    expect(await ssrWithProvider({locale: 'ar-SA'}, LocaleDirectionProbe)).toBe(
      'ar-SA|rtl',
    );
    expect(await ssrWithProvider({locale: 'he-IL'}, LocaleDirectionProbe)).toBe(
      'he-IL|rtl',
    );
    expect(await ssrWithProvider({locale: 'en'}, LocaleDirectionProbe)).toBe(
      'en|ltr',
    );
  });

  it('dir prop 覆盖 locale 推导', async () => {
    expect(
      await ssrWithProvider({locale: 'en', dir: 'rtl'}, LocaleDirectionProbe),
    ).toBe('en|rtl');
  });

  it('calendar 默认 gregory，可显式指定', async () => {
    expect(
      await ssrWithProvider({locale: 'en'}, ContextProbe, {
        default: () => h(ContextProbe, {field: 'calendar'}),
      }),
    ).toBe('"gregory"');
    expect(
      await ssrWithProvider({locale: 'ja-JP', calendar: 'japanese'}, ContextProbe, {
        default: () => h(ContextProbe, {field: 'calendar'}),
      }),
    ).toBe('"japanese"');
  });

  it('runtime string catalog 归一化为 rich catalog（context.messages）', async () => {
    const html = await ssrWithProvider(
      {
        locale: 'fr-FR',
        messages: {'fr-FR': {'@astryx.pagination.next': 'Aller à la page suivante'}},
      },
      ContextProbe,
      {default: () => h(MessagesProbe)},
    );
    expect(html).toBe(
      JSON.stringify({defaultMessage: 'Aller à la page suivante'}),
    );
  });

  it('rich catalog 保持原形状', async () => {
    const html = await ssrWithProvider(
      {
        locale: 'fr-FR',
        messages: {
          'fr-FR': {
            '@astryx.pagination.next': {defaultMessage: 'Aller à la page suivante'},
          },
        },
      },
      ContextProbe,
      {default: () => h(MessagesProbe)},
    );
    expect(html).toBe(
      JSON.stringify({defaultMessage: 'Aller à la page suivante'}),
    );
  });

  it('overrides 与 locale 一起进入上下文', async () => {
    expect(
      await ssrWithProvider(
        {locale: 'en', overrides: {en: {'@astryx.pagination.next': 'Next'}}},
        ContextProbe,
        {default: () => h(ContextProbe, {field: 'overrides'})},
      ),
    ).toBe('{"en":{"@astryx.pagination.next":"Next"}}');
  });
});

describe('InternationalizationProvider — 翻译与响应式', () => {
  const TranslatorProbe = defineComponent({
    props: {messageKey: {type: String, required: true}},
    setup(props) {
      const translate = useTranslator();
      return () => translate(props.messageKey, undefined);
    },
  });

  it('切换 locale 时下游翻译响应式更新', async () => {
    const locale = ref('en');
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            InternationalizationProvider as Component,
            {
              locale: locale.value,
              messages: {
                'fr-FR': {'@astryx.pagination.next': 'Aller à la page suivante'},
                'zh-CN': {'@astryx.pagination.next': '转到下一页'},
              },
            },
            {default: () => h(TranslatorProbe, {messageKey: '@astryx.pagination.next'})},
          ),
      }),
    );
    expect(wrapper.text()).toBe('Go to next page');
    locale.value = 'fr-FR';
    await nextTick();
    expect(wrapper.text()).toBe('Aller à la page suivante');
    locale.value = 'zh-CN';
    await nextTick();
    expect(wrapper.text()).toBe('转到下一页');
    wrapper.unmount();
  });

  it('嵌套 Provider：内层覆盖外层', async () => {
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'fr-FR'},
        {
          default: () =>
            h(
              InternationalizationProvider as Component,
              {locale: 'ar-SA'},
              {default: () => h(LocaleDirectionProbe)},
            ),
        },
      ),
    );
    expect(html).toBe('ar-SA|rtl');
  });

  it('locale 省略时从 navigator.languages[0] 推断（direction 随之推导）', async () => {
    vi.stubGlobal('navigator', {languages: ['ar-SA', 'en'], language: 'en'});
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {},
        {default: () => h(LocaleDirectionProbe)},
      ),
    );
    vi.unstubAllGlobals();
    expect(html).toBe('ar-SA|rtl');
  });

  it('navigator.languages 为空时回退 navigator.language，再回退 en', async () => {
    vi.stubGlobal('navigator', {languages: [], language: 'fr-FR'});
    expect(
      await ssrRender(
        h(
          InternationalizationProvider as Component,
          {},
          {default: () => h(LocaleDirectionProbe)},
        ),
      ),
    ).toBe('fr-FR|ltr');

    vi.stubGlobal('navigator', {languages: ['not a locale'], language: ''});
    expect(
      await ssrRender(
        h(
          InternationalizationProvider as Component,
          {},
          {default: () => h(LocaleDirectionProbe)},
        ),
      ),
    ).toBe('en|ltr');
    vi.unstubAllGlobals();
  });

  it('无 navigator（SSR/worker）时省略 locale → en', async () => {
    vi.stubGlobal('navigator', undefined);
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {},
        {default: () => h(LocaleDirectionProbe)},
      ),
    );
    vi.unstubAllGlobals();
    expect(html).toBe('en|ltr');
  });

  it('显式 locale 时 navigator 不参与（确定性输出）', async () => {
    vi.stubGlobal('navigator', {languages: ['ar-SA'], language: 'ar-SA'});
    const html = await ssrRender(
      h(
        InternationalizationProvider as Component,
        {locale: 'fr-FR'},
        {default: () => h(LocaleDirectionProbe)},
      ),
    );
    vi.unstubAllGlobals();
    expect(html).toBe('fr-FR|ltr');
  });

  it('显式 null 仍抛出 devPropError（开发期守卫）', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(
      ssrRender(
        h(InternationalizationProvider as Component, {locale: null as unknown as string}),
      ),
    ).rejects.toThrow(/InternationalizationProvider: `locale` cannot be null/);
    warn.mockRestore();
  });
});
