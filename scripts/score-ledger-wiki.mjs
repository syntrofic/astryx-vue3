// Copyright (c) Meta Platforms, Inc. and affiliates.
// Shared wiki transport for the Vue audit ledgers.

import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function gitOutput(error) {
  return `${error.stdout || ''}\n${error.stderr || ''}`.trim() || error.message;
}

export function wikiConfiguration(remoteEnv, branchEnv, remote = process.env[remoteEnv],
  branch = process.env[branchEnv] || 'master') {
  if (!remote) throw new Error(`set ${remoteEnv} to a Syntrofic wiki URL before --push`);
  const match = /^https:\/\/(github\.com|gitlab\.syntrofic\.com)\/syntrofic\/([A-Za-z0-9][A-Za-z0-9._-]*?)\.wiki(?:\.git)?$/.exec(remote);
  if (!match) throw new Error(`${remoteEnv} must be an HTTPS Syntrofic wiki URL on GitHub or GitLab`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch)) throw new Error(`invalid ${branchEnv}`);
  return {remote, branch, host: match[1], repository: match[2]};
}

export function cloneWiki(dir, {remote, branch}) {
  if (!dir || fs.existsSync(dir)) throw new Error('wiki clone requires a fresh directory');
  git(path.dirname(dir), 'clone', '--depth', '1', '--branch', branch, '--', remote, dir);
  if (git(dir, 'remote', 'get-url', '--push', 'origin') !== remote) {
    throw new Error('git rewrote the configured wiki push URL');
  }
  return fs.realpathSync(dir);
}

export function wikiCommitUrl(sha, {host, repository}) {
  return host === 'github.com'
    ? `https://github.com/syntrofic/${repository}/wiki/_compare/${sha}`
    : `https://gitlab.syntrofic.com/syntrofic/${repository}/-/wikis/history`;
}

export function commitAndPushLedger(dir, file, apply, {config, filename, attempts = 2}) {
  const root = fs.realpathSync(dir);
  const target = path.resolve(file);
  if (path.basename(target) !== filename || fs.realpathSync(path.dirname(target)) !== root) {
    throw new Error(`wiki writes must target the root ${filename}`);
  }
  if (git(root, 'remote', 'get-url', '--push', 'origin') !== config.remote) {
    throw new Error('wiki origin does not match the configured push URL');
  }
  let lastFailure;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (git(root, 'status', '--porcelain')) throw new Error('wiki working copy has unrelated changes');
    const stat = fs.lstatSync(target, {throwIfNoEntry: false});
    if (stat && !stat.isFile()) throw new Error(`${filename} must be a regular file`);
    const applied = apply();
    if (stat && fs.readFileSync(target, 'utf8') === applied.text) {
      return {sha: null, url: null, applied};
    }
    try {
      if (!git(root, 'config', 'user.name') || !git(root, 'config', 'user.email')) throw new Error();
    } catch {
      throw new Error('no git identity configured — set user.name and user.email before --push');
    }
    fs.writeFileSync(target, applied.text);
    git(root, 'add', '--', filename);
    const {subject, body} = applied.message;
    try {
      const args = ['commit', '-m', subject];
      if (body) args.push('-m', body);
      git(root, ...args);
    } catch (error) {
      throw new Error(`could not commit the ledger: ${gitOutput(error)}`);
    }

    try {
      git(root, 'push', 'origin', `HEAD:refs/heads/${config.branch}`);
      const sha = git(root, 'rev-parse', 'HEAD');
      return {sha, url: wikiCommitUrl(sha, config), applied};
    } catch (error) {
      lastFailure = gitOutput(error);
      if (attempt === attempts || !/non-fast-forward|fetch first|stale info/i.test(lastFailure)) break;
      console.log('score-ledger: the wiki moved under us — re-applying onto the new tip.');
      git(root, 'fetch', '--depth', '1', 'origin', config.branch);
      git(root, 'reset', '--hard', 'FETCH_HEAD');
    }
  }
  throw new Error(`could not push the ledger: ${lastFailure}`);
}
