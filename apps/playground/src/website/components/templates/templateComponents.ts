// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/components/templateComponents.ts.

/**
 * @file templateComponents.ts
 * @input Template slug.
 * @output The ported Vue page-template component, plus preload/loadedness
 *   tracking used by the gallery thumbnails and the preview dialog.
 * @position Shared lazy-loaded registry of template page components, keyed by
 *   slug — the single lookup both the gallery and the preview dialog use.
 *
 * The canonical port map lives in `website/data/portedTemplates.ts` (owned by
 * the template-port workstream); this module consumes it and adds the loading
 * bookkeeping the preview chrome needs. The glob below resolves to the same
 * files, so preloading warms the exact chunks the async components import —
 * no module is ever duplicated.
 */
import {shallowReactive, type Component} from 'vue';
import {PORTED_TEMPLATES} from '../../data/portedTemplates';

/**
 * Import loaders keyed by glob path (`import: 'default'` unwraps the SFC
 * default export). Same files as `portedTemplates.ts` — Vite keys the chunk
 * graph by resolved path, so both maps share chunks.
 */
const LOADERS = import.meta.glob<Component>(
  '../../../templates/*/*.vue',
  {import: 'default'},
);

function loaderPath(sourcePath: string): string {
  // sourcePath: 'apps/playground/src/templates/<dir>/<File>.vue'
  return `../../../templates/${sourcePath.replace(/^apps\/playground\/src\/templates\//, '')}`;
}

const loadedSlugs = shallowReactive(new Set<string>());

/** The ported Vue component for a slug, or undefined when there is no port. */
export function getTemplateComponent(slug: string): Component | undefined {
  return PORTED_TEMPLATES[slug]?.component;
}

/** Whether the template chunk has finished loading at least once. */
export function isTemplateLoaded(slug: string): boolean {
  return loadedSlugs.has(slug);
}

/**
 * Warm the template chunk before it is needed (near-viewport thumbnails,
 * prev/next navigation). Resolves immediately for already-loaded slugs.
 */
export function preloadTemplate(slug: string): Promise<boolean> {
  if (loadedSlugs.has(slug)) return Promise.resolve(true);
  const entry = PORTED_TEMPLATES[slug];
  if (!entry) return Promise.resolve(false);
  const load = LOADERS[loaderPath(entry.sourcePath)];
  if (!load) return Promise.resolve(false);
  return load().then(
    () => {
      loadedSlugs.add(slug);
      return true;
    },
    () => false,
  );
}

/** Mark a slug as loaded (the async component itself finished resolving). */
export function markTemplateLoaded(slug: string): void {
  loadedSlugs.add(slug);
}

/**
 * Post-processed upstream source for a template, lazy-loaded from the pinned
 * registry snapshot. Heavy (~1.8 MB JSON) — only the source view imports it.
 */
export async function loadTemplateSource(slug: string): Promise<string | null> {
  const module = await import('../../data/templateRegistry.generated.json');
  const registry = module.default as {
    templates: {slug: string; source: string | null}[];
  };
  return registry.templates.find(t => t.slug === slug)?.source ?? null;
}
