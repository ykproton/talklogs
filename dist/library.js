const assetVersions = JSON.parse(document.getElementById('asset-versions')?.textContent || '{}');
function assetUrl(path) {
 return assetVersions[path] ? path + '?v=' + assetVersions[path] : path;
}
const docNames=['直播对话稿','交流内容分析','本场投资分析'];
const docLabel=(s,d)=>s?.docLabels?.[d]||docNames[d];
const fileKeys=['dialogue','analysis','investment'];
const availableDocs=s=>s.documents||fileKeys;
const docIndices=s=>availableDocs(s).map(key=>fileKeys.indexOf(key));
const analysisIndices=s=>docIndices(s).filter(d=>d>0);
const isAppendix = topic => topic.appendix === true || topic.key === 'show-notes';
function topicCount(s) {
 const supplements = s.topics.filter(isAppendix).length;
 return (s.topics.length-supplements)+' 个主题'+(supplements?' · '+supplements+' 份附录':'');
}
function readerMenu(items, s, current, appendix=false){
 return items.map((topic,i)=>'<option value="'+home(s)+'/topic/'+topic.key+'" '+(topic===current?'selected':'')+'>'+ (appendix?'附录':(i+1)+' / '+items.length)+'　'+esc(topic.title)+'</option>').join('');
}
function readingTools(links){
 return '<details class="readTools"><summary>更多</summary><div><button class="textAction" data-share>复制段落链接</button><button class="textAction" data-share="quote">复制选段和链接</button>'+links+'</div></details>';
}
const slug=(s,n)=>s.topics[n].key;
const study=(s,d)=>home(s)+'/study/'+fileKeys[d];
function original(s,d) {
 const label=d===0&&availableDocs(s).length===1?'直播实录':docLabel(s,d);
 const format=s.originalFormat||'docx';
 const name=(s.series?seriesLabel(s)+'第'+issueNumber(s)+'期_'+s.title:s.id)+'_'+label+'.'+format;
 return '<a download="'+esc(name)+'" href="'+assetUrl('originals/'+s.id+'/'+fileKeys[d]+'.'+format)+'">'+label+' <small>'+(d?'AI 生成 · ':'直播整理 · ')+(format==='md'?'Markdown':'Word')+' ↓</small></a>';
}
function resources(s){
 if(s.docLabels)return '<section class="resources"><h2>本期文稿下载</h2><div class="downloads">'+docIndices(s).map(d=>original(s,d)).join('')+'</div></section>';
 if(!analysisIndices(s).length)return '<section class="resources"><h2>直播实录下载</h2><div class="downloads">'+original(s,0)+'</div></section>';
 return '<section class="resources"><h2>延伸阅读</h2><div class="studies">'+analysisIndices(s).map(d=>'<a href="'+study(s,d)+'">'+docLabel(s,d)+' <span>阅读全文 →</span></a>').join('')+'</div><details><summary>原始文档下载 · '+availableDocs(s).length+' 份</summary><div class="downloads">'+docIndices(s).map(d=>original(s,d)).join('')+'</div></details></section>'}
