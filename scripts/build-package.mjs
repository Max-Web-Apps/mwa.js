import { createRequire, builtinModules } from 'node:module';
import { resolve } from 'node:path';
import { build } from 'vite';

const require = createRequire(resolve('package.json'));
const { dependencies = {}, peerDependencies = {} } = require('./package.json');
const external = new Set([...Object.keys(dependencies), ...Object.keys(peerDependencies), ...builtinModules]);

await build({
  configFile: false,
  build: {
    sourcemap: true,
    target: 'es2022',
    lib: {
      entry: 'src/index.ts',
      formats: ['es', 'cjs'],
      fileName: format => format === 'es' ? 'index.js' : 'index.cjs',
    },
    rollupOptions: {
      external: id => id.startsWith('node:') || external.has(id) || external.has(id.split('/').slice(0, id.startsWith('@') ? 2 : 1).join('/')),
    },
  },
});
