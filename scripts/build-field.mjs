import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const destination = new URL('../dist/', import.meta.url);
const source = new URL('../', import.meta.url);
const configured = process.env.VITE_CONVEX_URL;
const endpoint = configured ? new URL(configured) : null;
if (endpoint && (endpoint.href !== endpoint.origin + '/' ||
    (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(endpoint.hostname))))) {
  throw new Error('VITE_CONVEX_URL must be a Convex deployment origin.');
}
for (const file of [
  'design-system/crew-entry.js', 'design-system/hospital-routes.js',
  'design-system/light-components.css', 'design-system/tokens.css',
  'field/entry.mjs', 'node_modules/convex/dist/browser.bundle.js'
]) {
  const target = new URL(file, destination);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(file, source), target);
}
const html = await readFile(new URL('design-system/field-home.html', source), 'utf8');
await writeFile(new URL('design-system/field-home.html', destination), html.replace('<title>', 
  '<meta name="caregrid-convex-url" content="' + (endpoint?.origin ?? '') + '">\n<title>'));
await writeFile(new URL('_redirects', destination), '/ /design-system/field-home.html 302\n');
