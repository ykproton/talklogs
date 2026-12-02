import fs from 'node:fs';
import vm from 'node:vm';
const dir=new URL('../dist/study/',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,dir),'utf8');
const {articles}=vm.runInNewContext(read('catalog.js')+';study');
const sets={};
for(const [id,article] of Object.entries(articles)){
  const match=article.title.trim().match(/^(.{3,}?)(?:[（(]\s*([0-9]+|[一二三四五六七八九十]+)\s*[）)]|之([一二三四五六七八九十]+)|([0-9]+))\s*(?:[：:\s].*)?$/u);
  if(!match)continue;
  const raw=match[2]||match[3]||match[4];
  const number=/^\d+$/.test(raw)?Number(raw):raw.includes('十')?('一二三四五六七八九'.indexOf(raw.split('十')[0])+1||1)*10+(raw.endsWith('十')?0:'一二三四五六七八九'.indexOf(raw.at(-1))+1):'一二三四五六七八九'.indexOf(raw)+1;
  const name=match[1].trim().replace(/[：:]$/,'').trim();
  (sets[name]??=[]).push({id,number});
}
const series=[];
for(const [name,items] of Object.entries(sets)){
  if(items.length<2||!items.some(x=>x.number===1)||new Set(items.map(x=>x.number)).size!==items.length)continue;
  items.sort((a,b)=>a.number-b.number);
  for(const item of items){
    const source=read('text/'+item.id+'.js').replace(/^window\.studyText=/,'').replace(/;\s*$/,'');
    const blocks=JSON.parse(source)[articles[item.id].refs[0][3]];
    item.preview=blocks.filter(([bold,t])=>bold&&t.length<=55).slice(0,2).map(([,t])=>t).join(' · ');
  }
  series.push({name,items});
}
fs.writeFileSync(new URL('series.js',dir),'const studySeries='+JSON.stringify(series)+';\n');
console.log('Indexed',series.length,'numbered series');
