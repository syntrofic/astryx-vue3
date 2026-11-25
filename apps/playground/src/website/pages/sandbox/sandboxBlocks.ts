import {defineAsyncComponent, type Component} from 'vue';
import blocks from './sandboxTemplateAuditBlocks.generated.json';

const components = import.meta.glob<Component>('./blocks/*/*.vue', {import: 'default'});
const sources = import.meta.glob<string>('./blocks/*/*.vue', {query: '?raw', import: 'default'});

export const sandboxBlocks = blocks;
const entries = new Map(sandboxBlocks.flatMap(block => {
  const path = `./blocks/${block.component}/${block.slug}.vue`;
  const loadComponent = components[path];
  const loadSource = sources[path];
  return loadComponent && loadSource ? [[block.slug, {
    ...block, view: defineAsyncComponent(loadComponent), loadSource,
  }] as const] : [];
}));

export function getSandboxBlock(slug: string | undefined) {
  return slug ? entries.get(slug) : undefined;
}

export function officialSandboxBlockUrl(slug: string): string {
  return `https://astryx.atmeta.com/sandbox/templates/${encodeURIComponent(slug)}/`;
}
