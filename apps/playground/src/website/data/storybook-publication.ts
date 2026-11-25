import {readFileSync} from 'node:fs';
import type {Plugin} from 'vite';
import {storyExportLabel, storyGroupId, storyId} from '../pages/storybook/storyIdentity.mjs';

interface StoryGroup {
  readonly name: string;
  readonly path: string;
  readonly title: string | null;
  readonly stories: readonly string[];
}

interface StoryEntryMetadata {
  readonly displayName?: string;
  readonly tags?: readonly string[];
  readonly excludedTags?: readonly string[];
}

interface StorySourceMetadata {
  readonly primaryComponent?: string;
  readonly importedComponents: readonly string[];
}

type VueApi = Record<string, Record<string, {readonly sourcePath: string}>>;

interface IndexEntryFields {
  id: string;
  title: string;
  name: string;
  importPath: string;
  tags: readonly string[];
}

type IndexEntry = IndexEntryFields & (
  {type: 'story'; subtype: 'story'; exportName: string; componentPath?: string}
  | {type: 'docs'; storiesImports: string[]}
);

const publishedIndexes = ['index.json', 'storybook/index.json'];
const readSnapshot = (name: string) => JSON.parse(readFileSync(new URL(`../pages/storybook/${name}`, import.meta.url), 'utf8'));

// Storybook 10.6.2 index v5. The original CSF identities describe the Vue stories
// served by iframe.html, and the preview uses the same identity functions.
export function buildStorybookIndex() {
  const catalog: {commit: string; entries: readonly StoryGroup[]} = readSnapshot('officialStories.generated.json');
  const metadata: {
    commit: string;
    entries: Readonly<Partial<Record<string, StoryEntryMetadata>>>;
    files: Readonly<Partial<Record<string, StorySourceMetadata>>>;
  } = readSnapshot('officialStoryMetadata.generated.json');
  const vueApi: VueApi = readSnapshot('vueStoryApi.generated.json');
  const components = Object.fromEntries(Object.entries(vueApi).flatMap(([packageName, exports]) =>
    Object.entries(exports).map(([name, api]) => [`${packageName}/${name}`, api.sourcePath]),
  ));
  if (metadata.commit !== catalog.commit) throw new Error('Storybook publication requires matching source snapshots.');
  const entries = new Map<string, IndexEntry>();
  const files = new Map<string, {components: readonly string[]; exports: readonly string[]}>();

  for (const group of catalog.entries) {
    const title = group.title ?? group.name;
    const importPath = `./${group.path.slice('apps/storybook/'.length)}`;
    const source = metadata.files[group.path];
    const componentPath = source?.primaryComponent ? components[source.primaryComponent] : undefined;
    files.set(importPath, {components: source?.importedComponents ?? [], exports: group.stories});
    const stories = group.stories.map(exportName => {
      const meta = metadata.entries[`${group.path}:${exportName}`];
      const tags = [...new Set(['dev', 'test', 'manifest', ...(meta?.tags ?? [])])]
        .filter(tag => !meta?.excludedTags?.includes(tag));
      return {id: storyId(group.path, group.title, exportName), type: 'story' as const,
        subtype: 'story' as const, title, name: meta?.displayName ?? storyExportLabel(exportName), importPath,
        exportName, tags, ...(componentPath ? {componentPath} : {})};
    });
    const first = stories[0];
    if (first && stories.some(story => story.tags.includes('autodocs'))) {
      const id = `${storyGroupId(group.path, group.title)}--docs`;
      const existing = entries.get(id);
      if (existing?.type === 'docs') {
        existing.storiesImports.push(importPath);
      } else if (!existing) {
        entries.set(id, {id, type: 'docs', title, name: 'Docs', importPath, tags: first.tags, storiesImports: []});
      }
    }
    for (const story of stories) {
      if (entries.get(story.id)?.type === 'story') throw new Error(`Duplicate Storybook ID ${story.id}.`);
      entries.set(story.id, story);
    }
  }

  return {v: 5, entries: Object.fromEntries(entries), syntrofic: {components, files: Object.fromEntries(files)}};
}

export function storybookPublication(): Plugin {
  let mount = '/';
  return {
    name: 'syntrofic-storybook-publication',
    configResolved(config) {
      mount = config.base.startsWith('/') ? config.base : '/';
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const pathname = req.url?.split('?', 1)[0];
        if (!publishedIndexes.some(index => pathname === mount + index)) return next();
        try {
          const source = JSON.stringify(buildStorybookIndex());
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(req.method === 'HEAD' ? undefined : source);
        } catch (error) {
          next(error);
        }
      });
    },
    generateBundle() {
      const source = JSON.stringify(buildStorybookIndex()) + '\n';
      for (const fileName of publishedIndexes) this.emitFile({type: 'asset', fileName, source});
    },
  };
}
