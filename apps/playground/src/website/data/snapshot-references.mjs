// Project the local CLI's published reference records into the site's common doc blocks.
import {readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const quote = value => {
  if (value == null) return '';
  const text = String(value).replace(/\n/g, ' ');
  const fence = text.includes('`') ? '``' : '`';
  return fence + text + fence;
};
const code = (lang, value, label) => ({type: 'code', lang, code: value, label});
const link = (kind, name) => `{@link ${kind}:${name}}`;
const list = items => ({type: 'list', items});

function sectionsFor(doc) {
  const sections = [];
  function section(id, title, content) {
    if (content.length) sections.push({id, title, content});
  }
  function table(id, title, headers, rows) {
    if (rows?.length) section(id, title, [{type: 'table', headers, rows}]);
  }
  function examples(lang, property) {
    section('examples', 'Examples', (doc.examples ?? []).flatMap(example =>
      typeof example[property] === 'string' ? [code(lang, example[property], example.label)] : []));
  }

  if (doc.type === 'command') {
    const invocation = [doc.displayName, ...(doc.args ?? []).map(({name, required, variadic}) => {
      const value = variadic ? name + '…' : name;
      return required ? '<' + value + '>' : '[' + value + ']';
    }), doc.options?.length ? '[options]' : ''].filter(Boolean).join(' ');
    section('usage', 'Usage', [code('bash', invocation)]);
    table('arguments', 'Arguments', ['Name', 'Required', 'Description'], doc.args?.map(arg => [
      quote(arg.name), arg.required ? 'Yes' : 'No', arg.description ?? '',
    ]));
    table('options', 'Options', ['Option', 'Description', 'Choices', 'Default'], doc.options?.map(option => [
      quote(option.flag), option.description ?? '', (option.choices ?? []).map(quote).join(', '), quote(option.default),
    ]));
    section('subcommands', 'Subcommands', doc.subcommands?.length
      ? [list(doc.subcommands.map(name => link('command', name.startsWith(doc.name + ' ') ? name : doc.name + ' ' + name)))]
      : []);
    examples('bash', 'cli');
    table('exit-codes', 'Exit codes', ['Code', 'Condition'], doc.exitCodes?.map(row => [quote(row.code), row.when]));
    const behavior = [
      doc.stability && `Stability: ${quote(doc.stability)}`,
      doc.outsideProject && `Outside a project: ${quote(doc.outsideProject)}`,
      doc.requires?.length && `Required capabilities: ${doc.requires.map(quote).join(', ')}`,
      doc.replaces && `Replaces ${link('command', doc.replaces)}`,
    ].filter(Boolean);
    if (behavior.length) section('behavior', 'Behavior', [list(behavior)]);
    if (doc.fn) section('api', 'Programmatic API', [list([link('function', doc.fn)])]);
    const related = [
      ...(doc.related ?? []).map(name => link('command', name)),
      ...(doc.pointers ?? []).map(pointer => [pointer.text, ...pointer.commands.map(name => link('command', name))].join(' ')),
    ];
    if (related.length) section('related', 'Related commands', [list(related)]);
  }
  if (doc.type === 'function') {
    const signature = [
      doc.importPath && code('typescript', `import {${doc.name}} from '${doc.importPath}';`, 'Import'),
      doc.signature && code('typescript', doc.signature),
    ].filter(Boolean);
    section('signature', 'Signature', signature);
    table('parameters', 'Parameters', ['Parameter', 'Type', 'Required', 'Description', 'Default'], doc.params?.map(param => [
      quote(param.name), quote(param.type), param.required ? 'Yes' : 'No', param.description ?? '', quote(param.default),
    ]));
    table('returns', 'Returns', ['Value', 'Type', 'Description'], doc.returns?.map(item => [
      quote(item.name), quote(item.type), item.description ?? '',
    ]));
    table('errors', 'Errors', ['Code', 'Condition'], doc.throws?.map(item => [quote(item.code), item.when]));
    examples('typescript', 'code');
    if (doc.command) section('command', 'CLI command', [list([link('command', doc.command)])]);
    if (doc.related?.length) section('related', 'Related functions', [list(doc.related.map(name => link('function', name)))]);
  }
  if (doc.type === 'schema') {
    if (doc.appliesTo) section('applies-to', 'Applies to', [code('text', doc.appliesTo)]);
    const fields = entries => (entries ?? []).flatMap(field => [[
      quote(field.name), quote(field.type), field.required ? 'Yes' : 'No', field.description ?? '', quote(field.example),
    ], ...fields(field.fields)]);
    table('fields', 'Fields', ['Name', 'Type', 'Required', 'Description', 'Example'], fields(doc.fields));
    examples('typescript', 'code');
  }
  if (doc.type === 'enum') {
    table('members', 'Values', ['Value', 'Description'], doc.members?.map(member => [quote(member.value), member.description ?? '']));
  }
  section('notes', 'Notes', [
    ...(doc.type !== 'command' && doc.stability ? [{type: 'prose', text: `Stability: ${quote(doc.stability)}`}] : []),
    ...(doc.notes ?? []),
  ]);
  return sections;
}

export async function readReferences(packageRoot) {
  const {routeSegment} = await import(pathToFileURL(join(packageRoot, 'foundation/discovery/docs-section-key.mjs')).href);
  const {KIND_GROUPS} = await import(pathToFileURL(join(packageRoot, 'foundation/doc-compiler/generated-levels.mjs')).href);
  const references = new Map();
  const directories = ['clients/cli/commands', 'api', 'authoring', 'foundation'];
  for (const directory of directories) {
    const root = join(packageRoot, directory);
    for (const filename of (await readdir(root, {recursive: true})).sort()) {
      if (!filename.endsWith('.doc.mjs')) continue;
      const {doc} = await import(pathToFileURL(join(root, filename)).href);
      if (!doc?.name || !['command', 'function', 'schema', 'enum'].includes(doc.type)) continue;
      const group = KIND_GROUPS[doc.type];
      const parent = doc.type === 'command' ? doc.namespace : `${doc.namespace}/${group.segment}`;
      const route = `${parent}/${routeSegment(doc.name)}`;
      references.set(route, {
        slug: route,
        route,
        kind: doc.type,
        referenceName: doc.name,
        title: doc.displayName ?? doc.name,
        description: doc.description ?? doc.summary ?? '',
        keywords: doc.keywords ?? [],
        sections: sectionsFor(doc),
      });
    }
  }
  const leaves = [...references.values()];
  const indexPaths = ['cli/commands', 'cli/api/functions', 'cli/api/schemas', 'cli/api/enums', 'authoring/schemas'];
  const indexes = indexPaths.flatMap(path => {
    const items = leaves.filter(doc => doc.route.slice(0, doc.route.lastIndexOf('/')) === path)
      .sort((a, b) => a.title.localeCompare(b.title, 'en'));
    if (!items.length) return [];
    const group = KIND_GROUPS[items[0].kind];
    return [{
      slug: path, route: path, title: group.title, description: group.summary, keywords: [group.title],
      sections: [{id: 'reference', title: 'Reference', content: [list(items.map(doc => link(doc.kind, doc.referenceName)))]}],
    }];
  });
  return {leaves, indexes};
}
