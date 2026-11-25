// Read current definitions and source mappings using the installed CLI.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function addIconDefinitions(packageRoot, documents) {
  const index = documents.get('icon-definitions');
  if (!index) return;
  const {astryxIconDefinitions} = await import(pathToFileURL(join(packageRoot, 'foundation/discovery/icon-definition-discovery.mjs')).href);
  const {routeSegment} = await import(pathToFileURL(join(packageRoot, 'foundation/discovery/docs-section-key.mjs')).href);
  const {definitions} = astryxIconDefinitions();
  const manifest = JSON.parse(await readFile(join(packageRoot, 'assets/icons/template-icons.json'), 'utf8'));
  const groupTitle = value => value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, first => first.toUpperCase());
  const groups = new Map();
  for (const {doc} of definitions) {
    const group = doc.group ?? 'other';
    const entries = groups.get(group) ?? [];
    entries.push(doc);
    groups.set(group, entries);
  }
  const sections = [...groups.entries()]
    .sort(([a], [b]) => a === 'other' ? 1 : b === 'other' ? -1 : a.localeCompare(b, 'en'))
    .map(([group, entries]) => {
      entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
      return {
        id: `group-${routeSegment(group)}`,
        title: groupTitle(group),
        content: [{
          type: 'table',
          headers: ['Definition', 'Usage', 'Search terms', 'Core', 'Template icon mapping'],
          rows: entries.map(doc => {
            const mapping = manifest.meanings[doc.name] ?? {};
            return [
              `\`${doc.name}\``,
              doc.description,
              doc.words.join(', '),
              doc.builtIn ? 'Built-in' : '',
              Object.entries(mapping).map(([source, name]) => `${source}: \`${name}\``).join(' · '),
            ];
          }),
          rowIds: entries.map(doc => `icon-${routeSegment(doc.name)}`),
        }],
      };
    });

  documents.get('icons')?.sections.push({
    id: 'cli-icon-definitions', title: 'CLI icon definitions', content: [{
      type: 'list', items: ['{@link namespace:icon-definitions}', '{@link generic:icon-sets}'],
    }],
  });

  index.sections.push(
    {id: 'usage-guides', title: 'Usage guides', content: [{
      type: 'list',
      items: [
        '[Core semantic icons](#/docs/icons)',
        '[Using icons in templates](#/docs/template-icons)',
        '{@link generic:icon-sets}',
        '{@link generic:icon-set-files}',
        '{@link command:experimental icon}',
      ],
    }]},
    {id: 'groups', title: 'Groups', content: [{
      type: 'list',
      items: sections.map(section => `[${section.title}](#${section.id})`),
    }]},
    ...sections,
  );
}
