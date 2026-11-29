import {defineAsyncComponent, type Component} from 'vue';
import blocks from './sandboxTemplateAuditBlocks.generated.json';

const components = import.meta.glob<Component>('./blocks/*/*.vue', {import: 'default'});
const sources = import.meta.glob<string>('./blocks/*/*.vue', {query: '?raw', import: 'default'});

export const sandboxBlocks = blocks;

function requiredSandboxBlockLoader<T>(loader: T | undefined, kind: 'component' | 'source', slug: string, path: string): T {
  if (!loader) throw new Error(`Missing sandbox block ${kind} loader for ${slug} at ${path}`);
  return loader;
}

const entries = new Map(sandboxBlocks.map(block => {
  const path = `./blocks/${block.component}/${block.slug}.vue`;
  const loadComponent = requiredSandboxBlockLoader(components[path], 'component', block.slug, path);
  const loadSource = requiredSandboxBlockLoader(sources[path], 'source', block.slug, path);
  return [block.slug, {
    ...block, view: defineAsyncComponent(loadComponent), loadSource,
  }] as const;
}));

export function getSandboxBlock(slug: string | undefined) {
  return slug ? entries.get(slug) : undefined;
}

export function officialSandboxBlockUrl(slug: string): string {
  return `https://astryx.atmeta.com/sandbox/templates/${encodeURIComponent(slug)}/`;
}
