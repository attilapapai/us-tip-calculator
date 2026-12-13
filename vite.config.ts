import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  appType: 'mpa',
  plugins: [{
    name: 'precache',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) return;

      const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
        .filter(entry => entry.isFile())
        .map(entry => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
        .filter(file => file !== 'sw.js')
        .sort();
      const worker = await readFile(new URL('./src/service-worker.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const file of files) hash.update(file).update(await readFile(join(dir, file)));

      await writeFile(join(dir, 'sw.js'), worker
        .replace('__VERSION__', hash.digest('hex').slice(0, 16))
        .replace('__ASSETS__', JSON.stringify(files)));
    },
  }],
});
