/* Shared by the listening archive and the investment study reader. */
window.StudySearch=(()=>{
  const here=new URL('.',document.currentScript.src);
  const dataUrl=new URL('search-data/',here);
  const cache=new Map();
  const pageSize=24;
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function cached(key,load){
    if(!cache.has(key))cache.set(key,load().catch(err=>{cache.delete(key);throw err}));
    return cache.get(key);
  }
  async function request(path,options){
    const response=await fetch(path,options);
    if(!response.ok)throw Error('HTTP '+response.status);
    return response;
  }
  function metadata(){
    return cached('manifest',async()=>(await request(new URL('manifest.json',dataUrl),{cache:'no-cache'})).json());
  }
  async function fallbackRows(ids){
    const rows=[];
    for(let at=0;at<ids.length;at+=4){
      const next=await Promise.all(ids.slice(at,at+4).map(async id=>{
        const text=await (await request(new URL('text/'+id+'.js',here))).text();
        const parsed=JSON.parse(text.trim().replace(/^window\.studyText\s*=\s*/,'').replace(/;$/,''));
        return [id,parsed.map(pars=>pars.map(([,line])=>line))];
      }));
      rows.push(...next);
    }
    return rows;
  }
  function shard(file,ids){
    return cached(file,async()=>{
      const bytes=new Uint8Array(await (await request(new URL(file,dataUrl))).arrayBuffer());
      if(bytes[0]!==31)return JSON.parse(new TextDecoder().decode(bytes));
      if(typeof DecompressionStream!=='function')return fallbackRows(ids);
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    });
  }
  async function search(raw,onTitles,full=true){
    const q=raw.trim().toLocaleLowerCase();
    const meta=await metadata();
    const entries=new Map(meta.lectures.map(([id,group,title,refs])=>{
      const titleRef=refs.find(r=>r[0].toLocaleLowerCase().includes(q));
      return [id,{id,group,title,refs,titleRef,matches:0,first:null}];
    }));
    const titles=[...entries.values()].filter(x=>x.titleRef);
    if(!full)return {results:titles,failed:0};
    if(onTitles)onTitles(titles);
    const parts=await Promise.allSettled(meta.files.map((file,i)=>
      shard(file,meta.lectures.filter(row=>row[4]===i).map(row=>row[0]))));
    for(const part of parts){
      if(part.status!=='fulfilled')continue;
      for(const [id,variants] of part.value){
        const entry=entries.get(id);
        for(const [v,rows] of variants.entries()){
          for(const [p,line] of rows.entries()){
            const at=line.toLocaleLowerCase().indexOf(q);
            if(at<0)continue;
            entry.matches++;
            if(!entry.first)entry.first={v,p,line,at};
          }
        }
      }
    }
    const results=[...entries.values()].filter(x=>x.titleRef||x.first);
    results.sort((a,b)=>Number(!!b.titleRef)-Number(!!a.titleRef));
    return {results,failed:parts.filter(p=>p.status==='rejected').length};
  }
  function snippet(hit,q){
    const {line,at}=hit;
    const start=Math.max(0,at-20),end=Math.min(line.length,at+q.length+52);
    return (start?'…':'')+escape(line.slice(start,at))+'<mark>'+escape(line.slice(at,at+q.length))+'</mark>'+escape(line.slice(at+q.length,end))+(end<line.length?'…':'');
  }
  function resultCard(item,q){
    const hit=item.first;
    const route='read/g'+item.group+'/'+item.id;
    const local=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/')===here.pathname;
    const base=(local?'':new URL('index.html',here).href)+'#'+route;
    const source=[...new Set(item.refs.map(r=>r[1]))].join('、');
    const title=item.titleRef?.[0]||item.title;
    const headerTarget=item.titleRef?base+'/v'+item.titleRef[2]+'p0':base+'/v'+hit.v+'p'+hit.p;
    return '<section class="courseHit"><small>投资悟道 · '+escape(source)+'</small><strong><a href="'+escape(headerTarget)+'">'+escape(title)+'</a></strong>'+
      (hit?'<a class="courseSnippet" href="'+escape(base+'/v'+hit.v+'p'+hit.p)+'">'+snippet(hit,q)+'</a>':'')+'</section>';
  }
  function display(container,results,q,limit=pageSize,onMore){
    const visible=results.slice(0,limit);
    container.innerHTML='<h2>投资悟道 <small>'+results.length+' 讲</small></h2>'+visible.map(item=>resultCard(item,q)).join('')+
      (results.length>limit?'<button type="button" data-more>再显示 '+Math.min(pageSize,results.length-limit)+' 讲</button>':'');
    const more=container.querySelector('[data-more]');
    if(more)more.onclick=()=>{const next=limit+pageSize;display(container,results,q,next,onMore);onMore?.(next);container.querySelectorAll('.courseHit strong a')[limit]?.focus({preventScroll:true})};
  }
  function bind(input,container){
    let serial=0,timer;
    const saved=history.state?.studySearch;
    input.value=saved?.q||'';
    let limit=saved?.limit||pageSize,full=saved?.full||false;
    function remember(){
      history.replaceState({...history.state,studySearch:{q:input.value,limit,full,y:scrollY}},'');
    }
    container.addEventListener('click',e=>{if(e.target.closest('a'))remember()},true);
    function run(restore=false){
      clearTimeout(timer);
      const q=input.value.trim(),ticket=++serial;
      container.textContent=q?(full?'正在查找正文…':'正在查找讲题…'):'';
      if(!q)return;
      timer=setTimeout(async()=>{
        try{
          const {results,failed}=await search(q,titles=>{
            if(ticket===serial&&container.isConnected&&titles.length){
              display(container,titles,q,limit,n=>{limit=n;remember()});
              container.insertAdjacentHTML('beforeend','<p>正在查找正文…</p>');
            }
          },full);
          if(ticket!==serial||!container.isConnected)return;
          display(container,results,q,limit,n=>{limit=n;remember()});
          if(!results.length&&!failed)container.innerHTML=full?'<p>没有找到匹配内容。</p>':'<p>讲题中没有匹配项，可继续搜全文。</p>';
          if(failed){container.insertAdjacentHTML('beforeend','<p>部分正文未能加载。 <button type="button" data-retry>重试</button></p>');container.querySelector('[data-retry]').onclick=()=>run()}
          if(restore)scrollTo(0,saved?.y||0);
        }catch{
          if(ticket!==serial||!container.isConnected)return;
          container.innerHTML='<p>未能读取讲目。 <button type="button">重试</button></p>';
          container.querySelector('button').onclick=()=>run();
        }
      },180);
    }
    const submit=()=>{if(!input.value.trim())return;full=true;remember();run()};
    document.querySelector('[data-full-search]').onclick=submit;
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()};
    input.oninput=()=>{full=false;limit=pageSize;remember();run()};
    run(true);
  }
  return {search,display,bind};
})();
