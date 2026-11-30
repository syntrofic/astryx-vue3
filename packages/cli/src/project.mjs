import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';

const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const absent = error => ['ERR_PACKAGE_PATH_NOT_EXPORTED', 'MODULE_NOT_FOUND'].includes(error.code);

export function findProject(cwd) {
  let directory = resolve(cwd);
  while (true) {
    const file = join(directory, 'package.json');
    if (existsSync(file)) return {directory, manifest: readJson(file), require: createRequire(file)};
    const parent = dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
}

export function installedVersion(project, name) {
  if (!project) return null;
  try {
    return readJson(project.require.resolve(`${name}/package.json`)).version;
  } catch (error) {
    if (!absent(error)) throw error;
  }

  // Core exposes docs.mjs even when its package.json is private to the export map.
  for (const specifier of name === '@syntrofic/core' ? [`${name}/docs.mjs`, name] : [name]) {
    let entry;
    try {
      entry = project.require.resolve(specifier);
    } catch (error) {
      if (!absent(error)) throw error;
      continue;
    }
    for (let dir = dirname(entry); dirname(dir) !== dir; dir = dirname(dir)) {
      const manifest = join(dir, 'package.json');
      if (!existsSync(manifest)) continue;
      const info = readJson(manifest);
      if (info.name === name) return info.version;
    }
  }
  return null;
}

export function declaredDependencies(project) {
  return {...project?.manifest.dependencies, ...project?.manifest.devDependencies, ...project?.manifest.peerDependencies};
}
