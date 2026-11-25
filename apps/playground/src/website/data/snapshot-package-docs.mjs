// Snapshots the released package references used by the upstream Astryx docsite.
// Astryx source excerpts © Meta Platforms, Inc., distributed under LICENSES/Astryx-MIT.txt.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const revision = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';
const raw = `https://raw.githubusercontent.com/meta/astryx/${revision}/packages`;
const source = `https://github.com/meta/astryx/blob/${revision}/packages`;
const localSnapshot = process.argv[2];
const packages = [
  ['core', 'Astryx Core', ['Component Docs', 'Page Layouts', 'Related Packages']],
  ['cli', 'Astryx CLI', ['Install it once for your computer', "Reading the CLI's own docs", 'Finding things: `astryx search`']],
  ['richtext', 'Astryx Rich Text', ['Overview', 'Built on Lexical', 'Install', 'Editing code blocks', 'Examples']],
];

async function readPackageFile(name, file) {
  if (localSnapshot) return readFile(join(localSnapshot, `${name}.${file}`), 'utf8');
  const url = `${raw}/${name}/${file}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

function sections(markdown) {
  const result = [];
  let heading = 'Overview';
  let lines = [];
  let fence = '';
  for (const line of markdown.split(/\r?\n/).slice(1)) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch && (!fence || fenceMatch[1][0] === fence[0])) {
      fence = fence && fenceMatch[1].length >= fence.length ? '' : (fence || fenceMatch[1]);
    }
    const candidate = fence ? null : /^## (.+)$/.exec(line);
    if (candidate) {
      result.push([heading, lines.join('\n').trim()]);
      heading = candidate[1];
      lines = [];
    } else {
      lines.push(line);
    }
  }
  result.push([heading, lines.join('\n').trim()]);
  return new Map(result);
}

const documents = await Promise.all(packages.map(async ([name, title, headings]) => {
  const [manifestText, readme] = await Promise.all([
    readPackageFile(name, 'package.json'), readPackageFile(name, 'README.md'),
  ]);
  const {description, version, name: packageName} = JSON.parse(manifestText);
  const content = sections(readme);
  return {
    slug: `packages/${name}`, title, description, keywords: [packageName, 'upstream', 'package reference'],
    upstream: {name: packageName, version, source: `${source}/${name}/README.md`},
    sections: headings.map(heading => {
      const body = content.get(heading);
      if (!body) throw new Error(`Missing README section for ${name}: ${heading}`);
      const id = heading.toLowerCase().replace(/['`]/g, '').replace(/[^a-z0-9]+/g, '-');
      const prose = body.replace(
        'https://github.com/meta/astryx/tree/main/packages/cli',
        '#/docs/packages/cli',
      );
      return {id, title: heading.replaceAll('`', ''), content: [{type: 'prose', text: prose}]};
    }),
  };
}));
await writeFile(new URL('packageDocs.generated.json', import.meta.url), `${JSON.stringify(documents, null, 2)}\n`);
