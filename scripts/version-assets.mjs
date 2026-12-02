import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const versions = {};
async function scan(folder = '') {
  for (const entry of (await readdir(join(root, folder), { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name, 'en'))) {
    const path = folder ? folder + '/' + entry.name : entry.name;
    if (entry.isDirectory()) await scan(path);
    else if (path !== 'index.html') {
      versions[path] = createHash('sha256').update(await readFile(join(root, path))).digest('hex').slice(0, 16);
    }
  }
}
await scan();
const pages = await Promise.all(['index.html', 'study/index.html'].map(path => readFile(join(root,path),'utf8')));
const normalized = pages.map(html => html.replace(/<span data-release>.*?<\/span>/g,'').replace(/\?v=[a-f0-9]+/g,'').replace(/(<script type="application\/json" id="asset-versions">).*?(<\/script>)/s,'$1$2'));
const entries = Object.entries(versions).filter(([p])=>!p.endsWith('index.html'));
const build = createHash('sha256').update(JSON.stringify([entries,normalized])).digest('hex').slice(0,7);
const previous = pages[0].match(/<span data-release>([^<]+)<\/span>/)?.[1];
const release = previous?.endsWith(build) ? previous : new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())+' · '+build;
const stamp = html => html.replace(/<span data-release>.*?<\/span>/g,'<span data-release>'+release+'</span>');
const studyIndex = join(root, 'study/index.html');
const studyHtml = stamp(pages[1]).replace(/(src|href)="([^"?#]+)(?:\?v=[a-f0-9]+)?"/g, (all, attr, path) => {
  const hash = versions[posix.normalize(posix.join('study', path))];
  return hash ? attr + '="' + path + '?v=' + hash + '"' : all;
});
await writeFile(studyIndex, studyHtml);
versions['study/index.html'] = createHash('sha256').update(studyHtml).digest('hex').slice(0, 16);
const index = join(root, 'index.html');
let html = stamp(pages[0]);
html = html.replace(/(src|href)="([^"?]+)(?:\?v=[a-f0-9]+)?"/g, (all, attr, path) =>
  versions[path] ? attr + '="' + path + '?v=' + versions[path] + '"' : all);
const data = Object.fromEntries(Object.entries(versions).filter(([path]) => path.includes('/') && !path.startsWith('study/text/') && !path.startsWith('study/search-data/')));
html = html.replace(/(<script type="application\/json" id="asset-versions">)[\s\S]*?(<\/script>)/, (_, start, end) => start + JSON.stringify(data) + end);
await writeFile(index, html);