function inlineStudyText(text) {
 return esc(text).replace(/\\\(([A-Za-z])\\\)/g,'<var>$1</var>');
}
function studyBlocks(section,j) {
 const html=[];
 const blocks=section.blocks;
 for(let i=0;i<blocks.length;i++){
  const first=i;
  let expr, end=i;
  if(typeof blocks[i]==='string'){
   if(blocks[i].trim()==='\\['){
    for(let k=i+1;k<blocks.length && typeof blocks[k]==='string';k++){
     if(blocks[k].trim()==='\\]'){end=k;expr=blocks.slice(i+1,k).join('\n').trim();break}
    }
   }else expr=blocks[i].trim().match(/^\\\[([\s\S]+?)\\\]$/)?.[1].trim();
  }
  if(expr && Object.hasOwn(displayMath,expr)){
   const ids=blocks.slice(first,end+1).map((_,k)=>'d'+j+'-'+(first+k));
   const aliases=ids.slice(1).map(id=>'<span class="formulaAnchor" data-position id="'+id+'"></span>').join('');
   html.push('<div class="equation" data-position id="'+ids[0]+'">'+aliases+displayMath[expr]+'</div>');
   i=end;
  }else html.push(docBlock(blocks[i],'d'+j+'-'+i,section.quotes?.includes(i)));
 }
 return html.join('');
}
function docBlock(block,id,isQuote=false){if(isQuote && typeof block==='string')return '<blockquote id="'+id+'" data-position>'+esc(block)+'</blockquote>';if(typeof block==='string')return '<p id="'+id+'" data-position>'+inlineStudyText(block)+'</p>';return '<div class="tableWrap" id="'+id+'" data-position><table>'+block.map((row,i)=>'<tr>'+row.map(x=>i?'<td>'+esc(x)+'</td>':'<th scope="col">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</table></div>'}
const fileCache=new Map();
function content(s,key){
 const url=assetUrl('content/'+s.id+'/'+key+'.json');
 if(!fileCache.has(url))fileCache.set(url,fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(err=>{fileCache.delete(url);throw err}));
 return fileCache.get(url)
}
function consultParams(origin=returnTo){return origin?'?from='+encodeURIComponent(origin):''}
function subchapter(title){return /^\d+[.．、]\s*/.test(title)}
function chapterMenu(sections,route,tail){
 const groups=[];
 sections.forEach((section,index)=>{
  const link='<a href="'+route+'/h'+index+tail+'">'+esc(section.title)+'</a>';
  if(subchapter(section.title) && groups.length)groups.at(-1).children.push(link);
  else groups.push({link,children:[]});
 });
 return groups.map(group=>group.link+(group.children.length?'<details class="subchapters"><summary>本章小节 · '+group.children.length+'</summary>'+group.children.join('')+'</details>':'')).join('');
}
function studyPage(s,d,sections){
 const route=study(s,d),tail=consultParams();
 return '<article class="read"><div class="readbar"><a href="'+home(s)+'">‹ 本场目录</a>'+readingTools(replay(s)+original(s,d))+'</div><small>直播听记 / '+issueContext(s)+' / AI 生成</small><h1>'+docLabel(s,d)+'</h1><p class="credit">AI 根据 '+date(s)+' 直播对话整理生成，未经人工审核。</p><details class="chapterList"><summary>文内目录</summary>'+chapterMenu(sections,route,tail)+'</details>'+sections.map((sec,j)=>{
 let ref='';if(sec.source){const {key,anchor,title}=sec.source;ref='<a class="sourceQuote" href="'+home(s)+'/topic/'+key+'/'+anchor+tail+'">对照直播原话 · '+esc(title)+' →</a>'}
 return '<section class="studySection"><'+(subchapter(sec.title)?'h3':'h2')+' data-position id="h'+j+'">'+esc(sec.title)+'</'+(subchapter(sec.title)?'h3':'h2')+'>'+ref+studyBlocks(sec,j)+'</section>'
 }).join('')+'<a class="quiet" href="'+esc(returnTo||home(s))+'">← '+(returnTo?'返回刚才的对话':'本场目录')+'</a></article>'
}
function paragraphs(s,n){const data=s.dialogue[s.topics[n].key];return data.pars.map(([id,text])=>{if(s.id==='wuliaoshi-005'&&data.sources?.[id]){const name=data.sources[id].speaker;return {id,name,body:text.startsWith(name+'：')?text.slice(name.length+1):text}}
 const pattern=s.id==='2026-11-21'?/^(吉米|金先生|金冰|主持人|听众)：([\s\S]*)$/:/^([^：]{1,14})：([\s\S]*)$/;const m=text.match(pattern);let name=m?.[1]||'';
 if(s.id==='2026-11-14'&&name==='金先生')name='金冰';if(s.id==='2026-11-07'&&name==='嘉宾')name='方言老师';
 return {id,name,body:m?m[2]:text}})}
const qualifications={'2026-11-14':{'p5-2':'收益率为讲者设定的演算情境，倍数来自口述，未经核算。','p9-8':'这里的百分比是讲者对人性影响的口述估计。','p13-6':'“50 万”是现场对听众借款金额的推测。'}};
function sectionReplay(s,n,id,label,ios){
 const stamp=s.topics[n].marks?.[id];
 if(stamp){
  const jump=topicReplay(s,{videoTime:[stamp]},ios);
  return jump?'<a class="minute" href="'+jump.href+'" '+(ios?'':'target="_blank" rel="noopener noreferrer"')+'>回看 · '+stamp+'</a>':'<span class="minute">'+stamp+'</span>';
 }
 if(!s.chapterAliases)return '';
 const segment=s.dialogue[s.topics[n].key].segments.find(part=>part.first===id);
 const link=segment&&topicReplay(s,{videoTime:[segment.start]},ios);
 if(!link)return '';
 const attrs=ios?'':' target="_blank" rel="noopener noreferrer"';
 return '<a class="sectionReplay" href="'+link.href+'"'+attrs+' title="从这里回看" aria-label="回看'+esc(label)+'">▶</a>';
}
function paragraphReplay(s,source,ios){
 if(!source?.start||!s.chapterAliases)return '';
 const link=topicReplay(s,{videoTime:[source.start]},ios);
 if(!link)return '';
 const attrs=ios?'':' target="_blank" rel="noopener noreferrer"';
 return '<a class="paragraphReplay" href="'+link.href+'"'+attrs+' aria-label="回看本段 '+link.label+'">▶ 回看本段</a>';
}
function dialogue(s,n,ios){
 let last='';
 const topic=s.topics[n],data=s.dialogue[topic.key];
 return paragraphs(s,n).map(p=>{
 const label=topic.subheads[p.id],part=topic.parts?.[p.id],source=data.sources?.[p.id];
 const tag=topic.parts&&part!==label?'h3':'h2';
 let header=part&&part!==label?'<h2 class="partTitle">'+esc(part)+'</h2>':'';
 if(label)header+='<'+tag+'>'+esc(label)+sectionReplay(s,n,p.id,label,ios)+'</'+tag+'>';
 if(label&&(s.chapterAliases||topic.marks))last='';
 const by=p.name!==last&&p.name?'<div class="speaker">'+esc(p.name)+'</div>':'';if(p.name)last=p.name;const note=qualifications[s.id]?.[p.id];
 const breaks=s.dialogue[s.topics[n].key].breaks?.[p.id]||[];
 const parts=[p.body];
 for(const marker of breaks){const tail=parts.pop(),at=tail.indexOf(marker);if(at>0)parts.push(tail.slice(0,at),tail.slice(at));else parts.push(tail)}
 let body=parts.map(part=>(s.id==='wuliaoshi-005'||topic.marks)?esc(part).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>'):esc(part)).join('<span class="speechBreak"></span>');
 const keyword=source?.keyword;
 if(keyword&&body.startsWith(esc(keyword)+'。'))body='<strong>'+esc(keyword)+'</strong>'+body.slice(esc(keyword).length);
 return header+by+'<p id="'+p.id+'" data-position>'+body+'</p>'+paragraphReplay(s,source,ios)+(note?'<details class="caveat"><summary>口述说明</summary>'+note+'</details>':'')}).join('')}
function cross(s,n){const item=s.topics[n].cross;if(!item)return '';const [id,key,reason]=item,other=sessions.find(e=>e.id===id),i=other.topics.findIndex(t=>t.key===key);return '<aside class="pair"><small>跨场对读 · '+issueContext(other)+'</small><p>'+reason+'</p><a href="'+page(other,i)+'">'+other.topics[i].title+' →</a></aside>'}
let activeReading=null,scrollFrame=0;
// Older links and saved positions refer to the topics before they were joined.
function chapterPosition(s, key, anchor) {
 if(s?.chapterAliases){
  const row=typeof key==='number'?s.chapterAliases[key]:s.chapterAliases.find(r=>r[0]===key);
  if(!row)return null;
  const [,n,first]=row;
  return {route:page(s,n),title:s.topics[n].title,anchor:anchor||first};
 }
 const rows=s?.legacyChapters;
 if(!rows)return null;
 const row=typeof key==='number'?rows[key]:rows.find(r=>r[0]===key);
 if(!row)return null;
 const [oldKey,n,offsets]=row, topic=s.topics[n];
 const match=/^p(\d+)-(\d+)$/.exec(anchor||'');
 const offset=match && rows[+match[1]]===row ? offsets[+match[2]] : undefined;
 const target=offset??(oldKey!==topic.key?offsets[0]:null);
 return {route:page(s,n),title:topic.title,anchor:target==null?anchor:'p'+(100+n)+'-'+target};
}
function chapterMemory(m,s) {
 if(!m||!(s?.legacyChapters||s?.chapterAliases)||m.id!==s.id)return m;
 const k=m.route?.split('/topic/')[1]??m.n;
 const pos=chapterPosition(s,k,m.anchor);
 return pos?{...m,...pos}:m;
}
function memory(){let m=get('jr-main',null)||get('jr-last',null);if(!m)return null;let s=sessions.find(s=>s.id===m.id);if(!s)return null;m=chapterMemory(m,s);if(!m.route&&s.topics.find(t=>t.legacy===m.n))return {id:s.id,route:home(s)+'/topic/'+s.topics.find(t=>t.legacy===m.n).key,title:s.topics.find(t=>t.legacy===m.n).title};return m.route?m:null}
function episodeMemory(s) {
 const last=chapterMemory(get('jr-episode:'+s.id,null)||memory(),s);
 return last?.id===s.id&&validOrigin(s,last.route)?last:null;
}
function resumeLink(){let m=memory();if(!m)return '';return '<a class="resumeCard" href="'+esc(m.route+(m.anchor?'/'+m.anchor:''))+'"><small>继续阅读　·　'+esc(issueContext(sessions.find(s=>s.id===m.id)))+'</small><strong>'+esc(m.title)+'　→</strong>'+(m.snippet?'<span>'+esc(m.snippet)+'…</span>':'')+'</a>'}
let sharedSelection = null;
document.addEventListener('selectionchange', () => {
 const selection = window.getSelection();
 if (!activeReading || !selection?.rangeCount || selection.isCollapsed) return;
 const range = selection.getRangeAt(0);
 const start = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
 const paragraph = start?.closest('[data-position]');
 if (paragraph && activeReading.nodes.includes(paragraph)) {
  sharedSelection = {route:activeReading.route, anchor:paragraph.id, text:selection.toString().trim()};
 }
});
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-share]');
 if(!button||!activeReading)return;
 const {nodes,route,title}=activeReading;
 const selection=sharedSelection?.route===route?sharedSelection:null;
 const target=nodes.find(node=>node.getBoundingClientRect().bottom>95)||nodes.at(-1);
 const anchor=selection?.anchor||target?.id;
 const url=new URL(location.href);url.searchParams.delete('v');url.hash=route+(anchor?'/'+anchor:'');
 const quote=button.dataset.share==='quote';
 const words=selection?.text||target?.textContent.trim()||'';
 const text=quote?'《'+title+'》｜悟道渡己\n'+words+'\n'+url.href:url.href;
 try{await navigator.clipboard.writeText(text);button.textContent=quote?'段落与链接已复制':'链接已复制'}
 catch{window.prompt('复制到剪贴板',text)}
});
function savePlace(){if(!activeReading)return;const {nodes,id,route,title}=activeReading;const target=nodes.find(p=>p.getBoundingClientRect().bottom>95)||nodes.at(-1);if(!target)return;const data={id,route,title,anchor:target.id,snippet:target.textContent.trim().slice(0,44)};try{if(returnTo&&route.includes('/topic/'))return;
 const value=JSON.stringify(data);if(localStorage.getItem('jr-pos:'+route)===value&&activeReading.recorded)return;
 const previous=memory();if(!get('jr-main',null)&&previous?.route.includes('/topic/'))localStorage.setItem('jr-main',JSON.stringify(previous));
 localStorage.setItem('jr-pos:'+route,value);localStorage.setItem('jr-last',value);
 if(route.includes('/topic/')){localStorage.setItem('jr-main',value);localStorage.setItem('jr-episode:'+id,value)}activeReading.recorded=true}catch{}}
