// Public metadata queries use only the interests shown in the feed settings.
const suggestedTopics='polygenic adaptation, stabilizing selection, population structure, polygenic scores, GWAS, quantitative genetics, local adaptation, linkage disequilibrium, genomic prediction, population genomics';
const concepts=[
  ['polygenic adaptation','polygenic selection','polygenic response'],
  ['polygenic scores','polygenic score','polygenic risk score','polygenic risk scores','PGS','PRS'],
  ['GWAS','genome wide association','genomewide association'],
  ['stabilizing selection','stabilising selection'],
  ['population structure','population stratification','genetic structure'],
  ['genomic prediction','genomic selection','genomic estimated breeding value'],
  ['linkage disequilibrium','LD mapping'],
  ['population genetics','population genomics','population genomic'],
  ['demographic history','population history','demographic inference'],
  ['local adaptation','locally adapted','adaptive divergence'],
  ['quantitative genetics','quantitative genetic','quantitative trait loci','QTL mapping']
];
const feedText=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const feedTopics=()=>[...new Set((data.interests||suggestedTopics).split(/[,;\n]/).map(feedText).filter(Boolean))];
const feedAliases=t=>concepts.find(group=>group.some(x=>feedText(x)===t))?.map(feedText)||[t];
const feedSince=()=>shiftDay(today(),-29);
const inFeed=date=>date>=feedSince()&&date<=today()&&/^\d{4}-\d\d-\d\d$/.test(date)&&shiftDay(date,0)===date;
const feedID=p=>doiKey(p.doi)||p.url;
function plainText(value){
  const el=document.createElement('textarea');
  el.innerHTML=String(value||'').replace(/<[^>]*>/g,' ');
  return el.value.replace(/\s+/g,' ').trim();
}
function crossrefPaper(item){
  const dates=['published-online','published','published-print'].map(k=>item[k]?.['date-parts']?.[0])
    .filter(x=>x?.length===3).map(parts=>parts.map(n=>String(n).padStart(2,'0')).join('-')).sort();
  return {...citationData(item),published:dates[0],title:plainText(item.title?.[0]),abstract:plainText(item.abstract),source:'Crossref'};
}
function europePaper(item){
  return {title:plainText(item.title),doi:doiKey(item.doi),published:item.firstPublicationDate,abstract:plainText(item.abstractText),
    author:item.authorString||'',journal:item.journalInfo?.journal?.title||item.journalTitle||'',
    url:item.id?'https://europepmc.org/article/'+encodeURIComponent(item.source)+'/'+encodeURIComponent(item.id):'',
    source:'Europe PMC',preprint:item.source==='PPR'};
}
function mergeFeed(rows){
  const byDOI=new Map(),titles=new Map(),papers=[];
  for(const p of rows){
    if(!p.title||!feedID(p)||!inFeed(p.published))continue;
    const title=feedText(p.title);
    const old=byDOI.get(p.doi)||titles.get(title);
    if(old){
      if(p.abstract.length>old.abstract.length)old.abstract=p.abstract;
      if(p.published<old.published)old.published=p.published;
      old.doi||=p.doi;old.url||=p.url;old.journal||=p.journal;
      if(!old.source.includes(p.source))old.source+=' + '+p.source;
      if(old.doi)byDOI.set(old.doi,old);
    }else{
      if(p.doi)byDOI.set(p.doi,p);
      titles.set(title,p);papers.push(p);
    }
  }
  return papers;
}
function feedProfile(){
  const topics=feedTopics().map(label=>({label,terms:feedAliases(label)}));
  const sources=[
    ...activeWorkspaces().map(w=>({label:w.name,text:[w.name,w.goal,w.question,...w.tags].join(' ')})),
    ...data.papers.slice(0,60).map(p=>({label:p.title,text:p.title}))
  ];
  const stop=new Set('with from into across using based effects study research project analysis between their through insights methods reveals human data role genetic genome genomic population populations'.split(' '));
  for(const s of sources)s.words=new Set(feedText(s.text).split(' ').filter(x=>x.length>3&&!stop.has(x)));
  return {topics,sources,ids:new Set(data.papers.map(feedID)),titles:new Set(data.papers.map(p=>feedText(p.title)))};
}
function rankFeed(rows){
  const {topics,sources,ids,titles}=feedProfile();
  const list=[];
  for(const paper of rows){
    if(!inFeed(paper.published)||ids.has(feedID(paper))||titles.has(feedText(paper.title)))continue;
    const title=' '+feedText(paper.title)+' ',abstract=' '+feedText(paper.abstract)+' ';
    const hits=[];
    let score=0;
    for(const {label,terms} of topics){
      const inTitle=terms.find(x=>title.includes(' '+x+' '));
      const match=inTitle||terms.find(x=>abstract.includes(' '+x+' '));
      if(!match)continue;
      hits.push({label,match,where:inTitle?'title':'abstract'});
      score+=inTitle?9:4;
    }
    const words=new Set((title+abstract).split(' '));
    let best;
    for(const source of sources){
      const shared=[...source.words].filter(x=>words.has(x));
      if(shared.length>=2&&(!best||shared.length>best.shared.length))best={source,shared};
    }
    if(!hits.length&&!best)continue;
    if(best)score+=Math.min(6,best.shared.length*1.5);
    const why=hits.slice(0,3).map(h=>h.match+' in '+h.where);
    if(best)why.push('Shares '+best.shared.slice(0,3).join(', ')+' with “'+best.source.label.slice(0,75)+'”');
    const semantic=feed.similarities.get(feedID(paper));
    if(semantic){score+=Math.max(0,semantic.value)*12;if(semantic.value>.4)why.push('Similar meaning to “'+semantic.label.slice(0,75)+'”');}
    const age=Math.round((Date.parse(today())-Date.parse(paper.published))/86400000);
    list.push({...paper,score:score+5*Math.exp(-age/7),hits,why});
  }
  return list.sort((a,b)=>b.score-a.score||b.published.localeCompare(a.published));
}

