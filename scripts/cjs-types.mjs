import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// NodeNext assigns each declaration the module kind of its extension.
const directory = 'dist';
for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.d.ts')) continue;
  const declaration = await readFile(join(entry.parentPath, entry.name), 'utf8');
  const commonJS = declaration.replace(/(['"]\.{1,2}\/[^'"]+)\.js(['"])/g, '$1.cjs$2');
  await writeFile(join(entry.parentPath, entry.name.replace(/\.d\.ts$/, '.d.cts')), commonJS);
}