function setReading(s,route,title,anchor){sharedSelection=null;const explicit=anchor;activeReading={id:s.id,route,title,nodes:[...main.querySelectorAll('[data-position]')]};anchor=anchor||get('jr-pos:'+route,null)?.anchor;if(anchor&&s.legacyChapters)anchor=chapterPosition(s,route.split('/topic/')[1],anchor)?.anchor||anchor;if(anchor){const p=document.getElementById(anchor);if(p?.hasAttribute('data-position')){let target=p;
 if(s.docLabels&&route.includes('/topic/')){
  if(p===activeReading.nodes[0])target=main.querySelector('h1');
  else{
   const by=p.previousElementSibling;
   if(by?.matches('.speaker'))target=by.previousElementSibling?.matches('h2')?by.previousElementSibling:by;
  }
 }
 target.scrollIntoView({block:'start'});if(explicit)p.classList.add('landed')}}savePlace()}
let oldScroll=0;
window.addEventListener('scroll',()=>{if(!activeReading||scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;const y=window.scrollY;if(activeReading){if(Math.abs(y-oldScroll)>4)main.querySelector('.readbar')?.classList.toggle('hideBar',y>oldScroll&&y>150);savePlace()}oldScroll=y})},{passive:true});
window.addEventListener('pagehide',savePlace);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePlace()});
document.addEventListener('click',event=>{
 const link=event.target.closest('a[data-consult]');if(!link||!activeReading)return;
 const anchor=activeReading.nodes.find(node=>node.getBoundingClientRect().bottom>95)?.id || activeReading.nodes.at(-1)?.id;
 const origin=activeReading.route+(anchor?'/'+anchor:'');
 link.hash=link.hash.split('?')[0]+consultParams(origin)
});
async function searchIndex(s,scope){
 const url=assetUrl('content/'+s.id+'/search-'+scope+'.gz');
 if(!fileCache.has(url))fileCache.set(url,(async()=>{
  if(typeof DecompressionStream==='function'){const response=await fetch(url);if(!response.ok)throw Error(response.status);
   const bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]!==31)return JSON.parse(new TextDecoder().decode(bytes));
   return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
  const data=await content(s,scope);
  if(scope==='dialogue')return s.topics.map(t=>[t.key,t.title,t.tag,data[t.key].pars.map(([id,text])=>[id,text.replace(/^[^：]{1,14}：/,'')])]);
  return data.map((v,j)=>['h'+j,v.title,'',v.blocks.map((b,k)=>['d'+j+'-'+k,typeof b==='string'?b:b.flat().join('　')])])
 })().catch(e=>{fileCache.delete(url);throw e}));
 return fileCache.get(url)
}
function excerpt(text,q){
 const at=text.toLocaleLowerCase().indexOf(q);
 if(at<0)return esc(text.slice(0,62));
 return (at>20?'…':'')+esc(text.slice(Math.max(0,at-20),at))+'<mark>'+esc(text.slice(at,at+q.length))+'</mark>'+esc(text.slice(at+q.length,at+q.length+48))
}
function searchGroup(s,scope,group,query,tag){
 const [key,title,cat,paragraphs]=group;
 if(scope==='dialogue'&&tag!=='全部'&&tag!==cat)return '';
 const matches=paragraphs.filter(([,text])=>text.toLocaleLowerCase().includes(query));
 const base=home(s)+(scope==='dialogue'?'/topic/'+key:'/study/'+scope);
 if(!matches.length&&!title.toLocaleLowerCase().includes(query))return '';
 const caption=issueContext(s)+' · '+(cat||docLabel(s,fileKeys.indexOf(scope)));
 if(!matches.length)return '<a class="hit" href="'+base+(cat?'':'/'+key)+'"><small>'+caption+'</small><strong>'+esc(title)+'</strong></a>';
 return '<details class="match"><summary><small>'+caption+'</small><strong>'+esc(title)+'</strong><span>'+matches.length+' 处</span></summary>'+matches.map(([anchor,text])=>'<a class="matchLine" href="'+base+'/'+anchor+'">'+excerpt(text,query)+'　›</a>').join('')+'</details>'
}
let nextFilterState=null;

