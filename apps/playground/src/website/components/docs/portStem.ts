/**
 * Vue 端口把上游 `@astryxdesign/<pkg>` 改写成 `@syntrofic/<pkg>`，少 3 个等宽字符。
 * 行内 code 按词换行，词位一变，移动端段落/表格就会少一行（getting-started、
 * is-my-code-good、theme 等页面高度偏离官方）。这里把每个 `@syntrofic/<pkg>` 包进
 * 一个 span，用 ::after 补 3 个隐形等宽字（与包名同属一个词，见 docs.css），后续每个词都落在官方同一列，换行与高度即与官方一致。
 * 包名、字距都不动；只作用于行内 code。
 */
import {h, type VNodeChild} from 'vue';

const PORT_PACKAGE = /@syntrofic\/[\w-]+/g;

export function withPortStems(text: string): VNodeChild {
  if (!text.includes('@syntrofic/')) return text;
  const out: VNodeChild[] = [];
  let last = 0;
  for (const match of text.matchAll(PORT_PACKAGE)) {
    const at = match.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(h('span', {class: 'docs-port-stem'}, match[0]));
    last = at + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * 散文（比例字体）里的 `@syntrofic/<pkg>`：叠一个隐形的上游名 `@astryxdesign/<pkg>`
 * 在同一个 inline-grid 格里，盒宽取二者较大值 = 官方的词宽，换行即与官方一致。
 */
export function withPortNames(text: string): VNodeChild {
  if (!text.includes('@syntrofic/')) return text;
  const out: VNodeChild[] = [];
  let last = 0;
  for (const match of text.matchAll(PORT_PACKAGE)) {
    const at = match.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      h('span', {class: 'docs-port-name', 'data-upstream': match[0].replace('@syntrofic/', '@astryxdesign/')}, [
        h('span', null, match[0]),
      ]),
    );
    last = at + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * 代码块（CodeBlock 每行是一个文本节点 + CSS Highlight ranges）：在每个
 * `@syntrofic/<pkg>` 之后 splitText 并插入一个空的 `.docs-port-pad` span，它的
 * ::after 是 3 个隐形等宽字。splitText 按 DOM 规范会把高亮 range 迁到新节点，
 * 高亮不丢；复制按钮复制的是原始 code，选中复制也不含伪元素。所以命令/import
 * 路径的每个字符都落在官方同一列，pre-wrap/break-all 的折行与高度与官方一致。
 */
const PAD_CLASS = 'docs-port-pad';
// Code-block lines, and inline code rendered by the library <Markdown> (package pages).
const PAD_SCOPE = '.astryx-code-block__line-content, code.astryx-code';

function padTextNode(node: Text): void {
  let current: Text | null = node;
  while (current) {
    PORT_PACKAGE.lastIndex = 0;
    let next: Text | null = null;
    for (const match of current.data.matchAll(PORT_PACKAGE)) {
      const end = (match.index ?? 0) + match[0].length;
      if (end === current.length) {
        const sibling = current.nextSibling;
        if (sibling instanceof HTMLElement && sibling.classList.contains(PAD_CLASS)) break;
        const pad = document.createElement('span');
        pad.className = PAD_CLASS;
        pad.setAttribute('aria-hidden', 'true');
        current.after(pad);
        break;
      }
      const rest = current.splitText(end);
      const pad = document.createElement('span');
      pad.className = PAD_CLASS;
      pad.setAttribute('aria-hidden', 'true');
      current.after(pad);
      next = rest;
      break;
    }
    current = next;
  }
}

export function padPortStemsIn(root: Element): void {
  for (const line of root.querySelectorAll(PAD_SCOPE)) {
    if (!line.textContent?.includes('@syntrofic/')) continue;
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
    for (const n of nodes) {
      // InlineCode already wraps stems (withPortStems); don't pad twice.
      if (n.parentElement?.closest('.docs-port-stem')) continue;
      if (n.data.includes('@syntrofic/')) padTextNode(n);
    }
  }
}

/** Prose text inside library <Markdown> (package pages): same as withPortNames. */
function wrapPortNamesIn(root: Element): void {
  for (const md of root.querySelectorAll('.astryx-markdown')) {
    if (!md.textContent?.includes('@syntrofic/')) continue;
    const walker = document.createTreeWalker(md, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n as Text;
      if (!t.data.includes('@syntrofic/')) continue;
      if (t.parentElement?.closest('code, pre, .docs-port-name')) continue;
      nodes.push(t);
    }
    for (let node of nodes) {
      for (;;) {
        PORT_PACKAGE.lastIndex = 0;
        const match = PORT_PACKAGE.exec(node.data);
        if (!match) break;
        const name = match.index > 0 ? node.splitText(match.index) : node;
        const rest = name.length > match[0].length ? name.splitText(match[0].length) : null;
        const outer = document.createElement('span');
        outer.className = 'docs-port-name';
        outer.dataset.upstream = match[0].replace('@syntrofic/', '@astryxdesign/');
        const inner = document.createElement('span');
        name.replaceWith(outer);
        inner.append(name);
        outer.append(inner);
        if (!rest) break;
        node = rest;
      }
    }
  }
}

type PadHost = HTMLElement & {__portPadObserver?: MutationObserver};

/** `v-port-stems`: keep code-block columns aligned with the official site. */
export const vPortStems = {
  mounted(el: PadHost) {
    const run = () => {
      padPortStemsIn(el);
      wrapPortNamesIn(el);
    };
    run();
    el.__portPadObserver = new MutationObserver(run);
    el.__portPadObserver.observe(el, {childList: true, subtree: true, characterData: true});
  },
  unmounted(el: PadHost) {
    el.__portPadObserver?.disconnect();
  },
};
