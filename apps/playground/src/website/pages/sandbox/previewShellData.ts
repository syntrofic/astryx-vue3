// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 PreviewShell (MIT).
import type {DefinedTheme} from '@syntrofic/core/theme';
import type {TreeListItemData} from '@syntrofic/core/TreeList';
import {SITE_THEMES} from '../../data/themes';
import {TEMPLATES} from '../../data/templates';
import {getPortedTemplate} from '../../data/portedTemplates';
import {sandboxTemplatePreviewId, sandboxTemplatePreviewPath} from '../../router';
import catalog from './catalog.generated.json';
import {getSandboxBlock, officialSandboxBlockUrl, sandboxBlocks} from './sandboxBlocks';

const themeNames = ['neutral', 'butter', 'matcha', 'stone', 'gothic', 'chocolate', 'y2k'] as const;
export type PreviewThemeName = typeof themeNames[number];
export type PreviewMode = 'light' | 'dark';
export const previewThemes = themeNames.map(name => ({
  name,
  label: SITE_THEMES.find(theme => theme.name === name)?.displayName ?? name,
  theme: {name, __built: true, tokens: {}} satisfies DefinedTheme,
}));
export function isPreviewTheme(value: unknown): value is PreviewThemeName {
  return typeof value === 'string' && previewThemes.some(theme => theme.name === value);
}

export function previewPath(value: string) {
  return (value.split('?', 1)[0] ?? '').replace(/^\/+|\/+$/g, '');
}

const localTemplates = TEMPLATES.filter(template => getPortedTemplate(template.id));
const templatesById = new Map(localTemplates.map(template => [template.id, template]));
const blocksByComponent = new Map<string, typeof sandboxBlocks>();
for (const block of sandboxBlocks) {
  const group = blocksByComponent.get(block.component);
  if (group) group.push(block);
  else blocksByComponent.set(block.component, [block]);
}
export const sceneGroups = catalog;

export const searchItems = [
  {id: '/sandbox', label: 'Sandbox home', auxiliaryData: {group: 'Sandbox'}},
  ...sceneGroups.flatMap(group => group.pages.map(page => ({
    id: '/sandbox/' + previewPath(page.href), label: page.name,
    auxiliaryData: {group: group.label, description: page.description},
  }))),
  ...localTemplates.map(page => ({
    id: sandboxTemplatePreviewPath(page.id), label: page.displayName,
    auxiliaryData: {group: 'Templates', description: page.description},
  })),
];
export function previewNavTree(currentPath: string): TreeListItemData[] {
  const active = sandboxTemplatePreviewId(currentPath);
  return [
    {id: 'pages', label: 'Pages', isExpanded: true, children: localTemplates.map(template => ({
      id: `page/${template.id}`, label: template.displayName, href: `#${sandboxTemplatePreviewPath(template.id)}`,
      isSelected: active === template.id,
    }))},
    {id: 'components', label: 'Components', children: [...blocksByComponent].sort(([a], [b]) => a.localeCompare(b)).map(([name, blocks]) => ({
      id: `component/${name}`, label: name, isExpanded: blocks.some(block => block.slug === active),
      children: blocks.map(block => ({
        id: `block/${block.slug}`, label: block.name.startsWith(`${name} — `) ? block.name.slice(name.length + 3) : block.name,
        href: getSandboxBlock(block.slug) ? `#${sandboxTemplatePreviewPath(block.slug)}` : officialSandboxBlockUrl(block.slug),
        isSelected: active === block.slug,
      })),
    }))},
  ];
}

export function previewPageLabel(path: string): string | undefined {
  const id = sandboxTemplatePreviewId(path);
  if (id) return templatesById.get(id)?.displayName ?? getSandboxBlock(id)?.name;
  return sceneGroups.flatMap(group => group.pages).find(page => previewPath(page.href) === path)?.name;
}

const sourceLoaders: Readonly<Partial<Record<string, () => Promise<string>>>> = {
  'pages/animated-layout-perf': () => import('./AnimatedLayoutPerf.vue?raw').then(module => module.default),
  'pages/codeblock-perf': () => import('./CodeBlockPerf.vue?raw').then(module => module.default),
  'pages/dictation-lab': () => import('./DictationLab.vue?raw').then(module => module.default),
  'pages/diffviewer-perf': () => import('./DiffViewerPerf.vue?raw').then(module => module.default),
  'pages/doc-discover': () => import('./DocDiscover.vue?raw').then(module => module.default),
  'pages/doc-docs': () => import('./DocDocs.vue?raw').then(module => module.default),
  'pages/doc-home': () => import('./DocHome.vue?raw').then(module => module.default),
  'pages/documentation': () => import('./DocumentationDemo.vue?raw').then(module => module.default),
  'pages/example-cards': () => import('./CardExamples.vue?raw').then(module => module.default),
  'pages/markdown-perf': () => import('./MarkdownPerf.vue?raw').then(module => module.default),
  'pages/showcase-components': () => import('./ShowcaseComponents.vue?raw').then(module => module.default),
  'pages/showcase-header': () => import('./ShowcaseHeader.vue?raw').then(module => module.default),
};
const paletteSource = () => import('./ThemePalette.vue?raw').then(module => module.default);
export function loadPreviewSource(path: string): Promise<string | undefined> {
  const id = sandboxTemplatePreviewId(path);
  if (id) return getPortedTemplate(id)?.loadSource() ?? getSandboxBlock(id)?.loadSource() ?? Promise.resolve(undefined);
  return sourceLoaders[path]?.() ??
    (/^pages\/(?:butter|gothic|neutral|stone|y2k)-palette$/.test(path) ? paletteSource() : Promise.resolve(undefined));
}

export function previewFrameUrl(docSlug: string, theme: PreviewThemeName, mode: PreviewMode, currentUrl: string): string {
  const url = new URL(currentUrl);
  const question = docSlug.indexOf('?');
  const params = new URLSearchParams(question < 0 ? '' : docSlug.slice(question + 1));
  params.set('embed', '1');
  params.set('theme', theme);
  params.set('mode', mode);
  url.hash = '/sandbox/' + previewPath(docSlug) + '?' + params.toString();
  return url.href;
}
