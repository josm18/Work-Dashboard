let digestPapers=[];
let discovered=[];
const previewLibraries=new Map();
function previewLibrary(name,base,css,scripts) {
  if(!previewLibraries.has(name)) {
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href=base+css;
    document.head.append(style);
    const ready=scripts.reduce((previous,path)=>previous.then(()=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;
      script.onerror=reject;
      script.src=base+path;
      document.head.append(script);
    })),Promise.resolve());
    previewLibraries.set(name,ready);
  }
  return previewLibraries.get(name);
}
async function enhancePreview() {
  const preview=byId('notePreview');
  if(!preview) return;
  const code=preview.querySelectorAll('pre code');
  if(code.length) {
    try {
      await previewLibrary('highlight','https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.11.1/build/',
        'styles/github-dark.min.css',['highlight.min.js']);
      code.forEach(el=>window.hljs.highlightElement(el));
    } catch { /* The escaped code remains readable offline. */ }
  }
  if(preview.textContent.includes('$')) {
    try {
      await previewLibrary('math','https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/',
        'katex.min.css',['katex.min.js','contrib/auto-render.min.js']);
      window.renderMathInElement(preview,{throwOnError:false,delimiters:[
        {left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}
      ]});
    } catch { /* Keep the original TeX when the renderer is unavailable. */ }
  }
}
function discoveryForm() {
  const prefs=data.discovery||{};
  return `<details class="panel"><summary>Find papers on Crossref</summary>
    <form class="filters tools" id="discoveryForm">
    ${field('topic','Keywords',prefs.topic,'search','required')}
    ${field('journal','Journal ISSN (optional)',prefs.journal,'text','placeholder="0737-4038" pattern="[0-9]{4}-[0-9]{3}[0-9Xx]"')}
    ${field('from','Published since',prefs.from||shiftDay(today(),-120),'date','required')}
    ${field('order','Sort by',prefs.order,['Relevance','Newest'])}
    <button class="quick-add">Find papers</button></form>
    <div id="foundPapers" aria-live="polite"></div></details>`;
}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='discoveryForm') return;
  e.preventDefault();
  const form=e.target;
  const options=Object.fromEntries(new FormData(form));
  const target=byId('foundPapers');
  const submit=form.querySelector('button');
  submit.disabled=true;
  target.textContent='Searching Crossref…';
  const params=new URLSearchParams({
    'query.bibliographic':options.topic,filter:'from-pub-date:'+options.from+',type:journal-article',
    rows:'20',sort:options.order==='Newest'?'published':'relevance',order:'desc'
  });
  const path=options.journal?'journals/'+encodeURIComponent(options.journal)+'/':'';
  try {
    const response=await fetch('https://api.crossref.org/'+path+'works?'+params);
    if(!response.ok) throw Error();
    const payload=await response.json();
    if(!target.isConnected) return;
    data.discovery=options;
    saveData();
    discovered=payload.message.items.filter(item=>item.DOI && item.title?.[0]).map(item=>{
      const parts=item.published?.['date-parts']?.[0]||[];
      return {title:item.title[0],doi:item.DOI,author:item.author?.map(a=>a.family||a.name).join(', '),
        journal:item['container-title']?.[0],published:parts.length===3?parts.map(n=>String(n).padStart(2,'0')).join('-'):''};
    });
    target.innerHTML=discovered.map((p,i)=>`<div class="row"><div>${external('https://doi.org/'+p.doi,p.title)}
      <small>${esc(p.journal)} · ${esc(p.published)}</small></div>${button('Save','found',i)}</div>`).join('') || empty('No papers matched.');
  } catch { target.textContent='Crossref is unavailable. Try again or add a paper manually.'; }
  finally { submit.disabled=false; }
});
const currentNote=()=>getWs()?.notes.find(n=>n.id===activeNoteId);
function allNotes() {
  return data.workspaces.flatMap(w=>w.notes.map(note=>({...note,workspace:w})))
    .sort((a,b)=>(b.updatedAt||Date.parse(b.date)||0)-(a.updatedAt||Date.parse(a.date)||0));
}
function noteLink(note) {
  return `<button class="line" data-search-workspace="${esc(note.workspace.id)}" data-search-note="${esc(note.id)}">${esc(note.title)}<small>${esc(note.workspace.name)} · ${esc(note.date)}</small></button>`;
}
function noteTools() {
  setupPageEditor();
  const note=currentNote();
  pageTools();
  const links=allNotes().filter(n=>n.body.includes('[['+note.title+']]'));
  byId('noteEditor').insertAdjacentHTML('beforebegin',`<div class="tools">${button('Export Markdown','markdown')}
    ${button('Versions ('+(note.versions?.length||0)+')','versions')}<small id="draftStatus">Autosave on · Link with [[Note title]]</small></div>`);
  if(links.length) byId('notePreview').insertAdjacentHTML('afterend','<h3>Linked from</h3>'+links.map(noteLink).join(''));
}
function rememberVersion(note) {
  note.versions ||= [];
  note.versions.unshift({title:note.title,body:note.body,time:Date.now()});
  note.versions.length=Math.min(20,note.versions.length);
}
function autosaveNote() {
  if(currentView==='paper')return savePaperNotes();
  const note=currentNote();
  if(!note || !byId('noteEditor')) return;
  if(!byId('noteEditor').dataset.edited || Date.now()-note.updatedAt>60000) rememberVersion(note);
  byId('noteEditor').dataset.edited='true';
  note.title=byId('noteTitle').value || 'Untitled note';
  logWriting(getWs()?.id,note,note.body,byId('noteEditor').value);
  note.body=byId('noteEditor').value;
  note.updatedAt=Date.now();
  note.date=today();
  byId('draftStatus').textContent=saveData()?'Saved on device':'Check storage';
}
function newNote() {
  if(!data.workspaces.length) return openWorkspaceModal();
  editRecord('New note',field('workspace','Workspace',activeWorkspace,workspaceOptions())+
    field('kind','Template','Daily log',['Daily log','Decision','Blank','Literature'])+
    field('title','Title (optional)'),values=>{
      const w=getWs(values.workspace);
      const note={id:uid(),title:values.title||values.kind+' · '+today(),updatedAt:Date.now(),date:today(),references:[],
        body:({'Daily log':'## Work completed\n\n## Observations\n\n## Next steps','Decision':'## Decision\n\n## Evidence\n\n## Alternatives\n\n## Consequences',Literature:noteTemplates.literature.body})[values.kind]||''};
      w.notes.unshift(note);
      logActivity(w,'Created note · '+note.title);
      activeWorkspace=w.id;
      activeNoteId=note.id;
      activeTab='notes';
      openView('detail');
    });
}
function editExperiment(id) {
  if(!data.workspaces.length) return openWorkspaceModal();
  const item=data.experiments.find(r=>r.id===id);
  const r=item||{workspace:activeWorkspace,date:today()};
  const fields=field('title','Experiment',r.title,'text','required')+field('workspace','Workspace',r.workspace,workspaceOptions())+
    field('date','Run date',r.date,'date','required')+field('status','Status',r.status,['Planned','Running','Completed','Failed','Paused'])+
    field('seed','Seed',r.seed)+field('job','HPC job ID',r.job)+field('runtime','Runtime',r.runtime)+
    field('parameters','Parameters and versions',r.parameters,'textarea')+
    field('script','Script or repository',r.script)+field('output','Output directory or figure link',r.output)+
    field('result','Results and conclusions',r.result,'textarea')+field('next','Next action',r.next)+
    field('linkedNote','Related note',r.linkedNote,[['','None'],...allNotes().map(n=>[n.workspace.id+'/'+n.id,n.workspace.name+' · '+n.title])]);
  editRecord(item?'Edit experiment':'New experiment',fields,values=>{
    values.completedAt=values.status==='Completed'?r.completedAt||today():null;
    if(item) Object.assign(item,values);
    else {
      const record={...values,id:uid()};
      data.experiments.unshift(record);
      queueMicrotask(()=>actions.run(record.id));
    }
    logActivity(getWs(values.workspace),values.status+' · '+values.title);
  },item?()=>removeRecord('experiments',item):null);
}
function doiKey(value) {
  return (value||'').trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i,'').toLowerCase();
}
function editPaper(id,source) {
  const item=data.papers.find(p=>p.id===id);
  const p=item||source||{};
  const selected=p.projects || (currentView==='detail'?[activeWorkspace]:[]);
  const fields=field('title','Paper title',p.title,'text','required')+field('doi','DOI or DOI URL',p.doi)+
    field('author','Authors',p.author)+field('journal','Journal',p.journal)+field('published','Publication date',p.published,'date')+
    paperFields(p)+field('url','PDF or library link',p.url,'url')+field('status','Reading status',p.status,['Inbox','To read','Reading','Reviewed'])+
    '<fieldset><legend>Workspaces</legend>'+workspaceOptions().map(([key,name])=>`<label class="choice"><input name="projects" value="${esc(key)}" type="checkbox" ${selected.includes(key)?'checked':''}>${esc(name)}</label>`).join('')+'</fieldset>';
  editRecord(item?'Edit paper':'Save paper',fields,(values,form)=>{
    values.doi=doiKey(values.doi);
    if(values.doi && data.papers.some(other=>other!==item && doiKey(other.doi)===values.doi)) return 'This DOI is already in your library.';
    values.projects=form.getAll('projects');
    values.completedAt=values.status==='Reviewed'?p.completedAt||today():null;
    if(item) Object.assign(item,values);
    else {
      const paper={...values,year:p.year||'',citations:p.citations||[],id:uid(),notes:noteTemplates.literature.body};
      data.papers.unshift(paper);
      if(p.pdfDocument){
        resetReader();reader={id:paper.id,doc:p.pdfDocument,page:1,text:false};
        delete p.pdfDocument;
      }
      queueMicrotask(()=>readPaper(paper.id));
    }
    for(const key of values.projects) logActivity(getWs(key),values.status+' · '+values.title);
    byId('researchDigestMenu').hidden=true;
  },item?()=>removeRecord('papers',item):null);
}
function external(url,label) {
  const safe=safeExternalUrl(url);
  return safe?`<a href="${esc(safe)}" target="_blank" rel="noreferrer">${esc(label)} ↗</a>`:'';
}
function records(kind,w) {
  const papers=kind==='literature';
  const items=papers?data.papers.filter(p=>!w || p.projects.includes(w.id)):data.experiments.filter(r=>w?r.workspace===w.id:getWs(r.workspace));
  const html=items.map(item=>{
    const note=allNotes().find(n=>n.workspace.id+'/'+n.id===item.linkedNote);
    const meta=papers?[item.author,item.journal,item.published||item.year,item.bookmark?'Page '+item.bookmark.page+'/'+item.bookmark.total:'',...item.projects.map(id=>getWs(id)?.name)]:[getWs(item.workspace)?.name,item.date,item.result,item.next];
    const links=papers?external(item.doi?'https://doi.org/'+item.doi:'','DOI')+external(item.url,'Library'):external(item.script,'Script')+external(item.output,'Output');
    return `<article class="row searchable" data-status="${esc(item.status)}" data-search="${esc(JSON.stringify(item).toLowerCase())}">
      <div><small>${esc(item.status)}</small><strong>${papers?button(item.title,'readPaper',item.id,'paper-title'):button(item.title,'run',item.id,'paper-title')}</strong><small>${esc(meta.filter(Boolean).join(' · '))}</small>
      <div class="tools">${papers?button('Open notes','readPaper',item.id):''}${links}</div>${note?noteLink(note):''}${linkButton(papers?'Paper':'Experiment',item)}</div>${button('Edit',papers?'paper':'experiment',item.id)}</article>`;
  }).join('');
  return `<div class="panel">${html||empty(papers?'Save a paper from the digest or add one by hand.':'No experiments recorded yet.')}</div>`;
}
function projectSection(w) {
  if(activeTab==='activity') {
    const rows=data.activity.filter(a=>a.workspace===w.id).map(a=>`<p>${a.date} · ${esc(a.title)}</p>`);
    return rows.join('')||empty('New task completions and research updates will appear here.');
  }
  if(activeTab==='board') {
    return `<button class="quick-add" data-add-task="${w.id}">+ Add task</button>${taskBoard([w])}`;
  }
  const papers=activeTab==='literature';
  return button(papers?'+ Add paper':'+ Experiment',papers?'paper':'experiment','','quick-add')+records(activeTab,w);
}
function renderResearch() {
  const notes=currentView==='notebook';
  const papers=currentView==='literature';
  const view=byId(currentView+'View');
  const [title,subtitle,action,label]=notes?['Notebook','Notes and decisions across workspaces','note','New note']:
    papers?['Literature','Reading queue and annotations','paper','Add paper']:['Experiments','Runs, parameters and results','experiment','New experiment'];
  const query=view.querySelector('[name=query]')?.value||'';
  const status=view.querySelector('[name=status]')?.value||'All';
  const list=notes?'<section class="panel">'+(allNotes().map(n=>`<div class="searchable" data-search="${esc(n.body.toLowerCase())}">${noteLink(n)}</div>`).join('')||empty('No notes yet.'))+'</section>':records(currentView);
  const states=papers?['Inbox','To read','Reading','Reviewed']:['Planned','Running','Completed','Failed','Paused'];
  view.innerHTML=heading(title,subtitle,button('+ '+label,action,'','quick-add'))+
    `<div class="tools filters">${field('query','Search',query,'search') }${notes?'':field('status','Status',status,['All',...states])}</div>
    ${list}<p class="empty" hidden>No matches.</p>`+(papers?discoveryForm():'')+
    (papers?`<h2>Discover</h2><p>Recent papers from the research digest</p>${digestPapers.map((p,i)=>`<div class="row searchable"><div>${external('https://doi.org/'+p.doi,p.title)}<small>${esc(p.journal)} · ${esc(p.author)}</small></div>${button('Save','digest',i)}</div>`).join('')||empty('No digest available right now.') }`:'');
  function filter() {
    const term=view.querySelector('[name=query]').value.trim().toLowerCase();
    const stage=view.querySelector('[name=status]')?.value||'All';
    const rows=[...view.querySelectorAll('.searchable')];
    for(const row of rows) row.hidden=(stage!=='All' && row.dataset.status!==stage) ||
      !(row.textContent.toLowerCase()+' '+(row.dataset.search||'')).includes(term);
    view.querySelector(':scope > .empty').hidden=!rows.length || rows.some(row=>!row.hidden);
  }
  if(papers)libraryTools();
  view.oninput=filter;
  filter();
}
Object.assign(actions,{
  caption:id=>{
    const image=getWs().images.find(item=>item.id===id);
    editRecord('Figure caption',field('caption','Caption and annotations',image.caption,'textarea'),values=>{
      image.caption=values.caption;
    });
  },
  found:index=>editPaper('',discovered[index]),
  readPaper,note:newNote,experiment:editExperiment,paper:id=>editPaper(id),digest:index=>editPaper('',digestPapers[index]),
  markdown:()=>{
    const n=currentNote();
    const refs=n.references?.map(r=>'['+r.title+']('+r.url+')').join('\n')||'';
    downloadFile(new Blob(['# '+n.title+'\n\n'+n.body+'\n\n'+refs],{type:'text/markdown'}),n.title+'.md');
  },
  versions:()=>{
    const note=currentNote();
    if(!note.versions?.length) return toast('Earlier versions appear after editing.');
    const choices=note.versions.map((v,i)=>[String(i),new Date(v.time).toLocaleString()+' · '+v.title]);
    editRecord('Restore note version',field('version','Version','0',choices)+field('preview','Preview',note.versions[0].body,'textarea','readonly'),values=>{
      const version=note.versions[Number(values.version)];
      rememberVersion(note);
      Object.assign(note,{title:version.title,body:version.body,date:today(),updatedAt:Date.now()});
    });
    byId('recordDialog').querySelector('select').onchange=e=>{byId('recordDialog').querySelector('textarea').value=note.versions[e.target.value].body;};
  },
  milestone:index=>{
    const w=getWs();
    const d=w.dates[index];
    d.done=!d.done;
    d.completedAt=d.done?today():null;
    logActivity(w,(d.done?'Reached · ':'Reopened · ')+d.title);
    saveData();
    renderAll();
  }
});
document.addEventListener('input',e=>{ if(e.target.matches('#noteTitle,#noteEditor')) autosaveNote(); });
document.addEventListener('click',e=>{
  const save=e.target.closest('[data-save-paper]');
  if(save) actions.digest(save.dataset.savePaper);
});

