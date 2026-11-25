// Copyright (c) Meta Platforms, Inc. and affiliates.
// Markdown 组件测试：SSR DOM 契约 + 解析子集 + 安全 URL + 引用 + 自定义渲染器 + 点击行为。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {IconButton} from '../IconButton';
import {
  createIncrementalState,
  parseMarkdownAstIncremental,
} from './Markdown.parser';
import Markdown from './Markdown.vue';

/** 去掉 Vue SSR 注入的片段注释（<!--[--> / <!--]--> / 模板注释），只比较真实 DOM。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function render(
  props: Record<string, unknown> = {},
  source?: string,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      source === undefined
        ? h(Markdown, props)
        : h(Markdown, props, {default: () => source}),
  });
  return stripComments(await renderToString(app));
}

describe('Markdown — root and block DOM contract', () => {
  it('renders a document root with the stable class and density reflection', async () => {
    const html = await render({}, '# Hello');
    expect(html).toContain('role="document"');
    expect(html).toContain('class="astryx-markdown');
    expect(html).toContain('data-density="default"');
  });

  it('renders headings as hN with generated id, data-level and dir', async () => {
    const html = await render({}, '# Hello\n\n## Second Part');
    expect(html).toMatch(/<h1[^>]*id="hello"/);
    expect(html).toContain('class="astryx-markdown-heading');
    expect(html).toContain('data-level="1"');
    expect(html).toContain('data-level="2"');
    expect(html).toContain('id="second-part"');
    expect(html).toMatch(/<h1[^>]*dir="ltr"/);
  });

  it('renders paragraphs as div[role=paragraph] (never <p>)', async () => {
    const html = await render({}, 'hello');
    expect(html).toContain('role="paragraph"');
    expect(html).toMatch(/<div[^>]*class="astryx-markdown-paragraph/);
    expect(html).not.toContain('<p>');
  });

  it('shifts heading levels by headingLevelStart and clamps past h6', async () => {
    const html = await render({headingLevelStart: 3}, '# One\n\n##### Five');
    expect(html).toMatch(/<h3[^>]*data-level="3"/);
    expect(html).toMatch(/<h6[^>]*data-level="6"/);
    expect(html).not.toMatch(/<h8/);
  });

  it('reflects density="compact" on the root and every block', async () => {
    const html = await render({density: 'compact'}, '# Hi\n\npara\n\n- one');
    expect(html).toContain('data-density="compact"');
    expect(html).toMatch(/astryx-markdown-heading[^"]*"[^>]*data-density="compact"/);
    expect(html).toMatch(/astryx-markdown-paragraph[^"]*"[^>]*data-density="compact"/);
    expect(html).toMatch(/astryx-markdown-list[^"]*"[^>]*data-density="compact"/);
  });

  it('applies contentWidth / contentAlign through inline CSS variables', async () => {
    const html = await render({contentWidth: 500}, 'para');
    expect(html).toContain('--astryx-markdown-content-width');
    expect(html).toContain('500px');
    const centered = await render({contentWidth: 500, contentAlign: 'center'}, 'para');
    expect(centered).toContain('--astryx-markdown-align-margin');
    expect(centered).toContain('auto');
  });
});

describe('Markdown — inline display', () => {
  it('renders a span root without role="document"', async () => {
    const html = await render({display: 'inline'}, '**bold** and `code`');
    expect(html).toMatch(/^<span[^>]*class="astryx-markdown/);
    expect(html).not.toContain('role="document"');
    // <strong> 携带官方 styles.bold（font-weight-semibold）对应的内部 part 类。
    expect(html).toMatch(/<strong[^>]*>bold<\/strong>/);
    expect(html).toContain('astryx-code');
  });
});

describe('Markdown — enabled inline syntax', () => {
  it('renders strong / emphasis / delete / inline code', async () => {
    const html = await render({}, 'a **b** *c* ~~d~~ `e`');
    // 官方 styles.bold / styles.strikethrough（hashed StyleX 类）在 Vue 版是
    // 内部 part 类 astry x-markdown__strong / __strikethrough；<em> 官方无类。
    expect(html).toMatch(/<strong class="astryx-markdown__strong">b<\/strong>/);
    expect(html).toContain('<em>c</em>');
    expect(html).toMatch(/<del class="astryx-markdown__strikethrough">d<\/del>/);
    expect(html).toContain('>e</code>');
  });

  it('renders external links with target/rel and internal links without', async () => {
    const external = await render({}, '[x](https://example.com)');
    expect(external).toContain('href="https://example.com"');
    expect(external).toContain('target="_blank"');
    expect(external).toContain('rel="noopener noreferrer"');
    const internal = await render({}, '[x](/guide)');
    expect(internal).toContain('href="/guide"');
    expect(internal).not.toContain('target="_blank"');
  });

  it('drops rendered URLs rejected by the official URL policy (javascript:/data:)', async () => {
    const script = await render({}, '[x](javascript:alert(1))');
    expect(script).not.toContain('href="javascript');
    expect(script).toContain('[x](javascript:alert(1))');
    const dataUrl = await render({}, '![x](data:image/png;base64,zzz)');
    expect(dataUrl).not.toContain('<img');
    expect(dataUrl).toContain('![x](data:image/png;base64,zzz)');
  });

  it('renders standalone images as a block image, and [] as literal alt text', async () => {
    const block = await render({}, '![alt](/a.png)');
    expect(block).toMatch(/<div[^>]*class="astryx-markdown-image/);
    expect(block).toContain('<img src="/a.png" alt="alt"');
    const empty = await render({}, '![alt]()');
    expect(empty).toContain('[alt]');
  });
});

describe('Markdown — lists, code, quotes, tables, rules', () => {
  it('renders unordered/ordered lists through List with official data attributes', async () => {
    const html = await render({}, '- one\n- two');
    expect(html).toMatch(/<ul[^>]*class="astryx-list/);
    expect(html).toContain('data-list-style="disc"');
    const ordered = await render({}, '3. three');
    expect(ordered).toContain('data-list-style="decimal"');
    expect(ordered).toContain('start="3"');
    expect(ordered).toMatch(/<ol[^>]*start="3"/);
  });

  it('renders nested lists inside the parent list item', async () => {
    const html = await render({}, '- a\n  - b');
    expect(html).toMatch(/<ul[^>]*data-list-style="disc"/);
    expect(html.match(/<ul /g)?.length).toBe(2);
  });

  it('renders task lists through CheckboxList', async () => {
    const html = await render({}, '- [x] done\n- [ ] todo');
    expect(html).toContain('astryx-checkbox-list');
    expect(html).toContain('Task list');
    expect(html).toContain('done');
  });

  it('renders fenced code blocks through CodeBlock with the fence language', async () => {
    const html = await render({}, '```js\nconst x = 1;\n```');
    expect(html).toContain('astryx-markdown-codeblock');
    expect(html).toContain('class="astryx-code-block');
    expect(html).toContain('data-language="js"');
    expect(html).toContain('astryx-code-block-copy-button');
    expect(html).toContain('const');
  });

  it('wires the copy button tooltip through IconButton (Button tooltip/Layer, no hand-written sentinel)', async () => {
    const wrapper = mount(Markdown, {
      props: {children: '```text\nconst x = 1;\n```'},
    });
    const copyButton = wrapper.findComponent(IconButton);
    expect(copyButton.exists()).toBe(true);
    // 官方 CodeBlock.tsx：tooltip 恒为 "Copy code"（复制成功由 icon 翻转确认）。
    expect(copyButton.props('tooltip')).toBe('Copy code');
    wrapper.unmount();

    // Button tooltip 的 Layer 在关闭态输出唯一惰性 `<template>` 哨兵；
    // 若再手写一个兜底哨兵，这里会出现两个。
    const html = await render({}, '```text\nconst x = 1;\n```');
    expect(html.match(/<template><\/template>/g)?.length).toBe(1);
    expect(html).toContain('astryx-code-block-copy-button');
  });

  it('renders blockquotes, thematic breaks and pipe tables', async () => {
    const quote = await render({}, '> quoted');
    expect(quote).toContain('astryx-markdown-blockquote');
    const rule = await render({}, 'a\n\n---\n\nb');
    expect(rule).toContain('<hr');
    const table = await render({}, '| A | B |\n| --- | ---: |\n| 1 | 2 |');
    expect(table).toContain('astryx-markdown-table');
    expect(table).toContain('<table');
    expect(table).toContain('astryx-table-header-cell');
  });
});

describe('Markdown — fenced code language layering', () => {
  // 官方 Markdown.tsx code 分支：legacyLanguage（parser 的释放版语言投影）+
  // CodeBlock.parseFenceLanguage（`diff` / `diff-<lang>` 分层）。
  it('```diff 是 plaintext 上的 diff 层', async () => {
    const html = await render({}, '```diff\n@@ -1 +1 @@\n-a\n+b\n```');
    expect(html).toContain('data-language="plaintext"');
    expect(html).toContain('data-diff="removed"');
    expect(html).toContain('data-diff="added"');
    expect(html).toContain('data-diff-marker');
    expect(html).toContain('diff');
  });

  it('```diff-ts 是 ts 上的 diff 层（基础语言 token 化）', async () => {
    const html = await render(
      {},
      '```diff-ts\n@@ -1 +1 @@\n-const a: number = 1;\n+const a: number = 2;\n```',
    );
    expect(html).toContain('data-language="ts"');
    expect(html).toContain('data-diff="removed"');
    expect(html).toContain('astryx-token-keyword');
    expect(html).toContain('ts diff');
  });

  it('```diff- 空后缀按普通语言 diff 处理（官方语义：不是 diff 层）', async () => {
    const html = await render({}, '```diff-\n+added\n```');
    expect(html).toContain('data-language="diff"');
    expect(html).not.toContain('data-diff');
    expect(html).toContain('+added');
  });

  it('非 diff 围栏用 legacy 语言词（ts.foo → ts）', async () => {
    const html = await render({}, '```ts.foo\nconst a = 1;\n```');
    expect(html).toContain('data-language="ts"');
    expect(html).toContain('astryx-token-keyword');
  });

  it('text / 未知围栏不产生 token span', async () => {
    const textHtml = await render({}, '```text\nconst a = 1;\n```');
    expect(textHtml).not.toContain('astryx-token-');
    const unknownHtml = await render({}, '```klingon\nconst a = 1;\n```');
    expect(unknownHtml).not.toContain('astryx-token-');
  });
});

describe('Markdown — citations', () => {
  it('renders label citations with encounter-order numbers', async () => {
    const html = await render(
      {sources: {doc1: {title: 'Doc One'}, doc2: {title: 'Doc Two'}}},
      'See [doc1] and [doc2].',
    );
    expect(html).toContain('astryx-citation');
    expect(html).toContain('Citation 1: Doc One');
    expect(html).toContain('Citation 2: Doc Two');
  });

  it('renders numbered citations when citationStyle="number"', async () => {
    const html = await render(
      {sources: {doc1: {title: 'Doc One'}}, citationStyle: 'number'},
      'A [doc1].',
    );
    expect(html).toContain('data-variant="number"');
  });

  it('keeps unknown citation markers as text', async () => {
    const html = await render({sources: {doc1: {title: 'Doc One'}}}, 'x [doc9]');
    expect(html).toContain('[doc9]');
    expect(html).not.toContain('astryx-citation');
  });
});

describe('Markdown — API mapping and fallbacks', () => {
  it('accepts the source through the children prop as well as the default slot', async () => {
    const html = await render({children: '**bold**'}, undefined);
    expect(html).toMatch(/<strong[^>]*>bold<\/strong>/);
  });

  it('supports custom renderer components (heading / link)', async () => {
    const Heading = defineComponent({
      props: {level: {type: Number, required: true}, id: {type: String, default: undefined}},
      setup(props, {slots}) {
        return () => h('section', {'data-custom-heading': String(props.level), id: props.id}, slots.default?.());
      },
    });
    const html = await render({components: {heading: Heading}}, '# Custom');
    expect(html).toContain('data-custom-heading="1"');
    expect(html).not.toContain('<h1');
  });

  it('renders unsupported setext syntax as text', async () => {
    const html = await render({}, 'Title\n===');
    expect(html).not.toContain('<h1');
    expect(html).toContain('Title');
  });

  it('renders an empty document on the SSR first frame while streaming (official contract)', async () => {
    // 官方 useStreamingText 首帧 restart.len = 0：SSR 与客户端首帧都渲染空文档，
    // 随后由动画帧逐字揭示（不会出现 hydration 不一致）。默认 isStreaming=false 不变。
    const streaming = await render({isStreaming: true}, '# Hi');
    expect(streaming).toContain('role="document"');
    expect(streaming).not.toContain('<h1');
    expect(streaming).not.toContain('Hi');
    // 非流式 SSR 仍是完整静态文档（finxtures / parity:dom 不受影响）。
    expect(await render({}, '# Hi')).toContain('<h1');
  });
});

describe('Markdown — isStreaming (smooth reveal + fade-in)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** 用可控帧时钟替换 rAF：手动推进时间，让揭示节奏可断言（jsdom 无真实帧）。 */
  function installFrameClock() {
    const frames: FrameRequestCallback[] = [];
    let now = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    return {
      /** 推进 `advanceMs` 并执行当前排队的帧，然后等待 Vue 完成 DOM 更新。 */
      async flush(advanceMs: number): Promise<void> {
        now += advanceMs;
        const pending = frames.splice(0);
        for (const callback of pending) {
          callback(now);
        }
        await nextTick();
      },
    };
  }

  it('wraps newly revealed text in fade-in spans without duplicating content', async () => {
    const clock = installFrameClock();
    const wrapper = mount(Markdown, {
      props: {children: 'Hello world', isStreaming: true},
    });
    const root = wrapper.element as HTMLElement;
    // 首帧：官方 restart.len = 0，尚未揭示任何文本。
    expect(root.textContent).toBe('');

    // 第一个 tick 揭示一个 natural 批次（10 个 UTF-16 码元），全部是新增片段。
    await clock.flush(20);
    expect(root.textContent).toBe('Hello worl');
    const fadeSpans = root.querySelectorAll(
      '.astryx-markdown__streaming-fade-in',
    );
    expect(fadeSpans.length).toBeGreaterThan(0);
    // 片段拼起来恰好一次文本，没有重复/丢字。
    expect(root.textContent).toBe('Hello worl');

    // 第二个 tick 揭示剩余字符：旧片段仍是 fade span，新片段独立成 span。
    await clock.flush(20);
    expect(root.textContent).toBe('Hello world');
    expect(root.querySelectorAll('.astryx-markdown__streaming-fade-in').length)
      .toBeGreaterThan(0);
    const paragraphs = root.querySelectorAll('[role="paragraph"]');
    expect(paragraphs.length).toBe(1);
    expect(paragraphs[0]?.textContent).toBe('Hello world');

    wrapper.unmount();
  });

  it('snaps to the final text and drops fade spans when isStreaming turns false', async () => {
    const clock = installFrameClock();
    // 末尾换行让“任务项”不再位于最后一行：官方 trimStreamingArtifacts 会把
    // 最后一行里未闭合的 `[`（链接语法扫描）裁掉，任务标记 `[ ]`/`[x]` 在末行
    // 会被暂时隐藏（官方同款行为，换行到达后恢复）。
    const source =
      'streamed text\n\n- one\n- two\n\n- [ ] task one\n- [x] task two\n';
    const wrapper = mount(Markdown, {
      props: {children: source, isStreaming: true},
    });
    await clock.flush(20);
    expect(
      (wrapper.element as HTMLElement).querySelectorAll(
        '.astryx-markdown__streaming-fade-in',
      ).length,
    ).toBeGreaterThan(0);

    // 揭示完所有字符（列表 / 任务列表的标签也必须随流式更新，不能停在旧内容）。
    for (let frame = 0; frame < 20; frame++) {
      await clock.flush(20);
    }
    const root = wrapper.element as HTMLElement;
    expect(root.textContent).toContain('one');
    expect(root.textContent).toContain('two');
    expect(root.textContent).toContain('task one');
    expect(root.textContent).toContain('task two');

    // 官方：isStreaming=false 时 useStreamingText 立即返回全文，渲染不再包 span。
    await wrapper.setProps({isStreaming: false});
    await nextTick();
    expect(root.textContent).toContain('streamed text');
    expect(root.textContent).toContain('one');
    expect(root.textContent).toContain('two');
    expect(root.textContent).toContain('task one');
    expect(root.textContent).toContain('task two');
    expect(root.querySelectorAll('.astryx-markdown__streaming-fade-in').length).toBe(0);

    wrapper.unmount();
  });

  it('reuses the settled block objects for an unchanged streaming prefix', () => {
    const state = createIncrementalState();
    const first = parseMarkdownAstIncremental('one\n\ntwo\n\nthree', state).children;
    expect(first.map(block => block.type)).toEqual(['paragraph', 'paragraph', 'paragraph']);

    const second = parseMarkdownAstIncremental(
      'one\n\ntwo\n\nthree four',
      state,
    ).children;
    // settled 前缀块按引用复用（避免每次更新全量重解析）。
    expect(second[0]).toBe(first[0]);
    expect(second[1]).toBe(first[1]);
    // 只有 unsettled 尾部块重新解析。
    expect(second[2]).not.toBe(first[2]);

    // 前缀被替换（不是追加）时缓存整体失效、整篇重解析。
    const replaced = parseMarkdownAstIncremental(
      'ONE\n\ntwo\n\nthree four',
      state,
    ).children;
    expect(replaced[0]).not.toBe(second[0]);
    expect(replaced[0]?.type).toBe('paragraph');
  });
});

