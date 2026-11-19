import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// NodeNext assigns each declaration the module kind of its extension.
const directory = 'dist';
for (const name of await readdir(directory)) {
  if (!name.endsWith('.d.ts')) continue;
  const declaration = await readFile(join(directory, name), 'utf8');
  await writeFile(join(directory, name.replace(/\.d\.ts$/, '.d.cts')), declaration.replace(/(['"]\.\/[^'"]+)\.js(['"])/g, '$1.cjs$2'));
}
