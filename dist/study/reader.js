'use strict';
const {books,articles,groups}=study, app=document.querySelector('#app');
const names=['投资者与不确定性','行业与商业模式','企业与竞争优势','财务与经营验证','价值与估值','市场与价格行为','买卖、组合与反思'];
const questions=['个人投资者凭什么建立判断？','谁在产业链中创造并留住利润？','企业的竞争优势怎样延续？','怎样用报表检验对生意的解释？','低市盈率为什么未必便宜？','怎样理解市场价格的变化？','判断怎样落实到仓位与退出？'];
const stages=[
 ['建立判断','先划定能力圈，再考虑收益、概率和可能承受的损失。',[0]],
 ['研究生意','从需求和产业链出发，观察企业怎样竞争，再用财务证据检验解释。',[1,2,3]],
 ['理解价格','结合盈利质量理解估值，再观察市场行为如何影响眼前的价格。',[4,5]],
 ['行动与修正','把判断落实到买入、持有与退出，在新事实出现时重新检验。',[6]]];
const reflections=['哪一种错误即使概率很小，你也承受不起？','如果客户仍然购买，什么因素却可能使利润转移到产业链另一端？','如果优势真的能持续，哪些经营变化会先让你产生怀疑？','账面利润增长时，你最想用哪个现金或营运指标核实？','两家公司都是八倍市盈率，一家正处盈利高峰，你想先查清什么？','同一段价格变化，可以由哪些不同原因解释？','哪些新事实会使你重新研究，哪些只是价格波动？'];
const guideSpecs=[
 [['为什么要投资','先厘清目标'],['个人投资者的真正竞争力','寻找个人优势'],['如何控制风险的五道阀门','检查判断失误的后果']],
 [['浅谈产业链分析之一','建立产业链框架'],['浅谈需求的重复稳定性','观察需求'],['行业商品属性分析与选股','比较商品属性']],
 [['企业分析的主要框架','建立研究提纲'],['企业利润增长的不同原因','辨别增长质量'],['为什么要远离不诚实','检视管理层']],
 [['财务分析在价值投资中的地位','理解报表的用途'],['财务报表在投资中的三个主要用途','设定验证目标'],['浅谈自由现金流1','从利润追到现金']],
 [['漫谈市盈率1','澄清指标假设'],['企业利润增长的不同原因','检查利润来源'],['漫谈市盈率3','考虑经营波动'],['漫谈市盈率5','回到低估值判断']],
 [['股市的趋势和周期之一','认识趋势与周期'],['如何判断牛市末期','观察市场状态'],['如何对待股市的波动','思考应对方式']],
 [['赢利的魔方：概率','联系概率与仓位'],['如何买入','形成建仓判断'],['卖出的条件和方式','检验退出条件']]];
