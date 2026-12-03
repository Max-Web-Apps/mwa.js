import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import semver from 'semver';

const root = fileURLToPath(new URL('../', import.meta.url));
const artifacts = join(root, 'artifacts', 'npm');
const registry = 'https://registry.npmjs.org/';
const repository = 'git+https://github.com/Max-Web-Apps/mwa.js.git';
const scope = '@mwa.js/';
const entryPoints = {
  bridge: 'isMWA',
  'init-data': 'validate',
  sdk: 'init',
  'sdk-react': 'useComputed',
  'sdk-vue': 'useComputed',
  'sdk-svelte': 'useComputed',
  'sdk-solid': 'useComputed',
};
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const packages = Object.entries(entryPoints).map(([directory, symbol]) => {
  const cwd = join(root, 'packages', directory);
  const manifest = readJson(join(cwd, 'package.json'));
  assert.equal(manifest.name, scope + directory);
  assert.equal(manifest.private ?? false, false);
  assert.equal(manifest.repository?.url, repository);
  assert.equal(manifest.publishConfig?.access, 'public');
  assert.equal(manifest.publishConfig?.registry, registry);
  assert.equal(semver.valid(manifest.version), manifest.version);
  const tarball = join(artifacts, 'mwa.js-' + directory + '-' + manifest.version + '.tgz');
  return { cwd, manifest, tarball, symbol };
});
const releaseVersion = packages[0].manifest.version;
assert(packages.every(pkg => pkg.manifest.version === releaseVersion), 'Packages must use one release version');

function run(command, args, { cwd = root, capture = false } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' ' + args[0] + ' failed (' + (result.status ?? result.signal) + ')');
  return result.stdout?.trim();
}

function npm(args, cwd = root) {
  const npmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (process.platform === 'win32') return run(process.execPath, [npmCli, ...args], { cwd });
  return run('npm', args, { cwd });
}

function verifyTag() {
  const tag = process.env.RELEASE_TAG;
  assert.equal(tag, 'v' + releaseVersion, 'GitHub Release tag must match all package versions');
  const prerelease = semver.prerelease(releaseVersion) !== null;
  assert.equal(process.env.RELEASE_PRERELEASE, String(prerelease), 'GitHub prerelease flag must match the version');
  const git = (...args) => run('git', args, { capture: true });
  const commit = git('rev-parse', '--verify', 'refs/tags/' + tag + '^{commit}');
  assert.equal(git('rev-parse', 'HEAD'), commit, 'Checkout must match the release tag');
  git('merge-base', '--is-ancestor', commit, 'refs/remotes/origin/main');
  return prerelease ? 'next' : 'latest';
}

function pack() {
  mkdirSync(artifacts, { recursive: true });
  for (const { cwd } of packages) {
    if (process.platform === 'win32') {
      run('cmd.exe', ['/d', '/c', 'pnpm pack --pack-destination ../../artifacts/npm'], { cwd });
    } else {
      run('pnpm', ['pack', '--pack-destination', '../../artifacts/npm'], { cwd });
    }
  }
}