let activePaperId=null;
function readPaper(id){
  if(!data.papers.some(p=>p.id===id))return;
  activePaperId=id;
  closeSearchModal();
  byId('researchDigestMenu').hidden=true;
  openView('paper');
}
function savePaperNotes(){
  const paper=data.papers.find(p=>p.id===activePaperId);
  if(!paper)return;
  logWriting(paper.projects[0],paper,paper.notes,byId('noteEditor').value);
  paper.notes=byId('noteEditor').value;
  paper.updatedAt=Date.now();
  byId('draftStatus').textContent=saveData()?'Saved on device':'Check storage';
}
function renderPaper(){
  const paper=data.papers.find(p=>p.id===activePaperId);
  if(!paper)return openView('literature');
  const meta=[paper.author,paper.journal,paper.published||paper.year,...paper.projects.map(id=>getWs(id)?.name)];
  byId('paperView').innerHTML=`<article class="reading-page">
    <div class="tools">${button('← Literature','library')}${button('Edit details','paper',paper.id)}
      ${external(paper.doi?'https://doi.org/'+paper.doi:'','DOI')} ${external(paper.url,'Library')}</div>
    <p class="eyebrow">${esc(paper.status)}</p><h1>${esc(paper.title)}</h1>
    <p class="subheading">${esc(meta.filter(Boolean).join(' · '))}</p>
    <div class="tools"><h2>Reading notes</h2><small id="draftStatus">Autosave on</small>
      <button class="soft" id="previewNote">Preview</button>
      <button class="soft" id="exportPaper">Export Markdown</button></div>
    <textarea id="noteEditor" class="note-editor note-markdown-editor" aria-label="Reading notes"></textarea>
    <article class="note-preview" id="notePreview" hidden></article>
  </article>`;
  byId('noteEditor').value=paper.notes||'';
  setupPageEditor();
  prepareReader(paper);
  byId('exportPaper').onclick=()=>{
    const contents=['# '+paper.title,meta.filter(Boolean).join(' · '),paper.doi,paper.url,paper.notes];
    downloadFile(new Blob([contents.filter(Boolean).join('\n\n')],{type:'text/markdown'}),paper.title+'.md');
  };
}
