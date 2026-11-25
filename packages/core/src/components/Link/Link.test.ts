// Copyright (c) Meta Platforms, Inc. and affiliates.
// Link 组件测试：SSR DOM 契约 + 三分支渲染 + 禁用交互 + LinkProvider + 目的地校验。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Link from './Link.vue';
import LinkProvider from './LinkProvider.vue';
import {useLinkify} from './useLinkify';

async function render(
  props: Record<string, unknown> = {},
  slot = 'Learn more',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Link, props, {default: () => slot}),
  });
  return renderToString(app);
}

describe('Link', () => {
  it('SSR renders an anchor with stable class, reflected color and pressable marker', async () => {
    const html = await render({href: '/docs'});
    expect(html).toMatch(/<a[^>]*class="astryx-link/);
    expect(html).toContain('href="/docs"');
    expect(html).toContain('data-color="accent"');
    expect(html).toMatch(/data-astryx-pressable(="")?/);
    expect(html).toContain('Learn more');
  });

  it('renders its label through Text (span.astryx-text) that inherits the link color', async () => {
    const html = await render({href: '/docs'});
    expect(html).toContain('class="astryx-text');
    expect(html).toContain('data-type="body"');
    expect(html).toContain('data-color="inherit"');
  });

  it('reflects every color', async () => {
    for (const color of [
      'primary',
      'secondary',
      'disabled',
      'placeholder',
      'accent',
      'inherit',
    ]) {
      const html = await render({href: '/', color});
      expect(html, color).toContain(`data-color="${color}"`);
    }
  });

  it('renders a <button type="button"> when there is no href', async () => {
    const html = await render({});
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).not.toContain('href=');
    expect(html).toMatch(/data-astryx-pressable(="")?/);
  });

  it('renders a disabled anchor without href, with role=link, aria-disabled and tabindex', async () => {
    const html = await render({href: '/docs', isDisabled: true});
    expect(html).toMatch(/<a[^>]*role="link"/);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).not.toContain('href=');
    expect(html).not.toContain('data-astryx-pressable');
    expect(html).toContain('astryx-link--disabled');
  });

  it('renders a disabled <button> when there is no href', async () => {
    const html = await render({isDisabled: true});
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('data-astryx-pressable');
  });

  it('renders external link semantics: target, rel, icon and hidden new-tab text', async () => {
    const html = await render({href: 'https://example.com', isExternalLink: true});
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('astryx-icon');
    expect(html).toContain('astryx-link__external-icon');
    expect(html).toContain('astryx-visually-hidden');
    expect(html).toContain('(opens in new tab)');
  });

  it('merges safe rel tokens for target=_blank', async () => {
    const html = await render({href: 'https://example.com', target: '_blank', rel: 'nofollow'});
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('renders download and referrerpolicy attributes', async () => {
    const html = await render({href: '/file.pdf', download: 'file.pdf', referrerPolicy: 'no-referrer'});
    expect(html).toContain('download="file.pdf"');
    expect(html).toContain('referrerpolicy="no-referrer"');
    const booleanDownload = await render({href: '/file.pdf', download: true});
    expect(booleanDownload).toMatch(/<a[^>]*\bdownload\b/);
  });

  it('blocks unsafe destinations (no href)', async () => {
    const html = await render({href: 'javascript:alert(1)'});
    expect(html).not.toContain('href=');
  });

  it('applies underline, standalone and truncating classes', async () => {
    const html = await render({
      href: '/',
      hasUnderline: true,
      isStandalone: true,
      maxLines: 2,
    });
    expect(html).toContain('astryx-link--underline');
    expect(html).toContain('astryx-link--standalone');
    expect(html).toContain('astryx-link--truncating');
    expect(html).toContain('-webkit-line-clamp:2');
  });

  it('tooltip 分支：SSR 渲染官方 Tooltip 的 display:contents 包裹 + 惰性 marker，不渲染表面', async () => {
    const html = await render({href: '/', tooltip: 'Hint'});
    expect(html).not.toContain('role="tooltip"');
    // 官方 `<Tooltip>{linkElement}</Tooltip>` 的元素触发器包裹层。
    expect(html).toContain('astryx-tooltip__wrapper');
    // 链接元素仍在包裹层内，且 aria-describedby 由 Tooltip 在客户端接线（SSR 无）。
    expect(html).toMatch(/astryx-tooltip__wrapper[\s\S]*?<a[^>]*class="astryx-link/);
  });

  it('无 tooltip 时不渲染包裹层（DOM 与官方一致）', async () => {
    const html = await render({href: '/'});
    expect(html).not.toContain('astryx-tooltip__wrapper');
  });

  it('calls onClick before navigation and prevents it when disabled', async () => {
    const onClick = vi.fn();
    const enabled = mount(
      defineComponent({
        render: () => h('div', [h(Link, {href: '/', onClick}, {default: () => 'Go'})]),
      }),
    );
    await enabled.find('a').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    enabled.unmount();

    const onDisabledClick = vi.fn();
    const disabled = mount(
      defineComponent({
        render: () =>
          h('div', [
            h(Link, {href: '/', isDisabled: true, onClick: onDisabledClick}, {default: () => 'Go'}),
          ]),
      }),
    );
    // 禁用 + onClick：role 解析为 button（官方 useInteractiveRole 语义）
    await disabled.find('button').trigger('click');
    expect(onDisabledClick).not.toHaveBeenCalled();
    disabled.unmount();
  });

  it('blocks Enter and Space when disabled, forwards other keys', async () => {
    const onKeyDown = vi.fn();
    const wrapper = mount(
      defineComponent({
        render: () =>
          h('div', [
            h(Link, {href: '/', isDisabled: true, onKeyDown}, {default: () => 'Go'}),
          ]),
      }),
    );
    const enter = new KeyboardEvent('keydown', {key: 'Enter', cancelable: true});
    wrapper.find('a').element.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(onKeyDown).not.toHaveBeenCalled();

    const other = new KeyboardEvent('keydown', {key: 'Tab', cancelable: true});
    wrapper.find('a').element.dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('uses the LinkProvider component and passes to=href', async () => {
    const CustomLink = defineComponent({
      name: 'CustomLink',
      props: {href: {default: undefined}, to: {default: undefined}},
      setup(props) {
        return () =>
          h(
            'a',
            {'data-custom-link': 'true', 'data-to': String(props.to), href: props.href},
            'Custom',
          );
      },
    });
    const app = createSSRApp({
      render: () =>
        h(LinkProvider, {component: CustomLink}, {
          default: () => h(Link, {href: '/routed'}, {default: () => 'Routed'}),
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('data-custom-link="true"');
    expect(html).toContain('data-to="/routed"');
    expect(html).not.toContain('<a href="/routed"');
  });

  it('lets the `as` prop override the LinkProvider component', async () => {
    const ProviderLink = defineComponent({
      name: 'ProviderLink',
      setup: () => () => h('a', {'data-provider-link': 'true'}, 'Provider'),
    });
    const app = createSSRApp({
      render: () =>
        h(
          LinkProvider,
          {component: ProviderLink},
          {
            default: () => h(Link, {href: '/', as: 'a'}, {default: () => 'Native'}),
          },
        ),
    });
    const html = await renderToString(app);
    expect(html).not.toContain('data-provider-link');
    expect(html).toContain('href="/"');
  });
});

describe('useLinkify', () => {
  it('linkifies urls and emails', async () => {
    const app = createSSRApp({
      render: () =>
        h('p', [
          ...useLinkify('Visit https://example.com or email hi@example.com', {
            hasBuiltins: true,
          }),
        ]),
    });
    const html = await renderToString(app);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('href="mailto:hi@example.com"');
    expect(html).toContain('target="_blank"');
  });

  it('supports custom patterns', async () => {
    const app = createSSRApp({
      render: () =>
        h('p', [
          ...useLinkify('See T1234 for details', {
            patterns: [
              {
                pattern: /T\d{4}/g,
                href: (match) => `/tickets/${match[0]}`,
                label: (match) => `Ticket ${match[0]}`,
              },
            ],
            hasBuiltins: false,
          }),
        ]),
    });
    const html = await renderToString(app);
    expect(html).toContain('href="/tickets/T1234"');
    expect(html).toContain('Ticket T1234');
  });
});

describe('Link — 按压绘制（interactionOverlayStyles.pressedBackgroundColor）', () => {
  it('pressOverlay.css 复刻 mouse 臂 / coarse 让位 / press image 层 / 释放动画', async () => {
    const {readFileSync} = await import('node:fs');
    const {join} = await import('node:path');
    const css = readFileSync(
      join(process.cwd(), 'packages/core/src/components/Link/pressOverlay.css'),
      'utf8',
    );
    // puti: 强度变量 + image 层
    expect(css).toContain('--_press-paint:');
    expect(css).toContain('--_press-paint-image:');
    // mouse 臂
    expect(css).toContain('background-color: var(--color-overlay-pressed);');
    // 粗指针让位
    expect(css).toContain('@media (pointer: coarse)');
    // 控制器属性臂
    expect(css).toContain("[data-astryx-press='on']");
    expect(css).toContain("[data-astryx-press='fading']");
    expect(css).toContain('background-image: var(--_press-paint-image);');
    // 释放动画（exit 令牌 + Reduce Motion 上限）
    expect(css).toContain('animation-duration: var(--duration-exit);');
    expect(css).toContain('animation-timing-function: var(--ease-exit);');
    expect(css).toContain('min(var(--duration-exit), 200ms)');
    expect(css).toContain('@keyframes astryx-link-press-release');
  });
});
