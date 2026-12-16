import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const destination = new URL('../dist/', import.meta.url);
const source = new URL('../', import.meta.url);
const configured = process.env.VITE_CONVEX_URL;
const endpoint = configured ? new URL(configured) : null;
if (endpoint && (endpoint.href !== endpoint.origin + '/' ||
    (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(endpoint.hostname))))) {
  throw new Error('VITE_CONVEX_URL must be a Convex deployment origin.');
}
for (const [src, dest] of [
  ['design-system/crew-entry.js', 'design-system/crew-entry.js'],
  ['design-system/hospital-routes.js', 'design-system/hospital-routes.js'],
  ['design-system/index.html', 'design-system/index.html'],
  ['design-system/light-components.css', 'design-system/light-components.css'],
  ['design-system/tokens.css', 'design-system/tokens.css'],
  ['field/entry.mjs', 'field/entry.mjs'],
  ['node_modules/convex/dist/browser.bundle.js', 'design-system/convex-browser.bundle.js'],
]) {
  const target = new URL(dest, destination);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(src, source), target);
}
const html = (await readFile(new URL('design-system/field-home.html', source), 'utf8'))
  .replace('../node_modules/convex/dist/browser.bundle.js', 'convex-browser.bundle.js');
await writeFile(new URL('design-system/field-home.html', destination), html.replace('<title>', 
  '<meta name="caregrid-convex-url" content="' + (endpoint?.origin ?? '') + '">\n<title>'));
const hasWebApp = await access(new URL('index.html', destination)).then(() => true, () => false);
if (hasWebApp) {
  await mkdir(new URL('assets/', destination), { recursive: true });
  await copyFile(
    new URL('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs', source),
    new URL('assets/maplibre-gl-worker.mjs', destination),
  );
  // Write dedicated static HTML files for /run, /receive, and /status so Cloudflare Pages
  // serves 200 directly without triggering Pretty-URLs 308 -> / redirects.
  for (const routeHtml of ['run.html', 'receive.html', 'status.html']) {
    await copyFile(new URL('index.html', destination), new URL(routeHtml, destination));
  }
}
const redirects = hasWebApp
  ? '/crew /design-system/field-home.html 302\n'
  : '/ /design-system/field-home.html 302\n';
await writeFile(new URL('_redirects', destination), redirects);
