import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = new URL('../dist/study/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const { books, articles, groups } = vm.runInNewContext(read('catalog.js') + '; study');
const ids = Object.keys(articles);
const textFiles = readdirSync(new URL('text/', root)).sort();
assert.deepEqual(textFiles, ids.map(id => id + '.js').sort(), 'catalog and available reader files differ');

// Read the downloadable books independently, including their actual text, so a
// missing lecture cannot pass by disappearing from the catalog and map together.
const extract = `
import json, sys, zipfile
from xml.etree import ElementTree
w = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
with zipfile.ZipFile(sys.argv[1]) as doc:
    tree = ElementTree.fromstring(doc.read('word/document.xml'))
text = [''.join(t.text or '' for t in p.iter(w+'t')).strip() for p in tree.iter(w+'p')]
print(json.dumps([p for p in text if p], ensure_ascii=False))
`;
const headings = /^第\s*(\d+)\s*讲.*youtube\.com\/watch\?v=([\w-]{11})\s*$/u;
const transcript = new Map();
const referenced = new Map();
let occurrences = 0;

for (const [bookIndex, book] of books.entries()) {
  const path = fileURLToPath(new URL('originals/' + bookIndex + '.docx', root));
  const paragraphs = JSON.parse(execFileSync('python3', ['-c', extract, path], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
  }));
  const source = [];
  paragraphs.forEach((text, index) => {
    const match = text.match(headings);
    if (match) source.push({ id: match[2], num: Number(match[1]), index });
  });
  const entries = book.chapters.flatMap((chapter, c) => chapter.ids.map(id => ({ id, c })));
  assert.equal(entries.length, source.length, book.title + ' lecture count');
  entries.forEach(({ id, c }, i) => {
    const { index, num } = source[i];
    const where = book.title + ' · 第 ' + num + ' 讲 · ' + id;
    assert.equal(id, source[i].id, where + ' order');
    const refs = articles[id].refs.filter(ref => ref[0] === bookIndex && ref[1] === c && ref[2] === num);
    assert.equal(refs.length, 1, where + ' original reference');
    const ref = refs[0];
    assert.equal(ref[4], paragraphs[index - 1], where + ' original title');
    assert(paragraphs[index].includes(ref[5]), where + ' duration and date');
    if (!transcript.has(id)) {
      const file = read('text/' + id + '.js');
      const data = JSON.parse(file.replace(/^window\.studyText\s*=\s*/, '').replace(/;\s*$/, ''));
      transcript.set(id, data);
      referenced.set(id, new Set());
    }
    const variant = transcript.get(id)[ref[3]];
    assert(variant?.length, where + ' missing text version');
    referenced.get(id).add(ref[3]);
    const start = index + 1;
    let end = i + 1 < source.length ? source[i + 1].index - 1 : paragraphs.length;
    if (i + 1 < entries.length && entries[i+1].c !== c) {
      assert.equal(paragraphs[--end], book.chapters[entries[i+1].c].title, where + ' chapter transition');
    }
    assert.equal(variant.length, end - start, where + ' paragraph count');
    variant.forEach(([heading, text], p) => {
      assert.equal(typeof heading, 'boolean', where + ' heading type');
      assert.equal(text, paragraphs[start + p], where + ' paragraph ' + (p + 1));
    });
  });
  occurrences += source.length;
}
assert.equal(occurrences, Object.values(articles).reduce((n, a) => n + a.refs.length, 0), 'extra original references');
for (const [id, variants] of transcript) assert.equal(referenced.get(id).size, variants.length, id + ' orphan version');

const assigned = new Set();
for (const [key, group] of Object.entries(groups)) {
  assert(Number.isInteger(group.d) && group.d >= 0 && group.d < 7, key + ' domain');
  for (const id of group.ids) {
    assert(!assigned.has(id), id + ' appears twice in the full map');
    assert.equal(articles[id]?.group, key, id + ' wrong map backlink');
    assigned.add(id);
  }
}
assert.equal(assigned.size, ids.length, 'full map coverage');
const variants = [...transcript.values()].filter(versions => versions.length > 1).length;
console.log('Verified ' + books.length + ' original books, ' + occurrences + ' source entries, ' + ids.length +
  ' unique lectures, ' + variants + ' lectures with text variants and ' + Object.keys(groups).length + ' complete map groups.');

