/**
 * 文档自动链接 —— 移植自上游 apps/docsite 的 changelogLinkify.ts（linkifyComponents）、
 * codeLinkifiers.ts 与 docsLinkify.ts。
 *
 * 三层语义与上游一致：
 * 1. `linkifyComponents` 在渲染前把散文/列表/表格单元格里的裸组件名改写成
 *    `` [`Name`](/components/Name) `` 形式的 markdown 链接（monospace）。
 * 2. `linkifyCode` 在行内代码 chip 渲染时运行：整个 span 恰为组件名/`<Name>` 或
 *    `astryx docs <topic>` 命令时，chip 包成指向对应页面的链接。
 * 3. 代码 span 与既有链接对第一层不透明（作者的手写内容优先）。
 */
import {SITE_DOCS, DOC_REDIRECTS} from '../../data/docCatalog';
import registry from '../../data/componentRegistry.generated.json';

/** 全部已建档组件与 hook 名（上游 `Object.values(components).flat().map(c => c.name)`）。 */
export const COMPONENT_NAMES: string[] = (
  Object.values(registry.components).flat() as {name: string}[]
).map(c => c.name);

const KNOWN_COMPONENTS = new Set(COMPONENT_NAMES);

/** 上游 KNOWN_TOPICS：32 个 canonical 页面 slug（包文档不在 docTopics 内）。 */
const KNOWN_TOPICS = new Set(
  SITE_DOCS.filter(doc => !doc.upstream).map(doc => doc.slug),
);

/**
 * 代码 span → 站内上游路径（`/docs/x`、`/components/Y`），不认识返回 null。
 * 逐条移植上游 codeLinkifiers.ts 的 docTopic 与 componentName。
 * Vue 端口的文档命令写作 `npx @syntrofic/cli docs …`，同样要链接（否则失去上游的
 * inline-flex 链接包装，移动端换行与高度都会偏离官方）。
 */
function docTopicLinkifier(code: string): string | null {
  const match =
    /^(?:npx (?:@(?:astryxdesign|syntrofic)\/cli(?:@\S+)?|astryx)|astryx) docs(?:\s+([a-z][\w-]*(?:\/[a-z][\w-]*)*))?(?:\s.*)?$/.exec(
      code,
    );
  if (!match) {
    return null;
  }
  const topic = match[1];
  if (topic == null) {
    return '/docs';
  }
  // docs-tree guide 的 slug 以 "-" 代替 "/"：自己的页面或到命名空间页 section 的重定向。
  const slug = topic.replaceAll('/', '-');
  if (KNOWN_TOPICS.has(slug)) {
    return `/docs/${slug}`;
  }
  return DOC_REDIRECTS[slug] ?? null;
}

function componentNameLinkifier(code: string): string | null {
  const jsx = /^<([A-Z][A-Za-z\d]*)\s*\/?>$/.exec(code);
  const name = jsx != null ? jsx[1] : code;
  if (KNOWN_COMPONENTS.has(name)) {
    return `/components/${name}`;
  }
  if (name.startsWith('XDS') && KNOWN_COMPONENTS.has(name.slice(3))) {
    return `/components/${name.slice(3)}`;
  }
  return null;
}

const LINKIFIERS = [docTopicLinkifier, componentNameLinkifier];

/** Resolve an inline code span to an upstream docs href, or null to leave it alone. */
export function linkifyCode(code: string): string | null {
  const text = code.trim();
  for (const linkify of LINKIFIERS) {
    const href = linkify(text);
    if (href != null) {
      return href;
    }
  }
  return null;
}

/**
 * Span 原样复制：围栏块、行内代码 span、既有 markdown 链接。
 * 内部无论是何内容都属于作者的刻意书写，重写要么双重链接要么把链接语法拼进字面量。
 */
const OPAQUE_SPAN = /```[\s\S]*?```|`[^`]+`|\[[^\]]*\]\([^)]*\)/g;

/** Link bare component names (e.g. `Button`, `XDSButton`) to their doc page. */
export function linkifyComponents(
  markdown: string,
  names: string[],
  options?: {monospace?: boolean},
): string {
  if (names.length === 0) {
    return markdown;
  }

  const nameToHref = new Map<string, string>();
  for (const name of names) {
    nameToHref.set(name, `/components/${name}`);
    nameToHref.set('XDS' + name, `/components/${name}`);
  }

  const sorted = [...nameToHref.keys()].sort((a, b) => b.length - a.length);
  const escaped = sorted.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(
    '(?<!`|\\[)\\b(' + escaped.join('|') + ')\\b(?!`|\\])',
    'g',
  );

  const linkify = (text: string): string =>
    text.replace(pattern, match => {
      const href = nameToHref.get(match);
      if (!href) {
        return match;
      }
      const label = options?.monospace === true ? '`' + match + '`' : match;
      return '[' + label + '](' + href + ')';
    });

  let out = '';
  let lastIndex = 0;
  for (const span of markdown.matchAll(OPAQUE_SPAN)) {
    out += linkify(markdown.slice(lastIndex, span.index)) + span[0];
    lastIndex = span.index + span[0].length;
  }
  return out + linkify(markdown.slice(lastIndex));
}

export interface LinkifyBlock {
  type: string;
  text?: string;
  items?: string[];
  rows?: string[][];
  [key: string]: unknown;
}

function linkifyBlock<T extends LinkifyBlock>(block: T, names: string[]): T {
  const linkify = (text: string) =>
    linkifyComponents(text, names, {monospace: true});

  switch (block.type) {
    case 'prose':
      return block.text == null ? block : {...block, text: linkify(block.text)};
    case 'list':
      return block.items == null
        ? block
        : {...block, items: block.items.map(linkify)};
    case 'table':
      // 列头是原始 label 不是 inline markdown —— 只处理单元格。
      return block.rows == null
        ? block
        : {...block, rows: block.rows.map(row => row.map(linkify))};
    default:
      return block;
  }
}

/** Auto-link component names across a topic's sections. Never mutates input. */
export function linkifyDocSections<T extends {content: LinkifyBlock[]}>(
  sections: T[],
  componentNames: string[],
): T[] {
  if (componentNames.length === 0) {
    return sections;
  }
  return sections.map(section => ({
    ...section,
    content: section.content.map(block => linkifyBlock(block, componentNames)),
  }));
}

/**
 * 把上游站内绝对路径改写成我们 hash 路由的 href：
 * `/docs/x` → `#/docs/x`，`/components/Y` → `#/components/Y`，`/changelog` → `#/changelog`，
 * `/templates`、`/themes`、`/blog`、`/playground`、`/community` 同理；
 * 站外（http/mailto）与已经 hash 化的 href 原样返回。
 */
export function toSiteHref(href: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) {
    return href;
  }
  if (href.startsWith('#/')) {
    return href;
  }
  if (href.startsWith('/')) {
    return `#${href}`;
  }
  return href;
}