const feed={enabled:false,rows:[],similarities:new Map(),sort:'For you',filter:'',limit:12,notice:'',stamp:0};
function resetFeed(){
  feed.controller?.abort();feed.worker?.terminate();
  clearInterval(feed.timer);
  Object.assign(feed,{enabled:false,rows:[],similarities:new Map(),worker:null,sort:'For you',filter:'',limit:12,notice:'',stamp:0,loading:false,modelStatus:'',signature:''});
  digestPapers=[];
  for(const id of ['feedView','digestWidget','researchDigestMenu','researchDigestCopy'])byId(id).replaceChildren();
}
function startFeed(){
  resetFeed();feed.enabled=true;
  loadResearchDigest();
  feed.timer=setInterval(()=>{
    if(document.hidden)return;
    if(feed.day!==today()||Date.now()-feed.attempt>3*3600000)loadResearchDigest();
  },60000);
}
function feedCacheKey(){return 'juno-feed-v4-'+(cloudUser?.id||'local');}
function syncFeed(){
  if(!feed.enabled)return;
  const signature=JSON.stringify(feedTopics());
  if(signature!==feed.signature){loadResearchDigest();return;}
  digestPapers=rankFeed(feed.rows);paintFeed();
}
async function loadResearchDigest(force=false){
  if(!feed.enabled)return;
  feed.controller?.abort();feed.worker?.terminate();feed.worker=null;
  feed.similarities.clear();feed.modelStatus='';
  const controller=feed.controller=new AbortController();
  const topics=feedTopics(),signature=JSON.stringify(topics);
  if(signature!==feed.signature){feed.rows=[];feed.stamp=0;feed.filter='';}
  feed.signature=signature;feed.day=today();feed.attempt=Date.now();feed.limit=12;
  const key=feedCacheKey();
  if(!force){
    try{
      const cached=JSON.parse(sessionStorage.getItem(key));
      if(cached?.signature===signature&&Array.isArray(cached.rows)){
        feed.rows=cached.rows.filter(p=>inFeed(p.published));feed.stamp=cached.stamp;
        if(cached.day===today()&&Date.now()-cached.stamp<3*3600000){
          feed.loading=false;feed.notice=cached.notice;feed.attempt=cached.stamp;syncFeed();return;
        }
      }
    }catch{ /* Storage can be disabled. */ }
  }
  feed.loading=true;feed.notice='Searching Crossref and Europe PMC…';syncFeed();
  const since=feedSince(),until=today();
  const jobs=[];
  for(let i=0;i<topics.length;i+=4){
    const terms=topics.slice(i,i+4).flatMap(t=>feedAliases(t));
    const query='('+terms.map(t=>'TITLE_ABS:"'+t+'"').join(' OR ')+') AND FIRST_PDATE:['+since+' TO '+until+']';
    const params=new URLSearchParams({query,format:'json',resultType:'core',pageSize:'45'});
    jobs.push(['Europe PMC','https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+params,
      json=>json.resultList.result.map(europePaper)]);
  }
  for(const topic of topics){
    const params=new URLSearchParams({'query.bibliographic':topic,filter:'from-pub-date:'+since+',until-pub-date:'+until+',type:journal-article',rows:12,select:'DOI,title,abstract,author,container-title,published,published-online,published-print'});
    jobs.push(['Crossref','https://api.crossref.org/works?'+params,json=>json.message.items.map(crossrefPaper)]);
  }
  const collected=[],failed=new Set();
  let success=0;
  async function search(provider){
    for(const [name,url,parse] of jobs.filter(j=>j[0]===provider)){
      if(controller.signal.aborted)return;
      try{
        const res=await fetch(url,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
        if(!res.ok){if(res.status===429||res.status>=500){failed.add(name);break;}throw Error();}
        const rows=parse(await res.json());
        if(controller.signal.aborted)return;
        collected.push(...rows);success++;
        if(!feed.stamp&&collected.length){
          feed.rows=mergeFeed(collected);syncFeed();
        }
      }catch{failed.add(name);break;}
    }
  }
  await Promise.all(['Europe PMC','Crossref'].map(search));
  if(controller.signal.aborted)return;
  feed.loading=false;
  feed.notice=failed.size?'Incomplete results · '+[...failed].join(' and ')+' unavailable.':'';
  if(success){
    feed.rows=mergeFeed(collected);feed.stamp=Date.now();
    try{sessionStorage.setItem(key,JSON.stringify({signature,stamp:feed.stamp,day:feed.day,rows:feed.rows,notice:feed.notice}));}catch{}
  }else feed.notice=feed.rows.length?'Refresh failed · showing cached papers.':'Sources unavailable. Retry the search.';
  syncFeed();
}

function feedLink(p){
  return p.doi?'https://doi.org/'+p.doi:p.url;
}
function isHiddenPaper(p){
  return (data.dismissedPapers||[]).some(record=>record.key===feedID(p));
}
function feedDate(p){
  return p.published===today()?'Today':p.published===shiftDay(today(),-1)?'Yesterday':fmtDate(p.published);
}
function feedPreview(p){
  return `<div class="paper-preview"><div><small>${esc(feedDate(p))} · ${esc(p.journal||p.source)}</small>${external(feedLink(p),p.title)}</div>${button('Save','feedSave',feedID(p))}</div>`;
}
function renderDigestWidget(){
  const target=byId('digestWidget');
  const top=digestPapers.filter(p=>!isHiddenPaper(p)).slice(0,3);
  target.innerHTML=`<div class="panel-heading"><h2>Paper feed</h2>${button('See all →','showFeed')}</div>`+
    (top.map(feedPreview).join('')||empty(feed.notice||'No new matches in the past 30 days.'))+button('Edit interests','interests');
}
function paintFeed(){
  renderDigestWidget();
  const top=digestPapers.filter(p=>!isHiddenPaper(p)).slice(0,5);
  byId('researchDigestCopy').textContent=top[0]?.title||feed.notice||'No new matches · Edit interests';
  byId('researchDigestMenu').innerHTML=`<div class="tools">${button('Open paper feed','showFeed','','quick-add')}${button('Interests','interests')}</div>`+top.map(feedPreview).join('');
  if(currentView!=='feed')return;
  const rows=digestPapers.filter(p=>isHiddenPaper(p)===(feed.sort==='Hidden')&&(!feed.filter||p.hits.some(h=>h.label===feed.filter)));
  if(feed.sort==='Newest')rows.sort((a,b)=>b.published.localeCompare(a.published));
  const controls=['For you','Newest','Hidden'].map(mode=>button(mode,'feedMode',mode,mode===feed.sort?'quick-add':'soft')).join('');
  const header=heading('Paper feed','Last 30 days · '+feedSince()+' to '+today(),
    button('Interests','interests')+button('Refresh','refreshFeed','','quick-add'));
  const last=feed.stamp?' · Updated '+new Date(feed.stamp).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
  const old=byId('feedView');
  const expanded=new Set([...old.querySelectorAll('details[open]')].map(el=>el.dataset.id));
  old.innerHTML=header+`<div class="tools filters">${controls}${field('topic','Filter by topic',feed.filter,[['','All topics'],...feedTopics()],'id="feedTopic"')}
    ${button('Semantic ranking','semanticFeed')}</div>
    <p role="status">${rows.length} papers · Crossref + Europe PMC${esc(last)} ${esc(feed.notice)} ${esc(feed.modelStatus)}</p>
    <div class="feed-list">${rows.slice(0,feed.limit).map(p=>{
      const key=feedID(p);
      const authors=p.author?.length>120?p.author.slice(0,117)+'…':p.author;
      return `<article class="panel feed-card">
        <header><time datetime="${p.published}">${esc(feedDate(p))}</time> ${p.preprint?'<b>Preprint</b>':''} ${esc(p.journal||p.source)}</header>
        <h2>${external(feedLink(p),p.title)}</h2><small>${esc(authors)}</small>
        <p class="feed-reason"><strong>Why this paper</strong> ${esc(p.why.join(' · '))}</p>
        ${p.abstract?`<details data-id="${esc(key)}" ${expanded.has(key)?'open':''}><summary>Abstract</summary><p>${esc(p.abstract)}</p></details>`:'<small>No abstract supplied</small>'}
        <footer class="tools">${button('Save to library','feedSave',key,'quick-add')}${button(isHiddenPaper(p)?'Restore':'Hide','togglePaper',key)}<small>${esc(p.source)}</small></footer>
      </article>`;
    }).join('')||empty(feed.loading?'Looking for papers…':feed.sort==='Hidden'?'No hidden papers.':'No matches. Try another topic or update your interests.')}</div>
    ${rows.length>feed.limit?button('Show more','moreFeed'):''}`;
  byId('feedTopic').onchange=e=>{feed.filter=e.target.value;feed.limit=12;paintFeed();};
  old.querySelector('[data-action=refreshFeed]').disabled=feed.loading;
  old.querySelector('[data-action=semanticFeed]').disabled=feed.loading||!!feed.worker||!rows.length;
}
function editInterests(){
  editRecord('Paper feed interests',field('topics','Topics separated by commas',data.interests||suggestedTopics,'textarea','rows="6" required')+
    '<p>Up to 15 topics. Juno sends these search terms to Crossref and Europe PMC. It compares results with your active workspaces and 60 most recent library entries in this browser.</p>',v=>{
      const topics=v.topics.split(/[,;\n]/).map(feedText).filter(Boolean);
      if(!topics.length||topics.length>15||topics.some(t=>t.length>100))return 'Use 1–15 topics of up to 100 characters each.';
      data.interests=topics.join(', ');feed.filter='';
    });
}
function semanticFeed(){
  if(!confirm('Download the MiniLM language model and runtime to this browser? This can use tens of MB. The model compares the top 60 results with your topics, project descriptions and recent paper titles on this device.'))return;
  const worker=feed.worker=new Worker('feed-model.js',{type:'module'});
  const profile=feedProfile();
  const candidates=digestPapers.filter(p=>!isHiddenPaper(p)).slice(0,60);
  const finish=status=>{
    worker.terminate();
    if(worker!==feed.worker)return;
    feed.worker=null;feed.modelStatus=status;syncFeed();
  };
  worker.onerror=()=>finish('Model unavailable. Using topic matches.');
  worker.onmessage=({data:result})=>{
    if(worker!==feed.worker)return;
    if(result.error)return finish('Model unavailable. Using topic matches.');
    feed.similarities=new Map(result);
    finish('Semantic ranking applied to '+result.length+' papers.');
  };
  feed.modelStatus='Ranking locally…';paintFeed();
  worker.postMessage({references:[{label:feedTopics().join(', '),text:feedTopics().join(', ')},...profile.sources.slice(0,30)],
    candidates:candidates.map(p=>[feedID(p),p.title+'. '+p.abstract.slice(0,900)])});
}
Object.assign(actions,{
  interests:editInterests,semanticFeed,showFeed:()=>openView('feed'),
  feedMode:mode=>{feed.sort=mode;feed.limit=12;paintFeed();},
  moreFeed:()=>{feed.limit+=12;paintFeed();},
  refreshFeed:()=>loadResearchDigest(true),
  feedSave:key=>{
    const paper=digestPapers.find(p=>feedID(p)===key);
    if(paper)editPaper('',paper);
  },
  togglePaper:key=>{
    const paper=digestPapers.find(p=>feedID(p)===key);
    if(!paper)return;
    const hidden=isHiddenPaper(paper);
    data.dismissedPapers=(data.dismissedPapers||[]).filter(r=>r.key!==key&&inFeed(r.published));
    if(!hidden)data.dismissedPapers.push({key,published:paper.published});
    saveData();paintFeed();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(feed.enabled&&!document.hidden&&!feed.loading&&(feed.day!==today()||Date.now()-feed.attempt>10800000))loadResearchDigest();
});
