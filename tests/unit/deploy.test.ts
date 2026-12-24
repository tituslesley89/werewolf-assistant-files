import { spawnSync } from 'node:child_process';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';

const GOOD_BUILD = `mkdir -p dist/js dist/css
echo new > dist/js/new.js
echo new > dist/css/new.css
echo new > dist/index.html
echo new > dist/favicon.ico`;

let root = '';
const site = (path = '') => join(root, 'werewolf-assistant', path);

const write = (path: string, content = 'old') => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

const deploy = (build: string) => {
  const npm = join(root, 'bin/npm');
  write(npm, `#!/bin/bash\n${build}\n`);
  chmodSync(npm, 0o755);
  return spawnSync(join(root, 'source/cp_assets.sh'), {
    cwd: root,
    env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` },
    encoding: 'utf8',
  });
};

describe('copying the build to the site folder', () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'deploy-'));
    mkdirSync(join(root, 'source'));
    copyFileSync(resolve('cp_assets.sh'), join(root, 'source/cp_assets.sh'));
    ['.git/HEAD', 'LICENSE', 'index.html', 'js/old.js', 'css/old.css'].forEach((path) => write(site(path)));
  });

  afterEach(() => rmSync(root, { recursive: true }));

  it('builds, then replaces the old site from any folder', () => {
    const { status, stderr } = deploy(GOOD_BUILD);
    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(readdirSync(site('js'))).toEqual(['new.js']);
    expect(readdirSync(site('css'))).toEqual(['new.css']);
    expect(readdirSync(site()).sort())
      .toEqual(['.git', 'LICENSE', 'css', 'favicon.ico', 'index.html', 'js']);
  });

  it.each([
    ['the build fails', `${GOOD_BUILD}\nexit 1`],
    ['the icon is missing', `${GOOD_BUILD}\nrm dist/favicon.ico`],
    ['the build is incomplete', 'mkdir -p dist/js dist/css; echo new > dist/index.html'],
  ])('keeps the old site when %s', (_, build) => {
    expect(deploy(build).status).not.toBe(0);
    expect(existsSync(site('js/old.js'))).toBe(true);
    expect(existsSync(site('css/old.css'))).toBe(true);
    expect(existsSync(site('index.html'))).toBe(true);
  });

  it('explains when the site repository is missing', () => {
    rmSync(site(), { recursive: true });
    const { status, stderr } = deploy(GOOD_BUILD);
    expect(status).not.toBe(0);
    expect(stderr).toContain('werewolf-assistant');
    expect(stderr).toContain('not a git repository');
  });
});
