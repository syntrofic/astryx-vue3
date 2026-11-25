// Snapshot the published English guides and their topic indexes.
import {readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {readReferences} from './snapshot-references.mjs';
import {addIconDefinitions} from './snapshot-icon-definitions.mjs';
import {fileURLToPath, pathToFileURL} from 'node:url';

const packageRoot = fileURLToPath(new URL(
  '../../../../../.reference/node_modules/@astryxdesign/cli/',
  import.meta.url,
));
const source = join(packageRoot, 'assets/docs');
const filenames = await readdir(source, {recursive: true});
const records = [];
for (const filename of filenames.sort()) {
  if (!filename.endsWith('.doc.mjs')) continue;
  const {docs} = await import(pathToFileURL(join(source, filename)).href);
  if (docs?.name && docs.title) records.push(docs);
}

const recordsByName = new Map(records.map(doc => [doc.name, doc]));
function routeFor(doc) {
  const names = [doc.name];
  let parent = doc.placement?.parent;
  while (parent?.startsWith('namespace:')) {
    const namespace = recordsByName.get(parent.slice('namespace:'.length));
    if (!namespace || names.includes(namespace.name)) break;
    names.unshift(namespace.name);
    parent = namespace.placement?.parent;
  }
  return names.join('/');
}

const documents = new Map();
for (const doc of records) {
  if (doc.type === 'component' || doc.type === 'page' || doc.name === 'getting-started') continue;
  let sections = doc.sections;
  if (doc.type === 'namespace') {
    sections = [{id: 'overview', title: 'Overview', content: [
      {type: 'prose', text: doc.summary},
      ...(doc.blocks ?? []),
    ]}];
    for (const [name, slot] of Object.entries(doc.slots ?? {})) {
      const children = records.filter(child => child.placement?.parent === `namespace:${doc.name}` && child.placement.slot === name)
        .sort((a, b) => (a.placement.order ?? 0) - (b.placement.order ?? 0) || a.title.localeCompare(b.title, 'en'));
      if (children.length > 0) {
        sections.push({id: name, title: slot.title, content: [{
          type: 'list', style: 'unordered',
          items: children.map(child => `{@link ${child.type}:${child.name}}`),
        }]});
      }
    }
  }
  if (!Array.isArray(sections) || sections.length === 0) continue;
  documents.set(doc.name, {
    slug: doc.name,
    route: routeFor(doc),
    title: doc.title,
    description: doc.description ?? doc.summary ?? '',
    keywords: doc.keywords ?? [],
    sections: sections.map(({id, title, content}) => ({id: id ?? null, title, content})),
  });
}
const {leaves, indexes} = await readReferences(packageRoot);
for (const reference of leaves) documents.set(reference.slug, reference);
for (const index of indexes) {
  const parent = index.route.slice(0, index.route.lastIndexOf('/'));
  const matchingParent = [...documents.values()].find(doc => doc.route === parent);
  const matchingIndex = [...documents.values()].find(doc => doc.route === index.route);
  if (matchingIndex) {
    matchingIndex.sections.push(...index.sections);
  } else {
    documents.set(index.slug, index);
    if (matchingParent) {
      let reference = matchingParent.sections.find(section => section.id === 'reference-groups');
      if (!reference) {
        reference = {id: 'reference-groups', title: 'Reference', content: [{type: 'list', items: []}]};
        matchingParent.sections.push(reference);
      }
      reference.content[0].items.push(`{@link namespace:${index.slug}}`);
    }
  }
}
await addIconDefinitions(packageRoot, documents);
await writeFile(new URL('./guides.generated.json', import.meta.url),
  `[\n${Array.from(documents.values(), doc => JSON.stringify(doc)).join(',\n')}\n]\n`);
