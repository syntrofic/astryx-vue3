// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, isVNode, Teleport, type Component, type VNode, type VNodeChild} from 'vue';
import {TEXT_TYPE_TO_FORMAT, type LexicalEditor} from 'lexical';
import {parseInlineAst, parseMarkdownAst} from '@syntrofic/core/Markdown/parser';
import {MarkdownPluginNodeRenderer} from '@syntrofic/core/Markdown/plugin-renderer';
import type {MarkdownExtensionNode, MarkdownPluginEntry} from '@syntrofic/core/Markdown/plugins';
import {setRichTextExtensionNodeDecorator, type RichTextExtensionNodeFacts} from '../markdownExtensionNode';

const marks = [
  ['bold', 'strong'],
  ['italic', 'em'],
  ['strikethrough', 'del'],
] as const;

export function deriveExtensionNode(
  facts: RichTextExtensionNodeFacts,
  plugins: ReadonlyArray<MarkdownPluginEntry>,
): MarkdownExtensionNode | null {
  const plugin = plugins.find(entry => entry.name === facts.plugin);
  if (!plugin || plugin.apiVersion !== facts.apiVersion) return null;
  const nodes = facts.display === 'inline'
    ? parseInlineAst(facts.source, {plugins: [plugin]})
    : parseMarkdownAst(facts.source, {plugins: [plugin]}).children;
  const [node] = nodes;
  if (nodes.length !== 1 || node?.type !== 'extension') return null;
  return node.plugin === facts.plugin && node.name === facts.name
    && node.display === facts.display && node.source === facts.source ? node : null;
}

function isRenderable(value: unknown): value is VNodeChild {
  return typeof value === 'string' || typeof value === 'number'
    || isVNode(value) || (Array.isArray(value) && value.every(isRenderable));
}

export function attachRichTextDecorators(
  editor: LexicalEditor,
  plugins: () => ReadonlyArray<MarkdownPluginEntry>,
  onChange: (portals: VNode[]) => void,
): () => void {
  const unregisterFactory = setRichTextExtensionNodeDecorator(editor, (facts, format) => {
    const NodeContents = () => {
      const entries = plugins();
      const node = deriveExtensionNode(facts, entries);
      let content: VNodeChild = node ? h(MarkdownPluginNodeRenderer, {plugins: entries, node}) : facts.source;
      for (const [mark, tag] of marks) {
        if ((format & TEXT_TYPE_TO_FORMAT[mark]!) !== 0) content = h(tag, [content]);
      }
      return content;
    };
    return h(NodeContents);
  });

  function draw(decorators: Record<string, unknown>) {
    const portals: VNode[] = [];
    for (const [key, content] of Object.entries(decorators)) {
      const target = editor.getElementByKey(key);
      if (target && isRenderable(content)) {
        portals.push(h(Teleport as unknown as Component, {to: target, key}, [content]));
      }
    }
    onChange(portals);
  }

  const unregisterDecorators = editor.registerDecoratorListener(draw);
  const unregisterRoot = editor.registerRootListener(() => draw(editor.getDecorators()));
  return () => {
    unregisterDecorators();
    unregisterRoot();
    unregisterFactory();
    onChange([]);
  };
}
