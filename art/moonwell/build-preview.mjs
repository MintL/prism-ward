import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

// Library mode embeds the GLB and both layouts in one browser script.
const directory = new URL('./', import.meta.url);
const result = await build({
  configFile: false,
  root: fileURLToPath(directory),
  build: {
    lib: { entry: 'preview.js', name: 'Moonwell', formats: ['iife'] },
    write: false,
    minify: true,
  },
});
const [{ output: [script] }] = result;
const template = await readFile(new URL('preview.html', directory), 'utf8');
const license = await readFile(new URL('../../node_modules/three/LICENSE', directory), 'utf8');
const entry = '<script type="module" src="./preview.js"></script>';
if (!template.includes(entry)) throw new Error('Missing preview script in preview.html');
const html = template.replace(entry, () =>
  '<!--\n' + license + '\n-->\n<script>\n' + script.code.replace(/<\/script/gi, '<\\/script') + '\n</script>');
await writeFile(new URL('Moonwell.html', directory), html);
