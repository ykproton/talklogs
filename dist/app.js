const seriesInfo = {
  crossroads: {
    title: '2027：十字路口',
    line: '人生悟道 · 渡人渡己',
    intro: '从 1949 年的南渡北归，到人工智能时代。金冰用四场直播讨论时代转向时的个人选择。'
  },
  wuliaoshi: {
    title: '无聊室',
    line: '人生悟道 · 渡人渡己',
    intro: '金冰和朋友们的即兴对谈。每次从一个话题聊起，听听同桌的人怎样想。'
  }
};
const airdate = s => s.date || s.id;
sessions.sort((a,b) => airdate(b).localeCompare(airdate(a)) || (b.issue || 0) - (a.issue || 0));
const main = document.querySelector('main');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const home = s => '#live/' + s.id;
const page = (s,n) => home(s) + '/topic/' + slug(s,n);
const poster = s => assetUrl('posters/' + s.id + '.jpg');
const date = s => airdate(s).replaceAll('-','.');
const issueNumber = s => String(s.issue).padStart(3,'0');
const seriesRoute = key => '#series/' + key;
const seriesLabel = s => seriesInfo[s.series]?.title || '常规直播';
const issueLabel = s => seriesLabel(s) + (s.issue ? ' · 第 ' + issueNumber(s) + ' 期' : '');
const issueContext = s => s.series ? issueLabel(s) + ' · ' + date(s) : date(s);
function get(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const notes=get('jb-notes',{});

function validOrigin(s,route) {
  if (!s || typeof route !== 'string') return false;
  const parts = route.split('/');
  return parts[0] === '#live' && parts[1] === s.id && parts[2] === 'topic'
    && s.topics.some(t => t.key === parts[3])
    && (parts.length === 4 || (parts.length === 5 && /^p[0-9]+-[0-9]+$/.test(parts[4])));
}
function updateNavigation(parts,s) {
  const route = ['broadcast','archive','series','live'].includes(parts[0]) ? '#broadcast' : '#'+parts[0];
  for (const link of document.querySelectorAll('.bar a')) {
    if (link.getAttribute('href') === route) link.setAttribute('aria-current', parts[0] === 'live' ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  }
}
function posterImage(s, alt, small=false) {
  const src=poster(s);
  const variants=s.posterWidths?.map(w=>assetUrl('posters/'+s.id+'-'+w+'.webp')+' '+w+'w').join(', ');
  return '<img src="'+src+'" alt="'+esc(alt)+'"'+(small?' loading="lazy"':'')+
    (variants?' srcset="'+variants+'" sizes="'+(small?'56px':'(max-width: 720px) 26vw, 204px')+'" width="865" height="1536"':'')+'>';
}
function fullPoster(s) {
  return '<a class="poster" href="'+poster(s)+'" target="_blank" rel="noopener" aria-label="'+esc('查看《'+s.title+'》完整海报')+'">'+posterImage(s,s.title+'直播海报')+'</a>';
}
function replay(s) {
  return s.videoUrl ? '<a class="replayLink" data-episode="'+esc(s.id)+'" href="'+esc(s.videoUrl)+'" target="_blank" rel="noopener noreferrer">看本场回放</a>' : '';
}
function readingButton(s) {
  const mark = episodeMemory(s);
  const route = mark ? mark.route + (mark.anchor ? '/' + mark.anchor : '') : page(s,0);
  const title = mark && s.topics.find(topic => topic.key === mark.route.split('/')[3]).title;
  const label = mark ? '继续阅读 · ' + title : '从头读';
  return '<a class="pill" href="'+esc(route)+'"><span>'+esc(label)+'</span> <span aria-hidden="true">→</span></a>';
}
function hero(s,front=false) {
  const room=seriesInfo[s.series];
  let label=room?'<div class="issueLine"><a href="'+seriesRoute(s.series)+'">'+room.title+'</a><span>第 '+issueNumber(s)+' 期</span></div>':'<small>'+date(s)+'　·　'+s.hosts+'</small>';
  const byline=room?'<div class="eventMeta"><span>'+date(s)+(s.timeLabel?' · '+esc(s.timeLabel):'')+(s.venue?' · '+esc(s.venue):'')+'</span><span>'+esc(s.hosts)+'</span></div>':'';
  return '<section class="hero'+(room?' roomHero':'')+'"><div>'+label+'<'+(front?'h2':'h1')+'>'+esc(front && s.readingTitle ? s.readingTitle : s.title)+'</'+(front?'h2':'h1')+'>'+(front && s.readingTitle && s.readingTitle.trim()!==s.title.trim()?'<small>原节目 · '+esc(s.title)+'</small>':'')+byline+
    '<p>'+esc(s.desc)+'</p><div class="heroActions">'+(front?'<a class="pill" href="'+home(s)+'">查看本场</a>':readingButton(s)+replay(s)+'<button type="button" class="contentsLink resourceJump" id="jumpResources">'+(s.docLabels?'下载文稿':analysisIndices(s).length?'延伸阅读与下载':'直播实录下载')+'</button>')+'</div></div>'+fullPoster(s)+'</section>';
}
function archiveRow(s) {
  return '<a class="archiveRow" href="'+home(s)+'">'+posterImage(s,'',true)+'<div><small>'+issueLabel(s)+'　·　'+date(s)+(s.series?'':'　·　'+esc(s.hosts))+'</small><h3>'+esc(s.title)+'</h3><p>'+esc(s.desc)+'</p></div><span class="count">'+topicCount(s)+'　›</span></a>';
}
function topics(s,items=s.topics,picks=[]){return '<div class="rows">'+items.map(t=>'<a class="row" href="'+page(s,s.topics.indexOf(t))+'"><small>'+t.tag+'</small><span>'+t.title+(picks.includes(t)?' <em class="pick">选读</em>':'')+'</span><i>›</i></a>').join('')+'</div>'}
function selections(s) {
  const chosen=(s.picks || [s.topics[0].key,'company-research',s.topics.find(t=>t.tag==='教育')?.key]).map(k=>s.topics.find(t=>t.key===k));
  return [...new Set([...chosen,...s.topics].filter(Boolean))].slice(0,3);
}
function homePage() {
  const s = sessions[0];
  const lesson = get('talklogs.study.resume', null);
  const hasResume = typeof lesson?.title==='string' && /^#(?:read\/[\w-]+\/[\w-]{11}(?:\/continue)?|book\/\d+\/s\d+|domain\/\d+\/[cg][\d-]+|series\/s[\w-]+)$/.test(lesson.hash);
  const live = memory();
  const liveHref = live ? live.route + (live.anchor ? '/' + live.anchor : '') : page(s,0);
  const courseRoot = assetUrl('study/index.html');
  const liveColumn='<section class="edition liveEdition liveLead"><div class="liveMast"><strong>直播听记</strong></div><a class="issueCover" href="'+home(s)+'"><div><small>最新一期 · '+esc(issueLabel(s))+' · '+date(s)+'</small><h2>'+esc(s.readingTitle||s.title)+'</h2><span class="issueAction">查看本期 ›</span></div>'+posterImage(s,'')+'</a><a class="archiveEntry" href="#archive"><strong>全部直播场次</strong><span>已收录 '+sessions.length+' 场　›</span></a></section>';
  const studyColumn='<a class="edition studyEdition courseCover" href="'+courseRoot+'#map"><div><h2>投资悟道</h2><p>早期投资节目的文字整理</p></div>'+researchMap(true)+'</a>';
  function bookmark(href,title,context){
    return '<a class="bookmark" href="'+esc(href)+'"><strong>'+esc(title)+'</strong><small>'+esc(context)+'</small></a>';
  }
  const recent=(live?bookmark(liveHref,live.title,'直播听记 · '+issueContext(sessions.find(x=>x.id===live.id))):'')+(hasResume?bookmark(courseRoot+lesson.hash,lesson.title,'投资悟道 · '+(lesson.section||lesson.pathLabel||'上次学习位置')):'');
  return '<div class="wrap"><section class="identity portal"><h1>悟道渡己</h1><p>渡友整理的直播对话与投资节目文稿</p></section><div class="editions">'+liveColumn+studyColumn+'</div>'+(recent?'<section class="homeContinue"><h2>继续阅读</h2>'+recent+'</section>':'')+'</div>';

}
function broadcastPage(){
 const s=sessions[0];
 return '<div class="wrap"><section class="broadcastHead"><h1>直播听记</h1><a href="#archive">全部场次</a></section>'+hero(s,true)+'<section class="columns"><div><h2>本场选读</h2>'+topics(s,selections(s))+'<a class="quiet" href="'+home(s)+'">本场目录</a></div><aside><h2>最近场次</h2>'+sessions.slice(1,4).map(archiveRow).join('')+'<a class="quiet" href="#archive">全部场次</a></aside></section></div>';
}
function archive(filter) {
  const choices=[['','全部'],['main','常规直播'],...Object.entries(seriesInfo).map(([k,v])=>[k,v.title])];
  const current=choices.some(([k])=>k===filter)?filter:'';
  const filters='<div class="filters archiveFilters" aria-label="按栏目筛选">'+choices.map(([k,title])=>'<a '+(current===k?'class="on" aria-current="true" ':'')+'href="#archive'+(k?'/'+k:'')+'">'+title+'</a>').join('')+'</div>';
  let year='';
  const rows=sessions.filter(s=>!current||(s.series||'main')===current).map(s=>{
    const y=airdate(s).slice(0,4),heading=year===y?'':'<h2>'+y+'</h2>';
    year=y;return heading+archiveRow(s);
  });
  return '<div class="library"><h1>场次目录</h1>'+filters+rows.join('')+'</div>';
}
function seriesPage(key) {
  const info=seriesInfo[key], issues=sessions.filter(s=>s.series===key).sort((a,b)=>b.issue-a.issue);
  const [s,...older]=issues;
  const feature=s?'<article class="roomFeature"><div class="roomFeatureText"><div class="issueLine"><span>第 '+issueNumber(s)+' 期</span>'+(s.edition?'<span>'+esc(s.edition)+'</span>':'')+'</div><h2><a href="'+home(s)+'">'+esc(s.title)+'</a></h2><p>'+esc(s.desc)+'</p><div class="eventMeta"><span>'+date(s)+(s.timeLabel?' · '+esc(s.timeLabel):'')+'</span><span>'+esc(s.hosts)+'</span></div><div class="heroActions">'+readingButton(s)+replay(s)+'<a class="contentsLink" href="'+home(s)+'">本期目录 · '+topicCount(s)+'</a></div></div>'+fullPoster(s)+'</article>':'';
  return '<div class="wrap seriesWrap"><section class="seriesMast"><small>'+info.line+'</small><h1>'+info.title+'</h1><p>'+info.intro+'</p></section>'+feature+
    (older.length?'<section class="seriesPast"><h2>往期对谈</h2>'+older.map(archiveRow).join('')+'</section>':'')+
    (s?'<section class="columns seriesExtras"><div><h2>本期选读</h2>'+topics(s,selections(s))+'</div><aside><h2>本期资料</h2><div class="seriesDocs">'+analysisIndices(s).map(d=>'<a href="'+study(s,d)+'">'+docLabel(s,d)+' <span>→</span></a>').join('')+'<a href="'+home(s)+'/originals">原稿下载 <span>↓</span></a></div></aside></section>':'')+'</div>';
}
function themes(tag='全部'){const tags=['全部',...new Set(sessions.flatMap(s=>s.topics.map(t=>t.tag)))];return '<div class="library"><h1>搜索</h1><input type="search" id="query" aria-label="搜索讲题、公司或正文" placeholder="输入关键词查标题，回车搜全文"><button type="button" data-full-search>搜全文</button><fieldset class="searchScope"><legend>搜索范围</legend><label><input type="radio" name="scope" value="all" checked>全站</label><label><input type="radio" name="scope" value="course">投资悟道</label>'+fileKeys.map((v,d)=>'<label><input type="radio" name="scope" value="'+v+'">'+docNames[d]+'</label>').join('')+'</fieldset><div id="hits"></div><details id="browse" '+(tag!=='全部'?'open':'')+'><summary>按主题浏览直播</summary><div class="filters" id="tagFilters">'+tags.map(t=>'<a class="'+(t===tag?'on':'')+'" href="#themes/'+encodeURIComponent(t)+'">'+t+'</a>').join('')+'</div><div id="topicRows"></div></details></div>'}
function browseTopics(tag){return sessions.map(s=>{let rows=s.topics.map(({title,tag:cat},n)=>tag==='全部'||tag===cat?'<a class="row" href="'+page(s,n)+'"><small>'+cat+'</small><span>'+title+'</span><i>›</i></a>':'').join('');return rows?'<h2>'+s.title+' <small>'+issueContext(s)+'</small></h2>'+rows:''}).join('')}
function timedContents(s){
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function entry(url,stamp,title){
  const jump=topicReplay(s,{videoTime:[stamp]},ios);
  const time='<time>'+stamp+'</time>';
  const link=jump?'<a class="playStamp" aria-label="从 '+stamp+' 回看" href="'+jump.href+'"'+(ios?'':' target="_blank" rel="noopener noreferrer"')+'>'+time+'</a>':time;
  return '<div class="timedEntry">'+link+'<a class="readTitle" href="'+url+'">'+esc(title)+'</a></div>';
 }
 const rows=s.topics.map((t,i)=>{
  const url=page(s,i);
  const sections=Object.entries(t.subheads).map(([id,text])=>entry(url+'/'+id,t.marks[id],text)).join('');
  const sub=sections?'<details><summary>'+Object.keys(t.marks).length+' 个小节</summary>'+sections+'</details>':'';
  return '<li>'+entry(url+'/p'+t.legacy+'-0',t.videoTime[0],t.title)+sub+'</li>';
 }).join('');
 return '<div class="wrap">'+hero(s)+'<div class="sessionList"><div class="issueTabs"><h2>直播实录</h2><a href="'+study(s,1)+'">直播思路 →</a></div>'+
  '<p class="editionInfo">'+topicCount(s)+' · '+s.duration+' · '+(s.videoUrl?'时间看回放，标题读原文':'点标题读实录')+'</p>'+
  '<details class="editionInfo"><summary>整理说明</summary>依据两路本地转录，参照 WorkBuddy 对话稿分段校订。保留发言顺序、追问和自我修正，合并零碎附和。小标题由整理者添加，时间供定位。未核听原声，个别称谓、数字及发言归属仍有不确定之处。</details>'+
  '<ol class="timedList">'+rows+'</ol>'+resources(s)+'</div></div>';
}
function sessionPage(s){
 if(s.duration&&s.topics.every(t=>t.marks))return timedContents(s);
 const appendices=s.topics.filter(isAppendix),mainTopics=s.topics.filter(t=>!isAppendix(t));const grouped=s.id==='wuliaoshi-005'?Array.from(new Set(mainTopics.map(t=>t.group))).map(group=>'<h3>'+esc(group)+'</h3>'+topics(s,mainTopics.filter(t=>t.group===group),selections(s))).join(''):topics(s,mainTopics,selections(s));return '<div class="wrap">'+hero(s)+'<div class="sessionList"><h2>本场主题</h2>'+grouped+resources(s)+(appendices.length?'<h3>节目附录</h3>'+topics(s,appendices):'')+'</div></div>'}
function noteBox(key){return '<details class="notebox"><summary>本节笔记'+(notes[key]?' · 已记录':'')+'</summary><textarea id="note" aria-label="本节笔记" placeholder="记下你的想法">'+esc(notes[key]||'')+'</textarea><small id="save">保存在当前浏览器</small></details>'}
function relatedReading(s,n){if(!analysisIndices(s).length)return "";const {links}=s.dialogue[s.topics[n].key];return '<details class="related"><summary>'+(s.docLabels?'直播思路':'查阅本场分析')+'</summary>'+links.map(([key,anchor,line])=>'<p>'+esc(line)+'</p><a data-consult href="'+study(s,fileKeys.indexOf(key))+'/'+anchor+'">读这段分析 →</a>').join('')+'<div class="studyLinks">'+analysisIndices(s).map(d=>'<a data-consult href="'+study(s,d)+'">'+docLabel(s,d)+'全文 →</a>').join('')+'</div></details>'}
function pairedReading(s,n){
 const pair=readingPairs.find(x=>x.session===s.id&&x.topic===s.topics[n].key);
 return pair?'<aside class="pair"><small>投资悟道 · 延伸阅读</small><p><a href="'+assetUrl('study/index.html')+'#read/'+pair.route+'/'+pair.id+'">'+esc(pair.title)+'</a></p></aside>':'';
}
function topicReplay(session,topic,ios){
 const base=session.replayBase||session.videoUrl;
 const start=topic.videoTime?.[0];
 if(!base||!/^\d{2}:[0-5]\d:[0-5]\d$/.test(start))return null;
 const url=new URL(base);
 if(url.origin!=='https://www.bilibili.com'||!/^\/video\/BV[a-zA-Z0-9]+\/?$/.test(url.pathname))return null;
 const [hours,minutes,seconds]=start.split(':').map(Number);
 const offset=hours*3600+minutes*60+seconds;
 url.searchParams.set('t',offset);
 if(ios)url.searchParams.set('start_progress',offset*1000);
 const player=new URL('https://player.bilibili.com/player.html');
 player.searchParams.set('bvid',url.pathname.split('/')[2]);
 player.searchParams.set('p',url.searchParams.get('p')||'1');
 player.searchParams.set('t',offset);
 const label=hours?hours+start.slice(2):minutes+start.slice(5);
 return {href:esc(url.href),playerHref:esc(player.href),label};
}
function reader(s,n){const {title,tag,lead,insight,subheads}=s.topics[n];const current=s.topics[n],body=s.topics.filter(t=>!isAppendix(t)),appendices=s.topics.filter(isAppendix),at=body.indexOf(current);
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const jumps=Object.entries(subheads).map(([id,label])=>'<a class="caseJump" href="'+page(s,n)+'/'+id+'">'+(current.marks?current.marks[id]+'　':'')+label+' ↓</a>').join('');
 const controls=s.chapterAliases?'<label class="replaySwitch"><input type="checkbox" id="paragraphMode"> 显示逐段回放</label>':'';
 const jumpMenu=s.chapterAliases?'<details class="chapterJumps"><summary>本章小节 · '+Object.keys(subheads).length+'</summary>'+jumps+'</details>':jumps;
 const timed=topicReplay(s,current,ios);
 const replayAttrs=timed?'href="'+timed.href+'"'+(ios?'':' target="_blank" rel="noopener noreferrer"'):'';
 const toolReplay=timed?'<a '+replayAttrs+'>从本话题开头回看 · '+timed.label+'</a>'+(ios?'<a href="'+timed.playerHref+'" target="_blank" rel="noopener noreferrer">网页播放 · '+timed.label+'</a>':''):replay(s);
 const replayNote=timed?'<p class="videoTime"><a '+replayAttrs+'>从 '+timed.label+' 看这段回放</a></p>':s.videoUrl?'<p class="videoTime">'+replay(s)+'</p>':'';
 const previous=at>0?body[at-1]:null,next=at>=0?body[at+1]:null;
 const menu=(s.id==='wuliaoshi-005'?Array.from(new Set(body.map(t=>t.group))).map(group=>'<optgroup label="'+esc(group)+'">'+readerMenu(body.filter(t=>t.group===group),s,current)+'</optgroup>').join(''):readerMenu(body,s,current))+(appendices.length?'<optgroup label="节目附录">'+readerMenu(appendices,s,current,true)+'</optgroup>':'');
 return '<article class="read"><div class="readbar"><a href="'+home(s)+'">‹ 本场目录</a><label><span class="sr">主题目录</span><select id="toc">'+menu+'</select></label>'+readingTools(toolReplay+analysisIndices(s).map(d=>'<a data-consult href="'+study(s,d)+'">'+docLabel(s,d)+'</a>').join(''))+'</div><small><a href="'+home(s)+'">'+issueContext(s)+'</a> · 直播对话整理</small><h1>'+title+'</h1>'+(current.marks?'<div class="timeTop">'+(timed?'<a class="playStamp" '+replayAttrs+'>回看 · '+current.videoTime[0]+'</a>':'<time>'+current.videoTime[0]+'</time>')+'<span>第 '+(at+1)+' / '+body.length+' 节</span><a data-consult href="'+study(s,1)+'">直播思路 →</a></div>':'<p class="lead">'+lead+'</p>')+jumpMenu+controls+'<div class="dialogue">'+dialogue(s,n,ios)+'</div>'+replayNote+chapterSources(s.dialogue[current.key])+(insight?'<aside class="insight"><small>阅读旁注</small><p>'+insight+'</p></aside>':'')+'<div class="next"><a class="quiet" href="'+(previous?page(s,s.topics.indexOf(previous)):home(s))+'">← '+(previous?'上一主题':'本场目录')+'</a><a href="'+(next?page(s,s.topics.indexOf(next)):home(s))+'">'+(next?'下一主题 · '+next.title:at<0?'回到本场目录':'读完本场 · 回到本场目录')+'</a></div>'+noteBox(s.id+'@'+s.topics[n].legacy)+pairedReading(s,n)+relatedReading(s,n)+cross(s,n)+'</article>'}
function chapterUrl(pos){return pos.route+(pos.anchor?'/'+pos.anchor:'')}
function chapterSources(data){
 return data.sourceRanges?.length?'<details class="related"><summary>本章转录来源</summary>'+data.sourceRanges.map(([a,b])=>'<p>'+esc(a)+' – '+esc(b)+'</p>').join('')+'</details>':'';
}
function legacyTopic(s,d,i){if(d===0){const pos=chapterPosition(s,i);if(pos)return chapterUrl(pos);let n=s.topics.findIndex(t=>t.sections.includes(i));return n<0?home(s):page(s,n)}return s.headings[d]?.[i]&&d>0?study(s,d)+'/h'+i:home(s)}
function noteInfo(key){if(key.includes('@')){let [id,n]=key.split('@'),s=sessions.find(s=>s.id===id);const pos=chapterPosition(s,+n);if(pos)return [s,pos.title,chapterUrl(pos)];return s?.topics.find(t=>t.legacy===+n)&&[s,s.topics.find(t=>t.legacy===+n).title,home(s)+'/topic/'+s.topics.find(t=>t.legacy===+n).key]}let keys=key.split('/'),s=keys.length===2?sessions.find(s=>s.id===keys[0]):sessions.find(s=>s.id==='2026-11-14'),[d,i]=keys.pop().split('-');return s?.headings[d]?.[i]&&[s,s.headings[d][i],legacyTopic(s,+d,+i)]}
function notebook(){let items=Object.entries(notes).filter(([k])=>noteInfo(k));return '<div class="library"><h1>我的笔记</h1><p><a class="textLink" href="study/index.html#backup">备份与恢复</a></p>'+(items.length?'<button id="export">导出笔记</button>':'<p>阅读时可在各主题末尾记下心得。</p>')+items.map(([k,v])=>{let [s,title,url]=noteInfo(k);return '<section class="entry"><small>'+issueContext(s)+'</small><h3><a href="'+url+'">'+esc(title)+' ↗</a></h3><p>'+esc(v)+'</p></section>'}).join('')+'</div>'}
let generation=0,returnTo='';
async function render(){const ticket=++generation;activeReading=null;let restore=null,tag='全部';let [h,opts='']=location.hash.split('?');const origin=new URLSearchParams(opts).get('from')||'';let parts=h.slice(1).split('/'),s=sessions.find(x=>x.id===parts[1]),key,html;
 returnTo=validOrigin(s,origin)?origin:'';let legacy=h.match(/^#(?:live\/(\d{4}-\d\d-\d\d)\/)?read\/(\d+)\/(\d+)$/);
 if(legacy){let item=sessions.find(x=>x.id===(legacy[1]||'2026-11-14'));if(item){location.replace(legacyTopic(item,+legacy[2],+legacy[3]));return}}
 if(parts[0]==='live'&&parts[2]==='topic'&&(s?.legacyChapters||s?.chapterAliases)){
  const k=/^\d+$/.test(parts[3])?Number(parts[3])-1:parts[3];
  const pos=chapterPosition(s,k,parts[4]);
  if(pos && chapterUrl(pos)!==h){location.replace(chapterUrl(pos)+(opts?'?'+opts:''));return}
 }
 if(parts[0]==='live'&&s){let n=/^\d+$/.test(parts[3]||'')?s.topics.findIndex(t=>t.legacy===Number(parts[3])-1):s.topics.findIndex(t=>t.key===parts[3]);if(parts[2]==='topic'&&s.topics[n]){s.dialogue=await content(s,'dialogue');if(ticket!==generation)return;if(s.id==='wuliaoshi-005'&&parts[4]&&!s.dialogue[s.topics[n].key].pars.some(([id])=>id===parts[4])){const relocated=s.topics.findIndex(t=>s.dialogue[t.key].pars.some(([id])=>id===parts[4]));if(relocated>=0){location.replace(page(s,relocated)+'/'+parts[4]+(opts?'?'+opts:''));return;}}html=reader(s,n);key=s.id+'@'+s.topics[n].legacy;restore=[s,page(s,n),s.topics[n].title,parts[4]]}else if(parts[2]==='study'&&['analysis','investment'].includes(parts[3])&&availableDocs(s).includes(parts[3])){let d=fileKeys.indexOf(parts[3]);const doc=await content(s,fileKeys[d]);if(ticket!==generation)return;html=studyPage(s,d,doc);restore=[s,study(s,d),docLabel(s,d),parts[4]]}else if(parts[2]==='originals'){html='<div class="library"><a class="quiet" href="'+home(s)+'">‹ '+s.title+'</a><h1>原稿下载</h1><small>'+issueContext(s)+' · '+s.hosts+'</small>'+(s.sourceNote?'<p class="sourceNote">'+esc(s.sourceNote)+'</p>':'')+'<div class="downloads">'+docIndices(s).map(d=>original(s,d)).join('')+'</div></div>'}else html=sessionPage(s)}else if(parts[0]==='series'&&Object.hasOwn(seriesInfo,parts[1]))html=seriesPage(parts[1]);else if(parts[0]==='broadcast')html=broadcastPage();else if(parts[0]==='archive')html=archive(parts[1]);else if(parts[0]==='themes'){try{tag=decodeURIComponent(parts[1]||tag)}catch{}html=themes(tag)}else if(parts[0]==='about')html='<article class="read"><h1>关于本站</h1><p>最初为方便自己回看和查找，后来整理成站，与渡友分享。</p><h2>直播听记</h2><p>按场次整理对话，附原稿与已有回放。本场交流分析和投资分析由 AI 生成，未经人工审核。</p><h2>投资悟道</h2><p>分篇目录保留节目原有顺序，也可沿学习地图按问题阅读。地图与导读由 AI 编排，节目原意可对照原视频。</p><h2>访问统计</h2><p>WorkBuddy 站使用 Umami Cloud（美国）统计访问来源、设备、地区、阅读时长及回放点击。统计不包含笔记正文和搜索词。<a href="?analytics=off#about">在此浏览器停用统计</a> · <a href="?analytics=on#about">恢复统计</a></p></article>';else if(parts[0]==='notes')html=notebook();else html=homePage();
 main.innerHTML=html;updateNavigation(parts,s);if(restore&&returnTo){const back=main.querySelector('.readbar a');if(back){back.href=returnTo;back.textContent='‹ 返回刚才的对话'}}document.title=parts[0]?(main.querySelector('h1')?.textContent||'直播档案')+(parts[0]==='live'?' · 直播听记':'')+' · 悟道渡己':'悟道渡己';let toc=document.querySelector('#toc');if(toc)toc.onchange=()=>location.hash=toc.value;let el=document.querySelector('#note');if(el)el.oninput=()=>{if(el.value.trim())notes[key]=el.value;else delete notes[key];try{localStorage.setItem('jb-notes',JSON.stringify(notes));document.querySelector('#save').textContent='已保存在当前浏览器'}catch{document.querySelector('#save').textContent='未能保存，请复制留存'}};
 let exp=document.querySelector('#export');if(exp)exp.onclick=()=>{let txt=Object.entries(notes).filter(([k])=>noteInfo(k)).map(([k,v])=>{let [s,t]=noteInfo(k);return issueContext(s)+' · '+t+'\n'+v}).join('\n\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download='悟道渡己-阅读笔记.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};window.scrollTo(0,0);oldScroll=0;if(restore)setReading(...restore);
 const mode=document.getElementById('paragraphMode');
 if(mode){
  const container=main.querySelector('.dialogue');
  mode.checked=get('jr-paragraph-mode',false)===true;
  container.classList.toggle('withReplay',mode.checked);
  mode.onchange=()=>{
   container.classList.toggle('withReplay',mode.checked);
   try{localStorage.setItem('jr-paragraph-mode',JSON.stringify(mode.checked))}catch{}
  };
 }
 const jump=document.getElementById('jumpResources');if(jump)jump.onclick=()=>main.querySelector('.resources').scrollIntoView();
 if(document.querySelector('#query'))bindSearch(tag);
 const live=parts[0]==='live' && s;
 const kind=live?(key?'dialogue':restore?parts[3]:parts[2]==='originals'?'originals':'index'):
   (['series','broadcast','archive','themes','about','notes'].includes(parts[0])?parts[0]:'home');
 const episode=live?s.id:undefined;
 const topic=key?restore[1].split('/')[3]:undefined;
 window.talklogsView={url:live?'/live/'+episode+'/'+kind:kind==='home'?'/':'/'+kind,
   title:live?s.title+' · '+(docLabel(s,fileKeys.indexOf(kind))||'目录'):kind,
   reading:!!restore,episode,kind,topic};
 window.dispatchEvent(new CustomEvent('talklogs-view',{detail:window.talklogsView}));
}
function safeRender(){const h=location.hash;render().catch(()=>{if(h===location.hash){main.innerHTML='<div class="library"><p>本页内容加载失败。</p><button id="retry">重新加载</button></div>';document.querySelector('#retry').onclick=safeRender}})}
if('scrollRestoration' in history)history.scrollRestoration='manual';window.addEventListener('hashchange',safeRender);safeRender();