function bootstrap() {
  const output = join(artifacts, 'bootstrap');
  mkdirSync(output, { recursive: true });
  const staging = mkdtempSync(join(tmpdir(), 'mwa-bootstrap-'));
  try {
    for (const { manifest } of packages) {
      const { name, license, repository, publishConfig } = manifest;
      writeFileSync(join(staging, 'package.json'), JSON.stringify({
        name, version: '0.0.0-bootstrap.0', description: 'Pre-release setup for mwa.js', license, repository, publishConfig,
      }));
      npm(['pack', '--ignore-scripts', '--pack-destination', output], staging);
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function inspectArchives() {
  const packageVersions = new Map(packages.map(({ manifest }) => [manifest.name, manifest.version]));
  return packages.map(pkg => {
    const { tarball, manifest } = pkg;
    const files = new Set(run('tar', ['-tzf', tarball], { capture: true }).split(/\r?\n/));
    const packed = JSON.parse(run('tar', ['-xOzf', tarball, 'package/package.json'], { capture: true }));
    assert.equal(packed.name, manifest.name);
    assert.equal(packed.version, manifest.version);
    assert.equal(packed.license, 'MIT');
    assert.equal(packed.repository?.url, repository);
    assert.equal(packed.publishConfig?.access, 'public');
    assert.equal(packed.publishConfig?.registry, registry);
    assert.deepEqual(packed.exports, manifest.exports);
    for (const file of ['README.md', 'LICENSE', 'dist/index.js', 'dist/index.cjs', 'dist/index.d.ts', 'dist/index.d.cts']) {
      assert(files.has('package/' + file), manifest.name + ' is missing ' + file);
    }
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies']) {
      for (const [name, range] of Object.entries(packed[field] ?? {})) {
        assert(!range.startsWith('workspace:'), manifest.name + ' has an unresolved workspace dependency');
        if (name.startsWith(scope)) {
          const version = packageVersions.get(name);
          assert(version && semver.validRange(range) && semver.satisfies(version, range),
            manifest.name + ' has an invalid release range for ' + name);
        }
      }
    }
    const integrity = 'sha512-' + createHash('sha512').update(readFileSync(tarball)).digest('base64');
    return { ...pkg, integrity };
  });
}

function smoke(archives) {
  const consumer = mkdtempSync(join(tmpdir(), 'mwa-consumer-'));
  try {
    const dependencies = Object.fromEntries(archives.map(({ manifest, tarball }) => [manifest.name, 'file:' + tarball.replaceAll('\\', '/')]));
    Object.assign(dependencies, {
      react: packages.find(pkg => pkg.manifest.name === scope + 'sdk-react').manifest.devDependencies.react,
      vue: packages.find(pkg => pkg.manifest.name === scope + 'sdk-vue').manifest.devDependencies.vue,
      svelte: packages.find(pkg => pkg.manifest.name === scope + 'sdk-svelte').manifest.devDependencies.svelte,
      'solid-js': packages.find(pkg => pkg.manifest.name === scope + 'sdk-solid').manifest.devDependencies['solid-js'],
    });
    writeFileSync(join(consumer, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
    npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', '--registry', registry], consumer);

    const imports = archives.map(({ manifest, symbol }) => [manifest.name, symbol]);
    writeFileSync(join(consumer, 'smoke.mjs'), [
      "import assert from 'node:assert/strict';",
      "import { createRequire } from 'node:module';",
      'const require = createRequire(import.meta.url);',
      'for (const [name, symbol] of ' + JSON.stringify(imports) + ') {',
      "  assert.equal(typeof (await import(name))[symbol], 'function', name + ' ESM');",
      "  assert.equal(typeof require(name)[symbol], 'function', name + ' CommonJS');",
      '}',
    ].join('\n'));
    run(process.execPath, ['smoke.mjs'], { cwd: consumer });
    console.log('All seven archives install and import through ESM and CommonJS.');
  } finally {
    rmSync(consumer, { recursive: true, force: true });
  }
}

async function publishedIntegrity({ name, version }) {
  const response = await fetch(registry + encodeURIComponent(name) + '/' + encodeURIComponent(version), {
    signal: AbortSignal.timeout(30_000),
    headers: { 'cache-control': 'no-cache' },
  });
  if (response.status === 404) return;
  assert(response.ok, 'Registry lookup failed for ' + name + ': ' + response.status);
  const published = await response.json();
  assert.equal(published.name, name);
  assert.equal(published.version, version);
  assert.equal(typeof published.dist?.integrity, 'string', 'Registry did not return package integrity for ' + name);
  return published.dist.integrity;
}

async function publish(tag, archives) {
  const pending = [];
  // Check every archive before uploading any of them.
  for (const archive of archives) {
    const { manifest, integrity } = archive;
    const existing = await publishedIntegrity(manifest);
    if (existing === undefined) pending.push(archive);
    else {
      assert.equal(existing, integrity, manifest.name + '@' + manifest.version + ' already exists with different contents');
      console.log('Already published: ' + manifest.name + '@' + manifest.version);
    }
  }
  for (const { tarball } of pending) npm(['publish', tarball, '--ignore-scripts', '--access', 'public', '--tag', tag, '--registry', registry]);
}

switch (process.argv[2]) {
  case 'verify-tag': {
    console.log('Release ' + releaseVersion + ' targets ' + verifyTag());
    break;
  }
  case 'bootstrap': {
    bootstrap();
    break;
  }
  case 'pack': {
    pack();
    inspectArchives();
    break;
  }
  case 'smoke': {
    smoke(inspectArchives());
    break;
  }
  case 'publish': {
    await publish(verifyTag(), inspectArchives());
    break;
  }
  default:
    throw new Error('Expected verify-tag, bootstrap, pack, smoke, or publish');
}