describe('Markdown — link click behavior', () => {
  it('calls onLinkClick and prevents default when it returns false', async () => {
    const onLinkClick = vi.fn<(href: string, event: MouseEvent) => void | false>(
      () => false,
    );
    const wrapper = mount(Markdown, {
      props: {children: '[x](/guide)', onLinkClick},
    });
    const anchor = wrapper.find('a');
    expect(anchor.exists()).toBe(true);
    const event = new MouseEvent('click', {bubbles: true, cancelable: true});
    anchor.element.dispatchEvent(event);
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onLinkClick.mock.calls[0]?.[0]).toBe('/guide');
    expect(event.defaultPrevented).toBe(true);
    wrapper.unmount();
  });

  it('lets default navigation through when onLinkClick returns undefined', async () => {
    const onLinkClick = vi.fn<(href: string, event: MouseEvent) => void | false>(
      () => undefined,
    );
    const wrapper = mount(Markdown, {
      props: {children: '[x](/guide)', onLinkClick},
    });
    // jsdom 会尝试真实导航并打印 "Not implemented"；在冒泡阶段记录组件是否调用过
    // preventDefault，然后自行阻止导航以保持测试输出干净。
    let preventedByComponent: boolean | null = null;
    const suppressNavigation = (event: Event): void => {
      preventedByComponent = event.defaultPrevented;
      event.preventDefault();
    };
    // mount 的根元素未挂到 document 上，事件不会冒泡到 window；挂到根元素即可拦截。
    wrapper.element.addEventListener('click', suppressNavigation);
    const event = new MouseEvent('click', {bubbles: true, cancelable: true});
    wrapper.find('a').element.dispatchEvent(event);
    wrapper.element.removeEventListener('click', suppressNavigation);
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(preventedByComponent).toBe(false);
    wrapper.unmount();
  });
});
