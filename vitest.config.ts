import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const packages = ['bridge', 'init-data', 'sdk', 'sdk-react', 'sdk-vue', 'sdk-svelte', 'sdk-solid'];
const requireSolid = createRequire(new URL('./packages/sdk-solid/package.json', import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      ...packages.map(name => ({
        find: '@mwa.js/' + name,
        replacement: fileURLToPath(new URL('./packages/' + name + '/src/index.ts', import.meta.url)),
      })),
      { find: /^solid-js$/, replacement: requireSolid.resolve('solid-js/dist/solid.js') },
    ],
  },
  test: { restoreMocks: true, unstubGlobals: true },
});
