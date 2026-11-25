// Release notes © Meta Platforms, Inc. and affiliates, MIT (LICENSES/Astryx-MIT.txt).
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const revision = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';
const repository = 'https://github.com/meta/astryx';
const source = `https://raw.githubusercontent.com/meta/astryx/${revision}/packages`;
const input = process.argv[2];
const output = new URL('./changelog/', import.meta.url);
const releasesPerPage = 5;
const releaseHeading = /^#\s+(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)[ \t]*$/gm;

async function readChangelog(pkg) {
  if (input) return readFile(join(input, `packages_${pkg}_CHANGELOG.md`), 'utf8');
  const response = await fetch(`${source}/${pkg}/CHANGELOG.md`);
  if (!response.ok) throw new Error(`Unable to read ${pkg} changelog (${response.status})`);
  return response.text();
}

await mkdir(output, {recursive: true});
const packages = await Promise.all(['core', 'cli', 'richtext'].map(async slug => {
  const authored = (await readChangelog(slug)).replace(/\r\n/g, '\n');
  const headings = Array.from(authored.matchAll(releaseHeading));
  if (!headings.length) throw new Error(`No releases in the ${slug} changelog`);
  const releases = headings.map((heading, index) => ({
    version: heading[1],
    body: authored.slice(heading.index + heading[0].length, headings[index + 1]?.index)
      .replace(/\n+---\s*$/, '').trim(),
  }));
  const pageCount = Math.ceil(releases.length / releasesPerPage);
  await Promise.all(Array.from({length: pageCount}, (_, index) =>
    writeFile(new URL(`${slug}-${index + 1}.json`, output), JSON.stringify(
      releases.slice(index * releasesPerPage, (index + 1) * releasesPerPage),
    ) + '\n'),
  ));
  return {
    slug, name: `@astryxdesign/${slug}`, pageCount,
    source: `${repository}/blob/${revision}/packages/${slug}/CHANGELOG.md`,
    releases: releases.map(({version, body}, index) => ({
      version, page: Math.floor(index / releasesPerPage) + 1,
      categories: [...new Set(Array.from(body.matchAll(/^#### (.+)$/gm), match => match[1]))],
    })),
  };
}));
await writeFile(new URL('./changelog.generated.json', import.meta.url),
  JSON.stringify(packages, null, 2) + '\n');
