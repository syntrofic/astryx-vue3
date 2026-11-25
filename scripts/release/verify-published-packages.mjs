// Copyright (c) Meta Platforms, Inc. and affiliates.

import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream, createWriteStream, mkdirSync, mkdtempSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {readRegistry, registryJson, registryTags, registryVersion} from './npm-registry.mjs';
import {declaredReleaseVersion, isStablePackage, stableVersionPattern, workspaceManifests} from './release-versions.mjs';
import {comparePackageTrees, requireIdentity} from './verify-published.mjs';
import {registryTarballUrl, verifyRegistryEvidence} from './verify-registry-evidence.mjs';

const versionTag = version => `v${version}`;

function gitAt(root, args) {
  return execFileSync('git', args, {cwd: root, maxBuffer: 32 * 1024 * 1024});
}

function taggedPackages(root, version, expectedHead) {
  const git = (...args) => gitAt(root, args);
  const tag = versionTag(version);
  const head = git('rev-parse', 'HEAD').toString('utf8').trim();
  const tagged = git('rev-parse', '--verify', `refs/tags/${tag}^{commit}`).toString('utf8').trim();
  if (head !== tagged || expectedHead && head !== expectedHead) {
    throw new Error(`Expected a checkout of ${tag} at the verified release commit.`);
  }
  const declaration = declaredReleaseVersion(git, head);
  if (declaration.version !== version) {
    throw new Error(`${tag} declares version ${declaration.version}.`);
  }
  const packages = workspaceManifests(git, head).filter(isStablePackage).map(({path, manifest}) => ({
    path: dirname(path), name: manifest.name, version: manifest.version,
  })).sort((a, b) => a.name.localeCompare(b.name));
  return {head, tag, version, packages};
}

function requireCleanSources(root) {
  if (gitAt(root, ['status', '--porcelain=v1', '--untracked-files=normal']).length) {
    throw new Error('Published-byte comparison requires clean tracked sources and only ignored build output.');
  }
}

async function fetchPublishedPackage({directory, name, version, distTag, keyId, keys}) {
  const [manifest, tags] = await Promise.all([registryVersion(name, version), registryTags(name)]);
  if (!manifest || tags?.[distTag] !== version) {
    throw new Error(`npm registry has not recorded ${name}@${version} under ${distTag}.`);
  }
  const url = registryTarballUrl(manifest, name, version);
  const response = await readRegistry(url, 'application/octet-stream');
  const tarball = join(directory, 'published.tgz');
  await pipeline(response.body, createWriteStream(tarball, {flags: 'wx'}));
  const packument = {name, versions: {[version]: manifest}, 'dist-tags': tags};
  const evidence = await verifyRegistryEvidence({packument, keys, tarball, name, version, tag: distTag, keyId});
  return {tarball, evidence};
}

function packLocal(cwd, directory) {
  mkdirSync(directory);
  execFileSync('pnpm', ['pack', '--pack-destination', directory], {cwd, timeout: 180_000});
  const tarballs = readdirSync(directory, {withFileTypes: true})
    .filter(file => file.isFile() && file.name.endsWith('.tgz'));
  if (tarballs.length !== 1) throw new Error(`Expected one local package tarball for ${cwd}.`);
  return join(directory, tarballs[0].name);
}

async function extractPackage(unpack, file, directory) {
  mkdirSync(directory);
  const seen = new Set();
  let rejected;
  await unpack({file, cwd: directory, strict: true, preserveOwner: false, chmod: false,
    filter(path, entry) {
      const name = path.replace(/\/$/, '');
      const parts = name.split('/');
      const allowedType = entry.type === 'File' || entry.type === 'OldFile' || entry.type === 'Directory';
      if (!allowedType || parts[0] !== 'package' || (parts.length === 1 && entry.type !== 'Directory') ||
          parts.some(part => !part || part === '.' || part === '..' || part.includes('\\')) || seen.has(name)) {
        rejected ??= path;
        return false;
      }
      seen.add(name);
      return true;
    },
  });
  if (rejected !== undefined) throw new Error(`Package archive contains an invalid entry: ${JSON.stringify(rejected)}`);
  return join(directory, 'package');
}

async function tarballDigest(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function verifyPackages(root, plan, {keyId, distTag}) {
  requireCleanSources(root);
  if (plan.packages.length === 0) {
    return {...plan, kind: 'published-package-parity', status: 'private-workspace', distTag};
  }
  if (!keyId) throw new Error('Public npm packages require an independently pinned --key-id.');
  const {x: unpack} = await import('tar');
  const keys = await registryJson('/-/npm/v1/keys');
  const scratch = mkdtempSync(join(tmpdir(), 'syntrofic-published-parity-'));
  const packages = [];
  try {
    for (const {path, name, version} of plan.packages) {
      const directory = mkdtempSync(join(scratch, 'package-'));
      const localTarball = packLocal(join(root, path), join(directory, 'local-pack'));
      const {tarball, evidence} = await fetchPublishedPackage({directory, name, version, distTag, keyId, keys});
      const local = await extractPackage(unpack, localTarball, join(directory, 'local'));
      const published = await extractPackage(unpack, tarball, join(directory, 'published'));
      requireIdentity(local, name, version);
      requireIdentity(published, name, version);
      const differences = comparePackageTrees(local, published);
      if (differences.length) throw new Error(`${name}@${version}\n${differences.join('\n')}`);
      packages.push({...evidence, localTarballSha256: await tarballDigest(localTarball)});
      rmSync(directory, {recursive: true, force: true});
    }
    requireCleanSources(root);
    taggedPackages(root, plan.version, plan.head);
    return {...plan, kind: 'published-package-parity', status: 'verified', distTag, packages};
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

async function main() {
  const {values} = parseArgs({options: {
    root: {type: 'string'}, version: {type: 'string'}, tag: {type: 'string', default: 'latest'},
    'expected-head': {type: 'string'}, 'key-id': {type: 'string'}, list: {type: 'boolean'},
  }});
  const {version, tag: distTag, 'key-id': keyId, 'expected-head': expectedHead} = values;
  if (!stableVersionPattern.test(version ?? '') || expectedHead && !/^[a-f0-9]{40}$/.test(expectedHead)) {
    throw new Error('Usage: verify-published-packages.mjs --version X.Y.Z [--root PATH] [--expected-head SHA] [--key-id FINGERPRINT] [--tag TAG] [--list]');
  }
  const root = resolve(values.root ?? process.cwd());
  const plan = taggedPackages(root, version, expectedHead);
  const receipt = values.list ? plan : await verifyPackages(root, plan, {keyId, distTag});
  console.log(JSON.stringify(receipt, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