// Exercise the actual path resolver and generated links against the original
// entries. A small document stub suffices for these pure, pre-interaction views.
const mount = { querySelector: () => null, querySelectorAll: () => [] };
const browser = vm.createContext({
  window: { addEventListener() {}, scrollTo() {} },
  document: {
    querySelector: selector => selector === '#app' ? mount : null,
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener() {}
  },
  location: { hash: '#map' },
  history: { state: null },
  localStorage: { getItem: () => null },
  clearTimeout, setTimeout, requestAnimationFrame: () => {}
});
for (const file of ['catalog.js', 'series.js', 'reader.js']) {
  vm.runInContext(read(file), browser, { filename: file });
}
const run = expression => vm.runInContext(expression, browser);
for (const [book, volume] of books.entries()) {
  for (const [chapter, section] of volume.chapters.entries()) {
    assert.deepEqual(Array.from(run('route("b' + book + '-' + chapter + '")')), Array.from(section.ids));
  }
}
for (const [key, group] of Object.entries(groups)) {
  assert.deepEqual(Array.from(run('route(' + JSON.stringify('g' + key) + ')')), Array.from(group.ids));
}
const guideData = run('({ guideSpecs, guides, names, questions, stages, guideNotes })');
const domains = guideData.stages.flatMap(stage => stage[2]);
assert.equal(guideData.stages.length, 4, 'overview stage count');
assert.deepEqual(Array.from(domains).sort(), [0, 1, 2, 3, 4, 5, 6]);
for (const d of domains) {
  const route = Array.from(run('route("c' + d + '")'));
  assert.equal(route.length, guideData.guideSpecs[d].length, 'missing guide selection in ' + guideData.names[d]);
  assert.equal(new Set(route).size, route.length, 'duplicate guide entry');
  assert(guideData.guideNotes[d].trim() && guideData.questions[d].trim(), 'missing guide question or introduction');
  for (const [index, [prefix, purpose]] of guideData.guideSpecs[d].entries()) {
    assert(articles[route[index]].title.includes(prefix) && purpose.trim(), 'lost guide reading intent: ' + prefix);
  }
}
const series = run('studySeries');
for (const { key, items } of series) {
  const numbers = Array.from(items, item => item.number);
  assert(numbers.every((n, i) => Number.isInteger(n) && n > (numbers[i - 1] || 0)), key + ' series order');
  assert.deepEqual(Array.from(run('route(' + JSON.stringify(key) + ')')), Array.from(items, item => item.id));
}
for (const [name, missing] of [['交易：财富的密码', 8], ['漫谈资本市场', 3]]) {
  const set = series.find(s => s.name === name);
  assert(set && !set.items.some(item => item.number === missing), name + ' source gap changed; review its notice');
  const html = run('listing(' + JSON.stringify(set.key) + ')');
  assert(html.includes('第 ' + missing + ' 讲') && html.includes('class="missing"'), name + ' gap not visible');
}
console.log('Verified all original, map, guide and series routes, contextual reading intents and documented series gaps.');

// Readers can already have records from the single-position format. Preserve
// their known position in its original version and test the return journey.
const multi = [...transcript].find(([, versions]) => versions.length > 1);
if (multi) {
  const [id] = multi;
  const ref = articles[id].refs.find(item => item[3] !== 0);
  const original = 'b' + ref[0] + '-' + ref[1];
  const legacy = { done: {}, pos: { [id]: 3 }, recent: [{ ref: original, id }], routes: { [original]: id } };
  const restored = run('normalize(' + JSON.stringify(legacy) + ')');
  assert.equal(restored.positions[id + ':' + ref[3]], 3, 'legacy position should map to original variant');
  const modern = { ...legacy, positions: { [id + ':0']: 8, [id + ':' + ref[3]]: 4 } };
  const current = run('normalize(' + JSON.stringify(modern) + ')');
  assert.equal(current.positions[id + ':0'], 8);
  assert.equal(current.positions[id + ':' + ref[3]], 4);
}
const firstGuide = Array.from(run('route("c0")'));
const last = { ref: 'c0', id: firstGuide[0] };
run('state = normalize(' + JSON.stringify({ done: {}, recent: [last], pos: {} }) + ')');
assert.equal(run('resume().id'), firstGuide[0], 'return to unfinished lecture');
run('state.done[' + JSON.stringify(firstGuide[0]) + '] = true');
assert.equal(run('resume().id'), firstGuide[1], 'continue after completed lecture');
run('state = empty()');
console.log('Verified migration of saved reading positions, separate text versions and continuation after completion.');

const visit=(r,id,chosen)=>run('recordVisit('+JSON.stringify(r)+','+JSON.stringify(id)+','+chosen+')');
const lookupRoute='g'+articles[firstGuide[1]].group;
visit('c0',firstGuide[0],true);
visit(lookupRoute,firstGuide[1],false);
assert.equal(run('resume().id'),firstGuide[0]);
assert.equal(run('state.recent[0].id'),firstGuide[1]);
assert.equal(run('normalize(JSON.parse(JSON.stringify(state))).primary.id'),firstGuide[0]);
for(const id of firstGuide)run('state.done['+JSON.stringify(id)+']=true');
assert.equal(run('resume().id'),undefined);
assert(run('resume().text').includes('返回本组目录'));
visit(lookupRoute,firstGuide[1],true);
assert.equal(run('state.primary.ref'),lookupRoute);
console.log('Verified independent study path, lookup history, completed-group return and deliberate path changes.');