function bindSearch(tag){
 const input=document.querySelector('#query'),hits=document.querySelector('#hits'),browse=document.querySelector('#browse');
 const scope=()=>document.querySelector('input[name=scope]:checked').value;
 let version=0,timer,restore=history.state?.search||nextFilterState;
 nextFilterState=null;
 if(!restore && new URLSearchParams(location.hash.split('?')[1]).get('scope')==='course')document.querySelector('input[name=scope][value=course]').checked=true;
 let courseLimit=restore?.courseLimit||24,full=restore?.full||false;
 if(restore){
  input.value=restore.q;
  const selected=[...document.querySelectorAll('input[name=scope]')].find(el=>el.value===restore.scope);
  if(selected)selected.checked=true;
 }
 const fillBrowse=()=>{
  const rows=browse.querySelector('#topicRows');
  if(browse.open && !rows.childElementCount)rows.innerHTML=browseTopics(tag);
 };
 browse.open=Boolean(restore?.browsing||tag!=='全部');
 browse.ontoggle=fillBrowse;fillBrowse();
 function remember(){
  const open=[...hits.querySelectorAll('.match[open]')].map(el=>el.querySelector('a')?.hash);
  history.replaceState({...history.state,search:{q:input.value,scope:scope(),browsing:browse.open,open,y:window.scrollY,courseLimit,full}},'');
 }
 function restoreResults(){
  if(!restore)return;
  for(const el of hits.querySelectorAll('.match'))el.open=restore.open?.includes(el.querySelector('a')?.hash)||false;
  window.scrollTo(0,restore.y||0);restore=null;
 }
 input.closest('.library').addEventListener('click',event=>{
  if(!event.target.closest('a'))return;
  remember();
  if(event.target.closest('#tagFilters a'))nextFilterState={...history.state.search,open:[],y:0};
 },true);
 function update(){
  clearTimeout(timer);
  const ticket=++version,query=input.value.trim().toLocaleLowerCase(),choice=scope(),all=choice==='all';
  const active=()=>ticket===version&&hits.isConnected;
  document.querySelector('#tagFilters').hidden=choice!=='dialogue'&&(!all||!!query);
  browse.hidden=!!query||(!all&&choice!=='dialogue');
  if(!query){
   hits.innerHTML=choice==='dialogue'?'':(all||choice==='course')?'<a class="row" href="study/index.html#map">浏览投资悟道学习地图</a>':sessions.filter(s=>availableDocs(s).includes(choice)).map(s=>'<a class="row" href="'+study(s,fileKeys.indexOf(choice))+'">'+issueContext(s)+'　'+s.title+'</a>').join('');
   restoreResults();return;
  }
  const includeLive=choice!=='course',includeCourse=all||choice==='course';
  hits.innerHTML=(includeLive?'<div data-live-results>正在查找直播资料…</div>':'')+(includeCourse?'<div data-study-results>正在查找投资悟道…</div>':'');
  const liveBox=hits.querySelector('[data-live-results]'),courseBox=hits.querySelector('[data-study-results]');
  const retry=html=>{
   hits.insertAdjacentHTML('beforeend','<p>'+html+' <button type="button" data-retry>重试</button></p>');
   [...hits.querySelectorAll('[data-retry]')].at(-1).onclick=update;
  };
  async function findLive(){
   const scopes=all?fileKeys:[choice],lookups=scopes.flatMap(kind=>sessions.filter(s=>availableDocs(s).includes(kind)).map(s=>({s,kind})));
   if(!full){
    liveBox.innerHTML=lookups.flatMap(({s,kind})=>{
     const d=fileKeys.indexOf(kind),entries=d===0?s.topics.map(t=>[t.title,home(s)+'/topic/'+t.key,t.tag]):(s.headings?.[d]||[]).map((title,i)=>[title,study(s,d)+'/h'+i]);
     entries.unshift([s.title+' · '+docLabel(s,d),d===0?home(s):study(s,d)]);
     return entries.filter(([title,,cat])=>String(title).toLocaleLowerCase().includes(query)&&(all||!cat||tag==='全部'||cat===tag)).map(([title,url])=>'<a class="hit" href="'+url+'"><small>'+issueContext(s)+' · '+docLabel(s,d)+(d?' · AI 生成':'')+'</small><strong>'+esc(title)+'</strong></a>');
    }).join('');return;
   }
   const lists=await Promise.allSettled(lookups.map(({s,kind})=>searchIndex(s,kind)));
   if(!active())return;
   const rendered=new Map();
   for(const [i,list] of lists.entries()){
    if(list.status==='rejected')continue;
    const {s,kind}=lookups[i],filter=all?'全部':tag;
    const matches=list.value.map(group=>searchGroup(s,kind,group,query,filter)).join('');
    const metadata=[s.title,issueLabel(s),s.hosts,date(s)].join(' ').replaceAll(' ','').toLocaleLowerCase();
    const match=metadata.includes(query.replaceAll(' ',''));
    const link=kind==='dialogue'?home(s):study(s,fileKeys.indexOf(kind));
    const episode=match&&(kind!=='dialogue'||filter==='全部')?'<a class="hit" href="'+link+'"><small>'+issueContext(s)+'</small><strong>'+esc(s.title)+(kind==='dialogue'?' · 本场目录':' · '+docLabel(s,fileKeys.indexOf(kind)))+'</strong></a>':'';
    if(matches||episode)rendered.set(kind,(rendered.get(kind)||'')+episode+matches);
   }
   liveBox.innerHTML=[...rendered].map(([kind,str])=>'<section><h2>'+esc(docNames[fileKeys.indexOf(kind)])+(kind==='dialogue'?'':' <small>AI 生成</small>')+'</h2>'+str+'</section>').join('');
   if(lists.some(list=>list.status==='rejected'))retry('部分直播资料未能加载。');
  }
  async function findCourse(){
   try{
    const show=results=>StudySearch.display(courseBox,results,query,courseLimit,n=>{courseLimit=n;remember()});
    const {results,failed}=await StudySearch.search(query,titles=>{if(active()&&titles.length){show(titles);courseBox.insertAdjacentHTML('beforeend','<p>正在查找正文…</p>')}},full);
    if(!active())return;
    if(results.length)show(results);else courseBox.innerHTML='';
    if(failed)retry('部分投资悟道正文未能加载。');
   }catch{if(active()){courseBox.innerHTML='';retry('投资悟道索引未能加载。')}}
  }
  timer=setTimeout(async()=>{
   await Promise.all([includeLive&&findLive(),includeCourse&&findCourse()]);
   if(!active())return;
   if(liveBox?.children.length)liveBox.insertAdjacentHTML('afterbegin','<h2>直播听记</h2>');
   if(!hits.textContent.trim())hits.innerHTML=full?'<p>没有找到匹配内容。</p>':'<p>标题中没有匹配项，可继续搜全文。</p>';
   restoreResults();
  },150);
 }
 const submit=()=>{if(!input.value.trim())return;full=true;remember();update()};
 document.querySelector('[data-full-search]').onclick=submit;
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()};
 input.oninput=()=>{full=false;restore=null;courseLimit=24;remember();update()};
 document.querySelectorAll('input[name=scope]').forEach(el=>el.onchange=input.oninput);
 update();
}
