import { spawnSync } from 'node:child_process';

const entries = {
  bridge: 'isMMA',
  'init-data': 'validate',
  sdk: 'isMMA',
  'sdk-react': 'useComputed',
  'sdk-vue': 'useComputed',
  'sdk-svelte': 'useComputed',
  'sdk-solid': 'useComputed',
};

for (const [name, symbol] of Object.entries(entries)) {
  const check = `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    const require = createRequire(import.meta.url);
    const [pkg, symbol] = process.argv.slice(1);
    assert.equal(typeof (await import(pkg))[symbol], 'function', pkg + ' ESM ' + symbol);
    assert.equal(typeof require(pkg)[symbol], 'function', pkg + ' CJS ' + symbol);
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', check, '@mwa.js/' + name, symbol], {
    cwd: new URL('../packages/' + name + '/', import.meta.url),
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('ESM and CommonJS import checks passed for all seven packages.');
