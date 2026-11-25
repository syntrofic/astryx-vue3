// Copyright (c) Meta Platforms, Inc. and affiliates.
// Offline counterpart of the publication checks in Astryx's scripts/npm/verify-published.mjs.

import {createHash, createPublicKey, verify} from 'node:crypto';
import {createReadStream, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {registryOrigin} from './npm-registry.mjs';

const keyScheme = 'ecdsa-sha2-nistp256';
const integrityAlgorithms = ['sha512', 'sha384', 'sha256'];

function base64(value) {
  if (typeof value !== 'string') return null;
  const bytes = Buffer.from(value, 'base64');
  return bytes.length && bytes.toString('base64') === value ? bytes : null;
}

function trustedKey(keys, keyId) {
  const matching = keys?.keys?.filter(key => key.keyid === keyId) ?? [];
  if (matching.length !== 1) throw new Error('Expected one key matching the independently pinned fingerprint.');
  const [entry] = matching;
  const bytes = base64(entry.key);
  if (!bytes || entry.keytype !== keyScheme || entry.scheme !== keyScheme) {
    throw new Error('The pinned registry key must use ECDSA P-256.');
  }
  const key = createPublicKey({key: bytes, format: 'der', type: 'spki'});
  const fingerprint = createHash('sha256').update(key.export({format: 'der', type: 'spki'}))
    .digest('base64').replace(/=+$/, '');
  if (key.asymmetricKeyDetails?.namedCurve !== 'prime256v1' ||
      keyId.replace(/=+$/, '') !== `SHA256:${fingerprint}`) {
    throw new Error('The registry public key does not match the pinned fingerprint.');
  }
  if (entry.expires !== null && !(Date.parse(entry.expires) > Date.now())) {
    throw new Error('The pinned registry key is expired or has an invalid expiry.');
  }
  return key;
}

export function registryTarballUrl(manifest, name, version) {
  const location = new URL(manifest?.dist?.tarball ?? '');
  const basename = name.split('/').at(-1);
  if (location.origin !== registryOrigin || location.username || location.password ||
      location.search || location.hash ||
      decodeURIComponent(location.pathname) !== `/${name}/-/${basename}-${version}.tgz`) {
    throw new Error('The captured tarball URL does not identify this npm registry package.');
  }
  return location.href;
}

export async function verifyRegistryEvidence({packument, keys, tarball, name, version, tag = 'latest', keyId}) {
  if (packument.name !== name || !Object.hasOwn(packument.versions ?? {}, version)) {
    throw new Error(`Packument is missing ${name}@${version}.`);
  }
  const manifest = packument.versions[version];
  if (manifest.name !== name || manifest.version !== version) {
    throw new Error('Registry version metadata does not match the requested package.');
  }
  if (!Object.hasOwn(packument['dist-tags'] ?? {}, tag) || packument['dist-tags'][tag] !== version) {
    throw new Error(`Captured dist-tag ${tag} does not point to ${version}.`);
  }

  const location = registryTarballUrl(manifest, name, version);
  const {dist} = manifest;

  const integrity = dist.integrity;
  if (typeof integrity !== 'string') throw new Error('Registry metadata has no tarball integrity.');
  const key = trustedKey(keys, keyId);
  const payload = Buffer.from(`${name}@${version}:${integrity}`);
  const signatures = Array.isArray(dist.signatures) ? dist.signatures : [];
  if (!signatures.some(({keyid, sig}) => {
    const bytes = base64(sig);
    return keyid === keyId && bytes != null && verify('sha256', payload, key, bytes);
  })) {
    throw new Error('No valid npm registry signature matches the pinned key.');
  }

  const tokens = integrity.trim().split(/\s+/);
  const algorithm = integrityAlgorithms.find(candidate =>
    tokens.some(token => token.startsWith(candidate + '-')));
  if (!algorithm) throw new Error('Expected a SHA-256 or stronger tarball integrity digest.');
  const digest = createHash(algorithm);
  for await (const chunk of createReadStream(tarball)) digest.update(chunk);
  const computed = `${algorithm}-${digest.digest('base64')}`;
  if (!tokens.includes(computed)) throw new Error('Retained tarball bytes do not match the signed integrity.');
  return {name, version, tag, tarball: location, integrity, verifiedKeyId: keyId};
}

async function main() {
  const {values} = parseArgs({options: {
    packument: {type: 'string'}, keys: {type: 'string'}, tarball: {type: 'string'},
    name: {type: 'string'}, version: {type: 'string'}, tag: {type: 'string'}, 'key-id': {type: 'string'},
  }});
  const {packument, keys, tarball, name, version, tag, 'key-id': keyId} = values;
  if (!packument || !keys || !tarball || !name || !/^\d+\.\d+\.\d+$/.test(version ?? '') || !keyId) {
    throw new Error('Usage: verify-registry-evidence.mjs --packument FILE --keys FILE --tarball FILE --name PACKAGE --version X.Y.Z --key-id FINGERPRINT [--tag TAG]');
  }
  const result = await verifyRegistryEvidence({
    packument: JSON.parse(readFileSync(packument, 'utf8')),
    keys: JSON.parse(readFileSync(keys, 'utf8')),
    tarball, name, version, tag, keyId,
  });
  console.log(JSON.stringify(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
