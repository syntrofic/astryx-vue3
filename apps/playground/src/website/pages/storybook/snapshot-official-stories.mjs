// Official Astryx Storybook titles and story names, © Meta Platforms, Inc. and affiliates (MIT).
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const commit = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';
const root = 'apps/storybook/stories/';
const [sourceFolder, treeFile] = process.argv.slice(2);
async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const tree = JSON.parse(treeFile
  ? await readFile(treeFile, 'utf8')
  : await fetchText(`https://api.github.com/repos/meta/astryx/git/trees/${commit}?recursive=1`));
const files = tree.tree.map(file => file.path).filter(path =>
  path.startsWith(root) && path.endsWith('.stories.tsx'));
const entries = [];
for (let index = 0; index < files.length; index += 16) {
  entries.push(...await Promise.all(files.slice(index, index + 16).map(async path => {
    const name = path.slice(root.length, -'.stories.tsx'.length).split('/').at(-1);
    const text = sourceFolder
      ? await readFile(join(sourceFolder, path.slice(root.length).replaceAll('/', '_')), 'utf8')
      : await fetchText(`https://raw.githubusercontent.com/meta/astryx/${commit}/${path}`);
    const title = /^\s*title:\s*(?:\x27([^\x27]+)\x27|"([^"]+)"),/m.exec(text);
    return {
      name,
      title: title?.[1] ?? title?.[2] ?? null,
      path,
      stories: Array.from(text.matchAll(/^export const ([A-Z]\w*)\s*(?::|=)/gm), match => match[1]),
    };
  })));
}
await writeFile(new URL('./officialStories.generated.json', import.meta.url),
  JSON.stringify({commit, entries}, null, 2) + '\n');