const ids=Object.keys(articles), guides=guideSpecs.map(line=>line.map(([prefix,why])=>[ids.find(id=>articles[id].title===prefix)||ids.find(id=>articles[id].title.includes(prefix)),why]).filter(([id])=>id));
const key='talklogs.study.progress.v1';
const seriesByKey=new Map(), seriesOf=new Map();
for(const series of studySeries){
  series.key='s'+series.items[0].id;
  seriesByKey.set(series.key,series);
  for(const item of series.items)seriesOf.set(item.id,{series,item});
}
const gaps={
 '交易：财富的密码':[8,'原播放列表缺集'],
 '漫谈资本市场':[3,'据原册说明，整理时原视频已设为私有']
};
const guideNotes=[
 '从投资目标、个人优势和风险边界开始。',
 '依次看产业链、需求稳定性和商品属性，理解利润如何分配。',
 '从企业分析框架出发，分辨利润来源，再看管理层。',
 '先明确报表要验证什么，再从利润追到自由现金流。',
 '从市盈率的假设出发，检查利润来源和经营波动，最后回看低估值陷阱。',
 '结合趋势、市场阶段和波动，比较对同一价格变化的不同解释。',
 '把概率判断落到建仓和退出，检查行动的前提。'
];
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const owns=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const link=(path,text,cls='')=>'<a class="'+cls+'" href="#'+esc(path)+'">'+esc(text)+'</a>';
const readLink=(r,id,title,cls)=>link('read/'+r+'/'+id,title||articles[id].title,cls);
const count=list=>list.reduce((n,id)=>n+Number(Boolean(state.done[id])),0);
const domainIds=d=>Object.values(groups).filter(g=>g.d===d).flatMap(g=>g.ids);
function route(r=''){
 if(r[0]==='c')return (guides[+r.slice(1)]||[]).map(x=>x[0]);
 if(r[0]==='g')return groups[r.slice(1)]?.ids||[];
 if(r[0]==='s')return (seriesByKey.get(r)?.items||[]).map(x=>x.id);
 if(r[0]==='b'){const [b,c]=r.slice(1).split('-').map(Number);return books[b]?.chapters[c]?.ids||[]}
 return [];
}
function label(r){
 if(r[0]==='c')return questions[+r.slice(1)];
 if(r[0]==='s')return seriesByKey.get(r).name;
 if(r[0]==='g')return groups[r.slice(1)].name;
 const [b,c]=r.slice(1).split('-').map(Number);return books[b].title+' · '+books[b].chapters[c].title;
}
function loc(r){
 if(r[0]==='b'){const [b,c]=r.slice(1).split('-');return 'book/'+b+'/s'+c}
 if(r[0]==='s')return 'series/'+r;
 return 'domain/'+(r[0]==='c'?r.slice(1):groups[r.slice(1)].d)+'/'+r;
}
const empty=()=>({done:{},reread:{},pos:{},positions:{},recent:[],primary:null,routes:{},view:'map'});
let state=empty(),warn='',unread=false,revision=0,current=null,scrollTimer;
function refFor(r,id){
 const ar=articles[id];
 if(r[0]==='b'){const [b,c]=r.slice(1).split('-').map(Number);return ar.refs.find(ref=>ref[0]===b&&ref[1]===c)||ar.refs[0]}
 return ar.refs[0];
}
function normalize(data){
 if(!data||!data.done||!data.pos||!Array.isArray(data.recent))throw Error('format');
 const clean=empty();
 clean.recent=data.recent.filter(x=>x&&typeof x.ref==='string'&&owns(articles,x.id)&&route(x.ref).includes(x.id)).slice(0,15);
 for(const id of ids){
   if(typeof data.reread?.[id]==='string' && route(data.reread[id]).includes(id))clean.reread[id]=data.reread[id];
   if(data.done[id]===true)clean.done[id]=true;
   if(Number.isInteger(data.pos[id])&&data.pos[id]>=0){
     clean.pos[id]=data.pos[id];
     const r=clean.recent.find(x=>x.id===id)?.ref||'';
     clean.positions[id+':'+refFor(r,id)[3]]=data.pos[id];
   }
   for(const ref of articles[id].refs){
     const k=id+':'+ref[3],n=data.positions?.[k];
     if(Number.isInteger(n)&&n>=0)clean.positions[k]=n;
   }
 }
 for(const [r,id] of Object.entries(data.routes||{}))if(route(r).includes(id))clean.routes[r]=id;
 const primary=data.primary || (!owns(data,'primary') && clean.recent[0]);
 if(primary && typeof primary.ref==='string' && route(primary.ref).includes(primary.id)){
   clean.primary={ref:primary.ref,id:primary.id};
   clean.primary.position=Number.isInteger(primary.position)&&primary.position>=0?primary.position:clean.positions[primary.id+':'+refFor(primary.ref,primary.id)[3]]||0;
 }
 clean.view=data.view==='books'?'books':'map';
 return clean;
}
try{const old=localStorage.getItem(key);if(old)state=normalize(JSON.parse(old))}catch{warn='当前浏览器未能读取阅读进度。'}
function persist(){
 try{
   localStorage.setItem(key,JSON.stringify(state));
   const next=resume();
   if(state.recent.length){
     const title=articles[next.id||state.primary?.id||state.recent[0].id].title;
     const hash=next.id?'#read/'+next.r+'/'+next.id+'/continue':'#'+loc(next.r);
     const caption=next.id?'继续学习 · '+label(next.r)+'｜'+title:'上次读完《'+title+'》 · 返回本组目录';
     const prior=JSON.parse(localStorage.getItem('talklogs.study.resume')||'null');
     localStorage.setItem('talklogs.study.resume',JSON.stringify({hash,title,caption,pathLabel:label(next.r),section:(current?.id===next.id&&current.section)||(prior?.hash===hash?prior.section:'')}));
   }
   else localStorage.removeItem('talklogs.study.resume');
 }catch{warn='当前浏览器无法保存进度，可在地图页导出。';const msg=document.querySelector('#notice');if(msg)msg.textContent=warn}
}
function resume(){
 const last=state.primary||state.recent[0];
 if(!last)return {r:'c0',id:route('c0')[0],text:'从《为什么要投资？》开始'};
 const {ref:r,id}=last;
 if(!state.done[id])return {r,id,text:'继续读《'+articles[id].title+'》'};
 const list=route(r),at=list.indexOf(id);
 const next=[...list.slice(at+1),...list.slice(0,at)].find(x=>!state.done[x]);
 return next?{r,id:next,text:'接着读《'+articles[next].title+'》'}:{r,text:'上次读完《'+articles[id].title+'》 · 返回本组目录'};
}
function recovery(){
 const v=resume();return v.id?readLink(v.r,v.id,v.text,'startRead'):link(loc(v.r),v.text,'startRead');
}
function progressTools(){
 return '<details class="utility"><summary>阅读记录与备份</summary><p>进度保存在此设备的当前浏览器。更换设备或站点时，可导出并合并记录。</p><button id="export">导出进度与直播笔记</button> <label class="fileButton">合并备份<input type="file" id="import" accept=".json"></label></details>';
}
function contentsMeta(r,id){
 const ref=refFor(r,id),time=ref[5]?.split('·')[0].trim();
 return [state.done[id]?'已读':state.recent.some(x=>x.id===id)?'读过此处':'',time?'原视频 '+time:''].filter(Boolean).join(' · ');
}
function row(r,id,why=''){
 const title=refFor(r,id)[4];
 return '<li><a class="lessonRow" href="#read/'+esc(r)+'/'+id+'"><span><strong>'+esc(title)+'</strong>'+(why?'<span class="rowReason">'+esc(why)+'</span>':'')+'</span><small>'+esc(contentsMeta(r,id))+'</small></a></li>';
}
function guideList(d){
 const r='c'+d;return '<p class="guideNote">AI 编排 · 导读选读 '+guides[d].length+' 讲。'+guideNotes[d]+'</p><ul class="lessons">'+guides[d].map(([id,why])=>row(r,id,why)).join('')+'</ul>'+(d===4?seriesLink('漫谈市盈率'):'');
}
function seriesLink(name){
 const s=studySeries.find(x=>x.name===name);
 return s?'<p>'+link('series/'+s.key,'按系列顺序读《'+name+'》全 '+s.items.length+' 讲','textLink')+'</p>':'';
}
function listing(r,filter=false){
 const list=route(r),shown=list.filter(id=>!filter||!state.done[id]);
 if(!shown.length)return '<p class="muted">本组已全部读完。</p>';
 const chunks=[];
 for(const id of shown){
   const s=seriesOf.get(id)?.series;
   if(r[0]==='s'||!s||chunks.at(-1)?.series!==s)chunks.push({series:s,ids:[]});
   chunks.at(-1).ids.push(id);
 }
 const html=[];
 for(const chunk of chunks){
   const {series,ids:items}=chunk;
   const entries=items.map((id,i)=>{
     let missing='';
     if(series&&gaps[series.name]){
       const [n,note]=gaps[series.name];
       const prev=i?items[i-1]:shown[shown.indexOf(id)-1];
       if(seriesOf.get(id).item.number===n+1&&seriesOf.get(prev)?.item.number===n-1)
         missing='<li class="missing">第 '+n+' 讲 · '+note+'</li>';
     }
     return missing+row(r,id,seriesOf.get(id)?.item.preview||'');
   }).join('');
   if(series&&items.length>1&&r[0]!=='s'){
     html.push('<details class="seriesFold"><summary>'+esc(series.name)+' <small>'+items.length+' 讲</small></summary><ul class="lessons">'+entries+'</ul>'+link('series/'+series.key,'查看完整系列','textLink')+'</details>');
   }else html.push('<ul class="lessons">'+entries+'</ul>');
 }
 return html.join('');
}
function mapPage(node){
 const active=state.primary||state.recent[0];
 const activeD=active?(active.ref.startsWith('c')?Number(active.ref.slice(1)):groups[articles[active.id].group].d):null;
 const domainNodes=[0,2,3,4,5,5,6];
 const last=activeD===null?null:domainNodes[activeD];
 const deep=/^c[0-6]$/.test(node)?Number(node.slice(1)):null;
 const selected=deep!==null?domainNodes[deep]:/^n[0-6]$/.test(node)?Number(node.slice(1)):(last??0);
 const domains=selected===5?(deep===null?[]:[deep]):domainNodes.flatMap((n,d)=>n===selected?[d]:[]);
 let panel;
 if(selected===5 && deep===null){
   panel='<h2>理解价格</h2><div class="branchLinks">'+[4,5].map(d=>link('map/c'+d,questions[d],'textLink')).join('')+'</div>';
 }else if(selected===1){
   panel='<h2>研究生意</h2><p>利润在哪里产生，又由谁留下？</p><div class="branchLinks">'+[1,2,3].map(d=>link('map/n'+domainNodes[d],questions[d],'textLink')).join('')+'</div>';
 }else{
   panel=domains.map(d=>{const list=domainIds(d),done=count(list);
     const topics=Object.entries(groups).filter(([,g])=>g.d===d).slice(0,3);
     const deeper='<details class="utility"><summary>按主题深入</summary><div class="branchLinks">'+topics.map(([k,g])=>link('domain/'+d+'/g'+k,g.name,'textLink')).join('')+'</div></details>';
     return '<section><h2>'+questions[d]+'</h2>'+guideList(d)+deeper+link('domain/'+d,'浏览全部 '+list.length+' 讲','textLink')+(done?' <small>已读 '+done+' 讲</small>':'')+'</section>';
   }).join('');
 }
 let html='<div class="sectionTitle"><h1>投资悟道</h1>'+link('books','分篇目录','textLink')+'</div><div class="researchSpread"><section><h2>学习地图</h2>'+researchMap(false,selected,last)+'</section><div class="mapPanel" aria-live="polite">'+panel+'</div></div>';
 if(active)html+='<div class="mapResume">'+recovery()+'</div>';
 html+='<p class="guideCredit">学习地图与导读由 AI 编排，未经人工审核。</p>';
 if(state.recent.length)html+='<details class="utility"><summary>最近阅读</summary><ul class="lessons">'+state.recent.slice(0,6).map(x=>row(x.ref,x.id)).join('')+'</ul></details>';
 const saved=Object.entries(state.reread);
 if(saved.length)html+='<details class="utility"><summary>留待重读 · '+saved.length+' 讲</summary><ul class="lessons">'+saved.map(([id,r])=>row(r,id)).join('')+'</ul></details>';
 return html+progressTools();
}
function filterButton(){return '<button id="filter" aria-pressed="'+unread+'">'+(unread?'显示全部':'只看未读')+'</button>'}
function domain(d,open){
 const core='c'+d;
 let html='<p class="crumb">'+link('map','学习地图')+'</p><h1>'+names[d]+'</h1><p class="intro">'+questions[d]+'</p><details class="group" id="'+core+'" '+(!open||core===open?'open':'')+'><summary>核心导读</summary>'+guideList(d)+'<p class="reflection">读后想一想 · '+reflections[d]+'</p></details><div class="sectionTitle"><h2>全部讲次</h2>'+filterButton()+'</div>';
 for(const [k,g] of Object.entries(groups).filter(([,g])=>g.d===d)){
   if(unread&&count(g.ids)===g.ids.length)continue;
   const r='g'+k;html+='<details class="group" id="'+r+'" '+(open===r?'open':'')+'><summary>'+esc(g.name)+' <small>已读 '+count(g.ids)+' / '+g.ids.length+'</small></summary>'+listing(r,unread)+'</details>';
 }
 return html;
}
function booksPage(){
 const topics=['能力圈、风险与复利','需求、产业链与竞争','管理层、增长与护城河','现金流、存货与应收账款','市盈率、盈利质量与价格','买入、持有与退出'];
 return '<h1>投资悟道</h1><p class="mapIntro">早期投资节目的文字整理</p>'+(state.recent.length?'<div class="mapResume">'+recovery()+'</div>':'')+'<div class="sectionTitle"><h2>分篇目录</h2>'+link('map','按问题学习 · 学习地图','textLink')+'</div><div class="volumeShelf">'+books.map((book,b)=>{const entries=book.chapters.flatMap(c=>c.ids);return '<a class="bookLine" href="#book/'+b+'"><strong>'+esc(book.title)+'</strong><span>'+topics[b]+'</span><small>收录 '+entries.length+' 讲'+(count(entries)?' · 已读 '+count(entries):'')+'</small></a>'}).join('')+'</div>';

}
function bookPage(b,open){
 const book=books[b];return '<p class="crumb">'+link('books','分篇目录')+'</p><h1>'+esc(book.title)+'</h1><details class="utility"><summary>来源与整理说明</summary>'+book.intro.map(t=>'<p>'+esc(t)+'</p>').join('')+'<a class="textLink" href="originals/'+b+'.docx" download="'+esc(book.title)+'.docx">下载原始 Word 文稿</a></details><div class="sectionTitle"><h2>本册目录</h2>'+filterButton()+'</div>'+book.chapters.map((c,j)=>unread&&count(c.ids)===c.ids.length?'':'<details class="group" id="s'+j+'" '+(open==='s'+j?'open':'')+'><summary>'+esc(c.title)+' <small>已读 '+count(c.ids)+' / '+c.ids.length+'</small></summary>'+listing('b'+b+'-'+j,unread)+'</details>').join('');
}
function savePosition(){
 if(!current?.moved)return;
 const nodes=app.querySelectorAll('[data-n]');let n=0;
 for(const node of nodes){if(node.getBoundingClientRect().top>100)break;n=+node.dataset.n}
 const heading=[...app.querySelectorAll('.courseText h2')].filter(h=>+h.dataset.n<=n).at(-1);
 current.section=heading?.textContent||'';
 const meter=app.querySelector('.readingMeter');
 if(meter)meter.value=(n+1)/Math.max(nodes.length,1);
 for(const button of app.querySelectorAll('[data-jump]'))button.toggleAttribute('data-current',button.dataset.jump===heading?.dataset.n);
 state.positions[current.id+':'+current.version]=n;
 if(current.primary && state.primary?.id===current.id)state.primary.position=n;
 // The old position is migrated on import; new positions belong to a specific manuscript.
 delete state.pos[current.id];persist();current.moved=false;
}
window.addEventListener('scroll',()=>{if(!current?.ready)return;current.moved=true;clearTimeout(scrollTimer);scrollTimer=setTimeout(savePosition,180)},{passive:true});
window.addEventListener('pagehide',savePosition);
function loadText(id){
 if(window.inlineText)return Promise.resolve(window.inlineText[id]);
 return new Promise((ok,no)=>{
   const script=document.createElement('script');script.src='text/'+id+'.js';
   script.onload=()=>{ok(window.studyText);script.remove()};
   script.onerror=()=>{no(Error('读取失败'));script.remove()};document.head.append(script);
 });
}
function seriesPage(r){
 const s=seriesByKey.get(r),list=route(r),last=state.routes[r]||state.recent.find(x=>list.includes(x.id))?.id;
 const next=last&&!state.done[last]?last:list.find(id=>!state.done[id])||list[0];
 return '<p class="crumb">'+link('map','学习地图')+'</p><h1>'+esc(s.name)+'</h1><p class="intro">系列共 '+list.length+' 讲 · 已读 '+count(list)+' 讲</p>'+readLink(r,next,(last?'继续阅读 · ':'开始阅读 · ')+articles[next].title,'startRead')+'<div class="sectionTitle"><h2>系列目录</h2></div>'+listing(r);
}
function makeCopy(text){
 if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text).catch(()=>window.prompt('复制后分享',text));
 window.prompt('复制后分享',text);return Promise.resolve();
}
function readPath(r){
 if(r[0]==='b'){
   const [b,c]=r.slice(1).split('-').map(Number);
   return link('books','分篇目录')+' › '+link('book/'+b,books[b].title)+' › '+link(loc(r),books[b].chapters[c].title);
 }
 return link('map','学习地图')+' › '+link(r[0]==='c'?'map/'+r:loc(r),label(r));
}
let nextPath='';
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#read/"]');
 if(!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
 if(!a.closest('#matches'))nextPath=a.hash;
});
function recordVisit(r,id,chosen){
 state.recent=[{ref:r,id},...state.recent.filter(x=>x.id!==id)].slice(0,15);
 if(chosen){
   if(state.primary?.ref!==r||state.primary?.id!==id)state.primary={ref:r,id,position:state.positions[id+':'+refFor(r,id)[3]]||0};
   state.routes[r]=id;
 }
}
async function readPage(r,id,rev,anchor){
 const ar=articles[id],list=route(r);
 if(!ar||!list.includes(id))throw Error('讲题不存在');
 const explicit=nextPath===location.hash || (anchor==='continue' && resume().r===r && resume().id===id) || history.state?.studyPath===r+'/'+id;
 nextPath='';
 const data=await loadText(id);if(revision!==rev)return;
 const match=/^(?:v(\d+))?p(\d+)$/.exec(anchor||'');
 const ref=(match?.[1]&&ar.refs.find(x=>x[3]===+match[1]))||refFor(r,id);
 const version=ref[3],blocks=data[version],n=list.indexOf(id),next=list[n+1];
 const series=seriesOf.get(id)?.series;
 const [duration,date]=ref[5].split('·').map(t=>t.trim());
 const chosen=explicit;
 recordVisit(r,id,chosen);
 if(chosen)history.replaceState({...history.state,studyPath:r+'/'+id},'');
 persist();
 let heads=[];
 const body=blocks.map(([bold,t],j)=>{
   const tag=bold&&t.length<90?'h2':'p';
   if(tag==='h2')heads.push([j,t]);
   return '<'+tag+' data-n="'+j+'" id="p'+j+'">'+esc(t)+'</'+tag+'>';
 }).join('');
 const pair=readingPairs.find(x=>x.id===id);
 const paired=pair?'<aside class="pair"><small>直播听记 · 对照阅读</small><p><a href="../index.html#live/'+pair.session+'/topic/'+pair.topic+'">'+esc(pair.topicTitle)+'</a></p></aside>':'';
 const toc=heads.length>1?'<details class="utility toc"><summary>本讲目录 · '+heads.length+' 节</summary>'+heads.map(([j,t])=>'<div class="tocItem"><button data-jump="'+j+'">'+esc(t)+'</button><button class="sectionShare" data-section="'+j+'" aria-label="复制小节链接：'+esc(t)+'">复制链接</button></div>').join('')+'</details>':'';
 const why=r[0]==='c'?guides[+r.slice(1)].find(x=>x[0]===id)?.[1]:'';
 const routeType={b:'原稿',c:'导读',s:'系列',g:'本组'}[r[0]];
 const nextLink=next?readLink(r,next,routeType+'下一讲 · '+articles[next].title,'textLink'):link(loc(r),'读完本组 · 返回目录','textLink');
 app.innerHTML='<article class="courseReader"><progress class="readingMeter" max="1" value="0" aria-label="本讲阅读位置"></progress><p class="crumb">'+readPath(r)+'</p><p class="sequence">投资悟道 / '+esc(books[ref[0]].title)+' / 节目文字整理 · '+routeType+'第 '+(n+1)+' / '+list.length+' 讲</p><h1>'+esc(ref[4])+'</h1><p class="meta">'+(date?'节目发布于 '+esc(date)+' · ':'')+'原视频 '+esc(duration)+' · <a href="https://www.youtube.com/watch?v='+id+'" target="_blank" rel="noopener">看原视频</a></p>'+(why?'<p class="reflection">AI 编排的导读 · '+esc(why)+'</p>':'')+toc+'<div class="courseText">'+body+'</div>'+paired+'<div class="lessonEnd"><button id="done">'+(state.done[id]?'已读 · 撤销':'标为已读')+'</button><button id="reread" aria-pressed="'+Boolean(state.reread[id])+'">'+(state.reread[id]?'已留待重读':'留待重读')+'</button>'+nextLink+'</div>'+(series&&r!==series.key?'<p>'+link('series/'+series.key,'完整系列 · '+series.name+'（'+series.items.length+' 讲）','textLink')+'</p>':'')+'<details class="utility"><summary>原册收录与分享</summary>'+ar.refs.map(([b,c,num])=>'<p>'+readLink('b'+b+'-'+c,id,books[b].title+' · 第 '+num+' 讲')+'</p>').join('')+'<button id="share">复制本讲链接</button></details><p class="notice" role="status" id="notice">'+esc(warn)+'</p></article>';
 document.title=ref[4]+' · 投资悟道';studyView('read',id);
 current={id,version,primary:chosen,ready:false,moved:false};
 document.querySelector('#done').onclick=e=>{
   if(state.done[id])delete state.done[id];else state.done[id]=true;
   persist();e.target.textContent=state.done[id]?'已读 · 撤销':'标为已读';
 };
 document.querySelector('#reread').onclick=e=>{
   if(state.reread[id])delete state.reread[id];else state.reread[id]=r;
   persist();e.currentTarget.setAttribute('aria-pressed',String(Boolean(state.reread[id])));e.currentTarget.textContent=state.reread[id]?'已留待重读':'留待重读';
 };
 document.querySelector('#share').onclick=()=>makeCopy(ref[4]+' · 投资悟道\n'+location.href.replace(/\/continue$/,''));
 for(const btn of app.querySelectorAll('[data-section]'))btn.onclick=async()=>{
   const url=new URL(location.href);url.searchParams.delete('v');url.hash='read/'+r+'/'+id+'/v'+version+'p'+btn.dataset.section;
   await makeCopy(url.href);
 };
 const jump=j=>{
   const el=app.querySelector('[data-n="'+j+'"]');if(!el)return;
   app.querySelector('.atPassage')?.classList.remove('atPassage');el.classList.add('atPassage');el.scrollIntoView();
 };
 for(const btn of app.querySelectorAll('[data-jump]'))btn.onclick=()=>{
   btn.closest('details').open=false;history.replaceState(history.state,'','#read/'+r+'/'+id+'/v'+version+'p'+btn.dataset.jump);jump(btn.dataset.jump);
 };
 requestAnimationFrame(()=>{
   if(revision!==rev)return;
   if(match)jump(+match[2]);
   else if(chosen && Number.isInteger(state.primary?.position))app.querySelector('[data-n="'+state.primary.position+'"]')?.scrollIntoView();
   else if(owns(state.positions,id+':'+version))app.querySelector('[data-n="'+state.positions[id+':'+version]+'"]')?.scrollIntoView();
   requestAnimationFrame(()=>{if(revision===rev&&current)current.ready=true});
 });
}
function bindBackup(){
 const exp=document.querySelector('#export');
 if(exp)exp.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'talklogs.backup.v1',study:state,notes:JSON.parse(localStorage.getItem('jb-notes')||'{}')})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='悟道渡己-阅读备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 const imp=document.querySelector('#import');
 if(imp)imp.onchange=async()=>{
   try{
     const data=JSON.parse(await imp.files[0].text());
     const bundle=data.format==='talklogs.backup.v1';
     const s=normalize(bundle?data.study:data);
     if(bundle){
       const incoming=Object.entries(data.notes||{}).filter(([k,v])=>/^[a-zA-Z0-9@/-]+$/.test(k)&&typeof v==='string');
       const local=JSON.parse(localStorage.getItem('jb-notes')||'{}');
       localStorage.setItem('jb-notes',JSON.stringify({...Object.fromEntries(incoming),...local}));
     }
     Object.assign(state.reread,s.reread);Object.assign(state.done,s.done);Object.assign(state.positions,s.positions);Object.assign(state.routes,s.routes);
     state.recent=[...s.recent,...state.recent].filter((x,i,arr)=>arr.findIndex(y=>y.id===x.id)===i).slice(0,15);
     if(!state.primary)state.primary=s.primary;
     warn='阅读进度已合并。';persist();render();
   }catch{document.querySelector('#notice').textContent='无法识别此进度文件。'}
 };
}
function studyView(kind,id){
 const url='/study/'+kind+(id?'/'+encodeURIComponent(id):'');
 window.talklogsView={url,title:kind==='read'?document.title:kind,kind,reading:kind==='read'};
 window.dispatchEvent(new CustomEvent('talklogs-view',{detail:window.talklogsView}));
}
async function render(){
 savePosition();current=null;app.onclick=null;clearTimeout(scrollTimer);
 const rev=++revision,[page=state.view,a,b,anchor]=(location.hash.slice(1)||'books').split('/');
 const switching=page==='map' && /^[nc][0-6]$/.test(a) && app.querySelector('.mapDiagram');
 if(!switching)window.scrollTo(0,0);
 try{
   if(page==='backup'){app.innerHTML='<p class="crumb">'+link('map','学习地图')+'</p><h1>阅读备份</h1>'+progressTools()+'<p id="notice" role="status"></p>';app.querySelector('details').open=true;bindBackup();document.title='阅读备份 · 悟道渡己';studyView('backup');return}
   if(page==='search'){location.replace('../index.html#themes?scope=course');return}
   if(page==='read'){app.textContent='正在打开文稿…';await readPage(a,b,rev,anchor);return}
   if(page==='map'||page==='books'){state.view=page;persist()}
   let html=page==='books'?booksPage():page==='book'?bookPage(+a,b):page==='domain'?domain(+a,b):page==='series'?seriesPage(a):mapPage(a);
   app.innerHTML=html+'<p id="notice" role="status">'+esc(warn)+'</p>';
   if(switching)app.querySelector('.mapDiagram [aria-current]')?.focus({preventScroll:true});
   document.title=(app.querySelector('h1')?.textContent||'学习地图')+' · 悟道渡己';
   if(['book','map','domain','series'].includes(page)){
     const folds=[...app.querySelectorAll('details')],saved=history.state?.bookList;
     if(saved?.view===location.hash){
       for(const i of saved.open)if(folds[i])folds[i].open=true;
       window.scrollTo(0,saved.y);
     }
     app.onclick=event=>{
       if(!event.target.closest('a'))return;
       const open=folds.flatMap((fold,i)=>fold.open?[i]:[]);
       history.replaceState({...history.state,bookList:{view:location.hash,open,y:window.scrollY}},'');
     };
   }else app.onclick=null;
   if(!history.state?.bookList&&b&&/^[gcs][\d-]+$/.test(b))document.getElementById(b)?.scrollIntoView();
   const filter=document.querySelector('#filter');
   if(filter)filter.onclick=()=>{
     const opened=[...app.querySelectorAll('details[open][id]')].map(x=>x.id),y=window.scrollY;
     unread=!unread;render();
     for(const id of opened){const el=document.getElementById(id);if(el)el.open=true}
     window.scrollTo(0,y);
   };
   const input=document.querySelector('#query');if(input)StudySearch.bind(input,document.querySelector('#matches'));
   bindBackup();
   studyView(['books','book','domain','series'].includes(page)?page:'map');
 }catch{app.innerHTML='<p>暂时无法打开此页。'+link('map','返回学习地图')+'</p>'}
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',render);render();
