import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const environment = { isMWA: 'function' };
const entries = {
  bridge: { ...environment, postEvent: 'function', request: 'function', onEvent: 'function' },
  'init-data': { validate: 'function', safeValidate: 'function' },
  sdk: {
    init: 'function',
    ...environment,
    initData: 'object',
    backButton: 'object',
    closingBehavior: 'object',
    viewport: 'object',
    qrScanner: 'object',
  },
  'sdk-react': { ...environment, useComputed: 'function' },
  'sdk-vue': { ...environment, useComputed: 'function' },
  'sdk-svelte': { ...environment, useComputed: 'function' },
  'sdk-solid': { ...environment, useComputed: 'function' },
};

for (const [name, symbols] of Object.entries(entries)) {
  const check = `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    const require = createRequire(import.meta.url);
    const [pkg, exports] = process.argv.slice(1);
    const esm = await import(pkg);
    const cjs = require(pkg);
    const symbols = JSON.parse(exports);
    for (const [symbol, type] of Object.entries(symbols)) {
      assert.equal(typeof esm[symbol], type, pkg + ' ESM ' + symbol);
      assert.equal(typeof cjs[symbol], type, pkg + ' CJS ' + symbol);
    }
    if ('isMWA' in symbols) {
      assert(!('isMMA' in esm) && !('isMMA' in cjs), pkg + ' exports a removed alias');
    }
    if (pkg === '@mwa.js/sdk' || pkg.startsWith('@mwa.js/sdk-')) {
      for (const [producer, consumer] of [[esm, cjs], [cjs, esm]]) {
        const cleanup = producer.init({ webApp: { initData: 'fixture' } });
        assert.equal(consumer.isInitialized(), true, pkg + ' mixed imports');
        consumer.initData.restore();
        assert.equal(producer.initData.raw(), 'fixture');
        cleanup();
        assert.equal(consumer.isInitialized(), false);
      }
    }
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', check, '@mwa.js/' + name, JSON.stringify(symbols)], {
    cwd: new URL('../packages/' + name + '/', import.meta.url),
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('ESM and CommonJS import checks passed for all seven packages.');

// Use both export conditions to catch missing or incorrect nested declaration paths.
const fixtures = new Map([
  ['.mts', "import * as sdk from '@mwa.js/sdk';"],
  ['.cts', "import sdk = require('@mwa.js/sdk');"],
].map(([extension, declaration]) => [
  fileURLToPath(new URL('../packages/sdk/smoke' + extension, import.meta.url)).replaceAll('\\', '/'),
  declaration + `
    const mounted: boolean = sdk.backButton.isMounted();
    const width: string | undefined = sdk.viewport.width();
    const user: string | undefined = sdk.initData.unsafe()?.user?.id;
    const chat: string | undefined = sdk.initData.unsafe()?.chat?.id;
    // @ts-expect-error The native callback is private to the WebView transport.
    window.WebApp;
    // @ts-expect-error Deprecated environment alias was removed in v2.
    sdk.isMMA();
  `,
]));
const compilerOptions = {
  module: ts.ModuleKind.NodeNext,
  target: ts.ScriptTarget.ES2022,
  types: [],
  strict: true,
  noEmit: true,
};
const host = ts.createCompilerHost(compilerOptions);
const readSource = host.getSourceFile;
host.getSourceFile = (name, options, ...args) => {
  const source = fixtures.get(name.replaceAll('\\', '/'));
  return source === undefined ? readSource(name, options, ...args) : ts.createSourceFile(name, source, options);
};
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([...fixtures.keys()], compilerOptions, host));
if (diagnostics.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, host));
  process.exitCode = 1;
} else {
  console.log('SDK declaration checks passed for ESM and CommonJS.');
}
