import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, unlink, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import vm from 'node:vm';

const base=new URL('../dist/study/',import.meta.url);
const dest=new URL('search-data/',base);
await mkdir(dest,{recursive:true});
const {articles,books}=vm.runInNewContext(await readFile(new URL('catalog.js',base),'utf8')+';study');
const manifest={files:[],lectures:[]};
let batch=[];
async function flush(){
  if(!batch.length)return;
  const bytes=gzipSync(Buffer.from(JSON.stringify(batch)),{level:9});
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);
  const name='body-'+hash+'.gz';
  await writeFile(new URL(name,dest),bytes);
  manifest.files.push(name);
  batch=[];
}
for(const [id,a] of Object.entries(articles)){
  const textSource=await readFile(new URL('text/'+id+'.js',base),'utf8');
  const variants=JSON.parse(textSource.trim().replace(/^window\.studyText\s*=\s*/,'').replace(/;$/,''));
  const refs=a.refs.map(r=>[r[4],books[r[0]].title,r[3]]);
  manifest.lectures.push([id,a.group,a.title,refs,manifest.files.length]);
  batch.push([id,variants.map(pars=>pars.map(([,line])=>line))]);
  if(batch.length===48)await flush();
}
await flush();
await writeFile(new URL('manifest.json',dest),JSON.stringify(manifest));
for(const name of await readdir(dest)){
  if(/^body-[a-f0-9]+\.gz$/.test(name)&&!manifest.files.includes(name))await unlink(new URL(name,dest));
}
console.log('Indexed '+manifest.lectures.length+' lectures in '+manifest.files.length+' shards.');
