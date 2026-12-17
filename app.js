const initialData = {
  theme: 'light',
  weekPlan: {
    '2026-07-27': {morning:'urban', afternoon:'stats'},
    '2026-07-28': {morning:'river', afternoon:'writing'},
    '2026-07-29': {morning:'stats', afternoon:'urban'},
    '2026-07-30': {morning:'writing', afternoon:'sleep'},
    '2026-07-31': {morning:'sleep', afternoon:'river'}
  },
  workspaces: [
    { id:'urban', name:'Urban Heat Mapping', kind:'project', status:'active', accent:'#799b7c', accentInk:'#406044', health:'On track', healthTone:'green', goal:'Mapping neighbourhood-level heat exposure patterns.', deadline:'2026-08-14', phase:'Data analysis', collaborators:'M. Chen · S. Patel', tasks:[{id:'u1',title:'Review sensor data gaps',done:false,due:'Today',focus:true},{id:'u2',title:'Clean July field readings',done:true,due:'24 Jul',focus:false},{id:'u3',title:'Draft methods figure',done:false,due:'30 Jul',focus:false},{id:'u4',title:'Confirm model assumptions',done:true,due:'22 Jul',focus:false},{id:'u5',title:'Prepare supervisor update',done:false,due:'1 Aug',focus:false}], notes:[{id:'un1',title:'Fieldwork log — 24 July',date:'24 JUL 2026',body:'Two sensors from the western route report intermittent readings after 14:00. Cross-check their placement against the shaded street segment before excluding observations.'},{id:'un2',title:'Methods decisions',date:'21 JUL 2026',body:'Use daily maximum apparent temperature as the primary comparison measure. Keep the raw air-temperature plot in the appendix.'}], resources:[{title:'Study protocol',meta:'Google Drive document',url:'#'},{title:'Sensor data directory',meta:'External data folder',url:'#'}], dates:[{date:'2026-07-30',title:'Methods figure draft',type:'Milestone'},{date:'2026-08-14',title:'Supervisor progress review',type:'Deadline'}] },
    { id:'river', name:'River Microplastics', kind:'project', status:'active', accent:'#7697aa', accentInk:'#416576', health:'Needs attention', healthTone:'amber', goal:'Assessing microplastic concentrations along the river corridor.', deadline:'2026-08-03', phase:'Literature review', collaborators:'You · L. Bauer', tasks:[{id:'r1',title:'Finish screening 12 articles',done:false,due:'Today',focus:true},{id:'r2',title:'Add extraction criteria to protocol',done:false,due:'29 Jul',focus:false},{id:'r3',title:'Schedule field-team check-in',done:false,due:'31 Jul',focus:false},{id:'r4',title:'Create citation library',done:true,due:'20 Jul',focus:false}], notes:[{id:'rn1',title:'Literature review — polymer types',date:'25 JUL 2026',body:'Most comparable studies use FTIR confirmation after visual sorting. Need to distinguish the reported sampling mesh size in the extraction table.'}], resources:[{title:'Zotero collection',meta:'Reference library',url:'#'},{title:'Sampling SOP',meta:'Google Drive PDF',url:'#'}], dates:[{date:'2026-08-03',title:'Literature review checkpoint',type:'Deadline'},{date:'2026-08-07',title:'Team check-in',type:'Meeting'}] },
    { id:'sleep', name:'Sleep & Cognition', kind:'project', status:'active', accent:'#a78db3', accentInk:'#675476', health:'On track', healthTone:'green', goal:'Exploring sleep consistency and attention in graduate students.', deadline:'2026-08-22', phase:'Study design', collaborators:'You', tasks:[{id:'s1',title:'Revise participant information sheet',done:false,due:'28 Jul',focus:false},{id:'s2',title:'Outline preregistration',done:false,due:'4 Aug',focus:false},{id:'s3',title:'Review ethics feedback',done:true,due:'23 Jul',focus:false},{id:'s4',title:'Update recruitment estimate',done:true,due:'24 Jul',focus:false}], notes:[{id:'sn1',title:'Ethics feedback',date:'23 JUL 2026',body:'Clarify how withdrawal requests will be handled after pseudonymisation. Include contact details for the study administrator.'}], resources:[{title:'Ethics application',meta:'Google Drive document',url:'#'}], dates:[{date:'2026-08-22',title:'Ethics resubmission',type:'Deadline'}] },
    { id:'archive', name:'Archive Narratives', kind:'project', status:'active', accent:'#b6926f', accentInk:'#76583f', health:'Paused', healthTone:'gray', goal:'A digital archive of oral histories and place.', deadline:'', phase:'Paused', collaborators:'You · P. Weber', tasks:[{id:'a1',title:'Tag interview transcripts',done:true,due:'15 Jul',focus:false},{id:'a2',title:'Sketch archive taxonomy',done:false,due:'When resumed',focus:false}], notes:[{id:'an1',title:'Next steps on return',date:'12 JUL 2026',body:'Begin with a controlled vocabulary for place, period, and narrator. Avoid committing to a public-facing taxonomy before reviewing all transcripts.'}], resources:[{title:'Archive inventory',meta:'Google Drive spreadsheet',url:'#'}], dates:[] },
    { id:'stats', name:'Applied Statistics', kind:'course', status:'active', accent:'#c39750', accentInk:'#805a1a', health:'Needs attention', healthTone:'amber', goal:'Current course · modelling and inference.', deadline:'2026-08-01', phase:'Week 5', collaborators:'Coursework', tasks:[{id:'st1',title:'Complete regression problem set',done:false,due:'Today',focus:true},{id:'st2',title:'Watch Week 5 seminar',done:false,due:'29 Jul',focus:false},{id:'st3',title:'Review residual diagnostics notes',done:true,due:'24 Jul',focus:false},{id:'st4',title:'Start assignment outline',done:false,due:'30 Jul',focus:false}], notes:[{id:'stn1',title:'Week 5 — regression',date:'24 JUL 2026',body:'Check variance inflation factors before interpreting coefficients. Interaction terms require centred predictors for the clearest interpretation.'}], resources:[{title:'Course portal',meta:'External link',url:'#'},{title:'Problem-set notebook',meta:'Google Colab',url:'#'}], dates:[{date:'2026-08-01',title:'Problem set 3 due',type:'Assignment'},{date:'2026-08-10',title:'Course assignment due',type:'Assignment'}] },
    { id:'writing', name:'Scientific Writing', kind:'course', status:'active', accent:'#7e9c91', accentInk:'#41675c', health:'On track', healthTone:'green', goal:'Current course · writing for publication.', deadline:'2026-08-06', phase:'Week 4', collaborators:'Coursework', tasks:[{id:'w1',title:'Annotate two discussion sections',done:false,due:'29 Jul',focus:false},{id:'w2',title:'Submit peer feedback',done:false,due:'2 Aug',focus:false},{id:'w3',title:'Complete abstract exercise',done:true,due:'22 Jul',focus:false}], notes:[{id:'wn1',title:'Discussion section patterns',date:'22 JUL 2026',body:'Strong examples move from the immediate finding to its mechanism, then state the boundary of the claim before drawing out implications.'}], resources:[{title:'Reading list',meta:'Google Drive document',url:'#'}], dates:[{date:'2026-08-06',title:'Peer feedback due',type:'Assignment'}] }
  ]
};

let unreadableLocal=false;
let data = hasCloudConfig() ? normalizeData(structuredClone(initialData)) : loadData();
let activeWorkspace = 'urban';
let currentView = 'home';
let activeTab = 'overview';
let workspaceFilter = 'all';
let taskFilter = 'today';
let activeNoteId = null;
let plannerWeekOffset = 0;
let editingTask = null;

let cloudUser = null;
let cloudEnabled = false;
let cloudSaveTimer = null;
let cloudVersion = null;
let cloudConflict = null;
let researchDigestTimer = null;

// Review this list once per year against the chosen journal-ranking source. The
// feed deliberately stores ISSNs rather than trying to infer a journal's quartile
// from article metadata, which neither Crossref nor OpenAlex provides.
const researchDigestSources = [
  {track:'Evolution & population genomics',issn:'0737-4038'}, // Molecular Biology and Evolution
  {track:'Evolution & population genomics',issn:'0962-1083'}, // Molecular Ecology
  {track:'Evolution & population genomics',issn:'0014-3820'}, // Evolution
  {track:'Evolution & population genomics',issn:'1759-6653'}, // Genome Biology and Evolution
  {track:'Evolution & population genomics',issn:'1088-9051'}, // Genome Research
  {track:'Evolution & population genomics',issn:'1476-4687'}, // Nature
  {track:'Evolution & population genomics',issn:'1095-9203'}, // Science
  {track:'AI',issn:'2522-5839'}, // Nature Machine Intelligence
  {track:'AI',issn:'0004-3702'}, // Artificial Intelligence
  {track:'AI',issn:'1532-4435'}, // Journal of Machine Learning Research
  {track:'AI',issn:'0885-6125'}, // Machine Learning
  {track:'AI',issn:'0162-8828'} // IEEE Transactions on Pattern Analysis and Machine Intelligence
];
const researchDigestCacheKey = 'fieldwork-research-digest-v2';
const researchDigestRefreshMs = 5*60*60*1000;

function parseLegacyTaskDue(value){
  const label=String(value||'').trim(); if(!label || /^(no date|when resumed)$/i.test(label))return '';
  const today=new Date(); if(/^today$/i.test(label))return localDateKey(today); if(/^tomorrow$/i.test(label)){today.setDate(today.getDate()+1);return localDateKey(today);}
  const match=label.match(/^(\d{1,2})\s+([A-Za-z]{3,9})$/); if(!match)return '';
  const parsed=new Date(`${match[1]} ${match[2]} ${today.getFullYear()} 12:00:00`); return Number.isNaN(parsed.getTime())?'':localDateKey(parsed);
}
function normalizeData(candidate){
  const saved = candidate && Array.isArray(candidate.workspaces) ? candidate : structuredClone(initialData);
  if(!['light','dark'].includes(saved.theme)) saved.theme='light';
  saved.workspaces.forEach(workspace => { if(!workspace.status) workspace.status='active'; if(!Array.isArray(workspace.images)) workspace.images=[]; if(!Array.isArray(workspace.tags)) workspace.tags=[]; if(!Array.isArray(workspace.notes)) workspace.notes=[]; if(!Array.isArray(workspace.dates)) workspace.dates=[]; if(!Array.isArray(workspace.resources)) workspace.resources=[]; workspace.notes.forEach(note=>{if(!Array.isArray(note.references))note.references=[];}); (workspace.tasks||[]).forEach(task=>{ if(!task.priority)task.priority='medium'; if(!Array.isArray(task.tags))task.tags=[]; if(!Array.isArray(task.subtasks))task.subtasks=[]; if(!task.description)task.description=''; if(task.dueDate==null)task.dueDate=parseLegacyTaskDue(task.due); task.due=taskDueLabel(task.dueDate); }); });
  for (const key of ['trash','experiments','papers','blocks','activity','registry','edges','sessions']) saved[key] ||= [];
  for (const workspace of saved.workspaces) workspace.tasks ||= [];
  if(!saved.weekPlan) saved.weekPlan=structuredClone(initialData.weekPlan);
  Object.values(saved.weekPlan).forEach(plan => { if(!('morning' in plan)){ plan.morning=plan.workspace||''; plan.afternoon=''; delete plan.workspace;  } });
  return saved;
}
function loadData(){
  try {
    const saved=JSON.parse(localStorage.getItem('fieldwork-data'));
    if(saved && !Array.isArray(saved.workspaces)) throw Error('Invalid local state');
    return normalizeData(saved || structuredClone(initialData));
  } catch { unreadableLocal=true; return normalizeData(structuredClone(initialData)); }
}

function cloudConfig(){ return window.FIELDWORK_SUPABASE || {}; }
function hasCloudConfig(){ const config=cloudConfig(); return Boolean(window.junoProvider || config.url && config.publishableKey); }
function setAppAccess(granted, message=''){
  document.getElementById('appShell').classList.toggle('locked',!granted);
  document.getElementById('authGate').hidden=granted;
  if(message) document.getElementById('authStatus').textContent=message;
}
function setSyncStatus(label, color='#70a46f'){ const status=document.getElementById('syncStatus'); if(!status)return; status.title=label; status.querySelector('span:last-child').textContent=label; status.querySelector('.status-dot').style.background=color; }
function updateProfile(){
  const name=document.getElementById('profileName'); const initial=document.getElementById('profileInitial'); const signOut=document.getElementById('signOutButton');
  if(cloudUser){ const display=cloudUser.user_metadata?.full_name || cloudUser.email || 'Signed in'; name.textContent=display; initial.textContent=display.trim().charAt(0).toUpperCase(); signOut.hidden=false; return; }
  signOut.hidden=true;
  name.textContent=hasCloudConfig()?'Sign in with Google':'Connect cloud'; initial.textContent='A';
}

function openCloudConflict(){ document.getElementById('cloudConflictBackdrop').hidden=false; }
function closeCloudConflict(){ document.getElementById('cloudConflictBackdrop').hidden=true; }
function downloadConflictBackup(){ if(!cloudConflict)return; const blob=new Blob([JSON.stringify({format:'fieldwork-conflict-backup',exportedAt:new Date().toISOString(),data:cloudConflict.data},null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=`fieldwork-conflict-${localDateKey(new Date())}.json`; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),0); toast('Local conflict backup downloaded'); }

async function uploadResearchImage(file){
  if(!cloudEnabled || !cloudUser) throw new Error('Sign in before uploading research images.');
  if(!file.type.startsWith('image/')) throw new Error('Only image files can be uploaded.');
  const extension=file.name.split('.').pop() || 'png'; const path=`${cloudUser.id}/${crypto.randomUUID()}.${extension}`;
  await provider.upload(path,file);

  return path;
}
async function uploadImageToWorkspace(file){
  if(!cloudEnabled || !cloudUser){ toast('Sign in to upload private research images.'); return; }
  const workspace=getWs(); if(!workspace)return;
  try {
    toast('Uploading image…');
    const path=await uploadResearchImage(file);
    if(!data.workspaces.includes(workspace)) return;
    workspace.images.unshift({id:crypto.randomUUID(),path,name:file.name,uploadedAt:new Date().toISOString()});
    saveData(); renderDetail(); toast('Image uploaded privately');
  } catch(error) { console.error('Image upload failed:',error); toast(error.message || 'Image upload failed.'); }
}
async function hydrateResearchImages(workspace){
  const gallery=document.getElementById('imageGallery'); if(!gallery || getWs()?.id!==workspace.id)return;
  if(!workspace.images?.length){ gallery.innerHTML='<p class="image-empty">No images attached to this workspace yet.</p>'; return; }
  if(!cloudEnabled || !provider){ gallery.innerHTML='<p class="image-empty">Sign in to load private research images.</p>'; return; }
  gallery.innerHTML='<p class="image-empty">Loading private images…</p>';
  const signed=await Promise.all(workspace.images.map(async image=>({image,url:await provider.imageURL(image.path).catch(()=>null)})));
  if(getWs()?.id!==workspace.id || activeTab!=='notes')return;
  gallery.innerHTML=signed.map(({image,url})=>url?`<figure class="research-image"><img src="${esc(url)}" alt="${escapeHtml(image.name)}"/><button class="delete-image" data-delete-image="${image.id}" aria-label="Delete ${escapeHtml(image.name)}">×</button><figcaption>${esc(image.caption||image.name)}${button('Caption','caption',image.id,'small-link')}</figcaption></figure>`:'<p class="image-empty">An image could not be loaded.</p>').join('');
}
function deleteResearchImage(id) {
  removeRecord('images',getWs().images.find(item=>item.id===id),getWs());
}

function getWs(id=activeWorkspace){ return data.workspaces.find(w=>w.id===id); }
function activeWorkspaces(){ return data.workspaces.filter(w=>w.status!=='completed'); }
function allTasks(){ return activeWorkspaces().flatMap(w=>w.tasks.map(t=>({...t, workspace:w}))); }
function progress(w){ return w.tasks.length ? Math.round(w.tasks.filter(t=>t.done).length / w.tasks.length * 100) : 0; }
function fmtDate(value){ if(!value) return 'No deadline'; const d=new Date(`${value}T12:00:00`); return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}); }
function taskDueLabel(value){ if(!value)return 'No date'; const today=localDateKey(new Date()); if(value===today)return 'Today'; const tomorrow=new Date(); tomorrow.setDate(tomorrow.getDate()+1); if(value===localDateKey(tomorrow))return 'Tomorrow'; return fmtDate(value); }
function taskDateState(task){ if(task.done)return 'completed'; if(!task.dueDate)return 'no-date'; const today=localDateKey(new Date()); return task.dueDate<today?'overdue':task.dueDate===today?'today':'upcoming'; }
function workspaceState(w){ return w.status==='completed'?'finished':w.health==='Needs attention'?'needs_attention':w.health==='Paused'?'paused':'on_track'; }
function workspaceStateLabel(w){ if(needsAttention(w))return "Needs attention"; return ({on_track:'On track',needs_attention:'Needs attention',paused:'Paused',finished:'Finished'})[workspaceState(w)]; }
function setWorkspaceState(w,state){
  if(state==='finished'){ w.status='completed'; w.health='Finished'; w.healthTone='gray'; w.completedAt=w.completedAt || new Date().toISOString().slice(0,10); return; }
  w.status='active'; delete w.completedAt;
  if(state==='needs_attention'){ w.health='Needs attention'; w.healthTone='amber'; }
  else if(state==='paused'){ w.health='Paused'; w.healthTone='gray'; }
  else { w.health='On track'; w.healthTone='green'; }
}
function accentTextColor(hex){ const clean=(hex || '#799b7c').replace('#',''); const r=parseInt(clean.slice(0,2),16)||0; const g=parseInt(clean.slice(2,4),16)||0; const b=parseInt(clean.slice(4,6),16)||0; return ((r*299+g*587+b*114)/1000)>155?'#3e5742':'#eef4ed'; }
function nextWorkspaceDeadline(workspace) {
  return deadlines([workspace])[0];
}
function daysUntil(value){ return Math.round((new Date(value+'T12:00:00')-new Date(today()+'T12:00:00'))/86400000); }

function plannerMonday(){ const date=new Date(); date.setHours(12,0,0,0); date.setDate(date.getDate()-((date.getDay()+6)%7)+(plannerWeekOffset*7)); return date; }
function plannerDates(){ const monday=plannerMonday(); return Array.from({length:5},(_,index)=>{ const day=new Date(monday); day.setDate(monday.getDate()+index); return {date:localDateKey(day),day}; }); }
function healthStyle(w){ const tones={green:['var(--sage)','var(--sage-ink)'],amber:['var(--amber)','var(--amber-ink)'],gray:['var(--neutral)','var(--neutral-ink)'],coral:['var(--coral)','var(--coral-ink)']}; const [bg,ink]=tones[w.status==='completed'?'gray':needsAttention(w)?'amber':w.healthTone]||tones.green; return `--health:${bg};--health-ink:${ink};`; }
function titleCase(v){ return v[0].toUpperCase()+v.slice(1); }

function renderSidebar(){
  document.getElementById('workspaceNav').innerHTML=activeWorkspaces().map(w=>`<button class="workspace-link ${activeWorkspace===w.id && currentView==='detail'?'active':''}" data-open-workspace="${w.id}" title="${esc(w.name)}" aria-label="${esc(w.name)}" style="--dot:${w.accent}"><span class="ws-icon" aria-hidden="true">${esc(workspaceIcon(w))}</span><span>${escapeHtml(w.name)}</span></button>`).join('');
  document.getElementById('taskWorkspace').innerHTML=activeWorkspaces().map(w=>`<option value="${w.id}">${escapeHtml(w.name)}</option>`).join('');
}
function renderFocus(){
  const focus=allTasks().filter(t=>t.focus && (!t.done || t.completedAt===today())).sort((a,b)=>Number(a.done)-Number(b.done));
  document.getElementById('focusList').innerHTML=focus.length?focus.map(t=>taskHtml(t,t.workspace,true)).join(''):'<p class="portfolio-empty">No focus tasks yet. Choose one small thing to begin.</p>';
  document.getElementById('focusCount').textContent=`${focus.filter(t=>t.done).length} of ${focus.length}`;
}
function taskHtml(t,w,showWs=false,allowManage=false){const subtaskText=t.subtasks?.length?`<span class="task-subtask-count">${t.subtasks.filter(item=>item.done).length}/${t.subtasks.length} subtasks</span>`:'';return `<div class="task-item ${t.done?'done':''}"><label class="task-select"><input class="check" type="checkbox" data-task="${t.id}" data-workspace="${w.id}" ${t.done?'checked':''}/><span class="task-copy"><span class="task-title">${escapeHtml(t.title)}${t.priority&&t.priority!=='medium'?`<em class="task-priority">${t.priority.toUpperCase()}</em>`:''}</span><span class="task-meta">${showWs?`<b>${escapeHtml(w.name)}</b> · `:''}${escapeHtml(taskDueLabel(t.dueDate))}</span>${subtaskText}</span></label>${allowManage?`<button class="edit-task" data-edit-task="${t.id}" data-task-workspace="${w.id}">Edit</button><button class="delete-task" data-delete-task="${t.id}" data-task-workspace="${w.id}">Delete</button>`:''}</div>`;}

function cardHtml(w){ const pct=progress(w); const next=nextWorkspaceDeadline(w); return `<article class="workspace-card" data-open-workspace="${w.id}" style="--accent:${w.accent};${healthStyle(w)}"><div class="card-top"><span class="type-label">${w.kind.toUpperCase()}</span><span class="health">${workspaceStateLabel(w)}</span></div><h3>${w.icon?esc(w.icon)+" ":""}${escapeHtml(w.name)}</h3><p class="card-goal">${escapeHtml(w.goal)}</p><div class="card-bottom"><div class="progress-text"><span>PROGRESS</span><span>${pct}%</span></div><div class="progress-track"><div class="progress-bar" style="width:${pct}%"></div></div><div class="card-date">${next?`Next: <strong>${fmtDate(next.date)}</strong> · ${escapeHtml(next.title)}`:'No active deadline'}</div></div></article>`; }
function renderCards(){ const active=activeWorkspaces(); document.getElementById('workspaceGrid').innerHTML=active.map(cardHtml).join(''); document.getElementById('activeWorkspaceTitle').textContent=`${active.length} active workspace${active.length===1?'':'s'}`; }

function renderTaskOverview(){
  const all=allTasks(); const filtered=all.filter(task=>taskFilter==='all'?!task.done:taskDateState(task)===taskFilter).sort((a,b)=>{
    if(taskFilter==='upcoming'||taskFilter==='overdue'||taskFilter==='today')return (a.dueDate||'9999').localeCompare(b.dueDate||'9999'); return Number(a.done)-Number(b.done);
  });
  const labels={today:'due today',upcoming:'upcoming',overdue:'overdue','no-date':'without dates',completed:'completed',all:'open'};
  document.getElementById('taskOverviewSummary').textContent=`${filtered.length} task${filtered.length===1?'':'s'} ${labels[taskFilter]}.`;
  document.getElementById('taskOverviewList').innerHTML=filtered.length?filtered.map(taskHtmlForOverview).join(''):`<p class="portfolio-empty">No ${labels[taskFilter]} tasks.</p>`;
  document.querySelectorAll('[data-task-filter]').forEach(button=>button.classList.toggle('active',button.dataset.taskFilter===taskFilter));
}
function taskHtmlForOverview(task){ return taskHtml(task,task.workspace,true,true); }
function digestCycleKey(){ return String(Math.floor(Date.now()/researchDigestRefreshMs)); }
function digestRandom(seed){ let value=0; for(const char of seed)value=(value*31+char.charCodeAt(0))>>>0; return ()=>{value=(value*1664525+1013904223)>>>0;return value/4294967296;}; }
function selectDigestPapers(papers){
  const random=digestRandom(digestCycleKey()); const unique=[...new Map(papers.filter(item=>item.title&&item.doi).map(item=>[item.doi,item])).values()];
  const pick=(items,count)=>[...items].sort(()=>random()-.5).slice(0,count);
  const evolution=pick(unique.filter(item=>item.track==='Evolution & population genomics'),5);
  const ai=pick(unique.filter(item=>item.track==='AI'),5);
  return [...evolution,...ai].sort(()=>random()-.5);
}
function selectDigestSources(){ const random=digestRandom(`${digestCycleKey()}-sources`); const select=track=>researchDigestSources.filter(source=>source.track===track).sort(()=>random()-.5).slice(0,2); return [...select('Evolution & population genomics'),...select('AI')]; }
function showDigestHeadline(papers,index=0){ const copy=document.getElementById('researchDigestCopy'); const paper=papers[index]; if(!copy||!paper)return; copy.textContent=`${paper.title} — ${paper.author} · ${paper.journal}`; copy.classList.remove('cycling'); void copy.offsetWidth; copy.classList.add('cycling'); }
function renderResearchDigest(papers, status=''){
  digestPapers=rankDigest(papers || []); papers=digestPapers; renderDigestWidget();
  if(currentView==='literature' && !document.querySelector('#literatureView details[open],#comparison table')) renderResearch();
  const copy=document.getElementById('researchDigestCopy'); const menu=document.getElementById('researchDigestMenu'); if(!copy||!menu)return;
  clearInterval(researchDigestTimer); if(!papers?.length){ copy.textContent=status || 'Research digest unavailable'; menu.innerHTML=`<p class="digest-feed-note">${escapeHtml(status || 'We could not load recent papers. Please try again later.')}</p>`; return; }
  showDigestHeadline(papers); let index=0; researchDigestTimer=setInterval(()=>{index=(index+1)%papers.length;showDigestHeadline(papers,index);},7000);
  menu.innerHTML=`<p class="digest-menu-heading">RECENT PAPERS · EVOLUTION, POPULATION GENOMICS & AI</p>${papers.map((paper,index)=>`<button class="save-paper" data-save-paper="${index}">Save</button><a class="digest-paper" href="https://doi.org/${encodeURIComponent(paper.doi)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(paper.title)}</strong><span>${escapeHtml(paper.author)} · ${escapeHtml(paper.journal)}</span></a>`).join('')}<p class="digest-feed-note">A rotating selection of ten papers, refreshed every five hours, from the dashboard’s curated Q1 source list. Journal rankings should be reviewed annually.</p>`;
}
function readDigestCache(){ try { const cached=JSON.parse(localStorage.getItem(researchDigestCacheKey)); return cached?.cachedAt&&Date.now()-cached.cachedAt<researchDigestRefreshMs&&Array.isArray(cached.papers)?cached:null; } catch { return null; } }
async function loadResearchDigest(){
  const cached=readDigestCache(); if(cached){ renderResearchDigest(cached.papers); return; }
  const since=new Date(); since.setDate(since.getDate()-120); const from=localDateKey(since);
  try {
    const responses=await Promise.allSettled(selectDigestSources().map(async source=>{
      const url=`https://api.crossref.org/journals/${source.issn}/works?filter=from-pub-date:${from},type:journal-article&select=DOI,title,author,container-title&rows=12&sort=published&order=desc`;
      const response=await fetch(url,{headers:{Accept:'application/json'}}); if(!response.ok)throw new Error('Metadata request failed'); const payload=await response.json();
      return (payload.message?.items||[]).map(item=>({track:source.track,doi:item.DOI,title:item.title?.[0]?.trim(),author:item.author?.[0]?.family?.trim() || 'Unknown author',journal:item['container-title']?.[0]?.trim() || 'Journal'}));
    }));
    const papers=selectDigestPapers(responses.filter(result=>result.status==='fulfilled').flatMap(result=>result.value)); if(!papers.length)throw new Error('No recent articles found');
    localStorage.setItem(researchDigestCacheKey,JSON.stringify({cachedAt:Date.now(),papers})); renderResearchDigest(papers);
  } catch(error) { console.warn('Research digest unavailable:',error); renderResearchDigest([], 'Recent-paper metadata is unavailable right now.'); }
}
function renderHome() { renderFocus(); renderCards(); renderDesk(); }
function renderPortfolio(){ const list=data.workspaces.filter(w=>{ if(workspaceFilter==='completed') return w.status==='completed'; if(w.status==='completed') return false; if(workspaceFilter==='all') return true; return workspaceFilter==='attention'?needsAttention(w):w.kind===workspaceFilter; }); document.getElementById('portfolioList').innerHTML=list.length?list.map(w=>{const pct=progress(w);const next=nextWorkspaceDeadline(w);return `<article class="portfolio-row" data-open-workspace="${w.id}" style="--accent:${w.accent};${healthStyle(w)}"><div class="portfolio-title"><span class="portfolio-dot"></span><div><h3>${w.icon?esc(w.icon)+" ":""}${escapeHtml(w.name)}</h3><p>${titleCase(w.kind)} · ${escapeHtml(w.phase)}</p></div></div><span class="health">${workspaceStateLabel(w)}</span><div class="row-progress"><div class="progress-text"><span>PROGRESS</span><span>${pct}%</span></div><div class="progress-track"><div class="progress-bar" style="width:${pct}%;background:${w.accent}"></div></div></div><div class="row-date">${next?`Next deadline<br><strong>${fmtDate(next.date)}</strong>`:w.status==='completed'?`Finished<br><strong>${fmtDate(w.completedAt)}</strong>`:'<strong>No deadline</strong>'}</div><span class="row-arrow">›</span></article>`}).join(''):`<p class="portfolio-empty">${workspaceFilter==='completed'?'No completed workspaces yet.':'Nothing in this view.'}</p>`;
}
function renderWeekPlanner(){
  if(!byId("weekPlanner")) return;
  const week=plannerDates();
  const active=activeWorkspaces();
  const plans=week.map(({date,day})=>({date,day,plan:data.weekPlan[date]||{morning:'',afternoon:''}}));
  const options=(plan,field)=>[`<option value="">—</option>`,...active.map(w=>`<option value="${w.id}" ${plan[field]===w.id?'selected':''}>${escapeHtml(w.name)}</option>`)].join('');
  const dayHeader=`<div class="mini-plan week-days"><span></span>${plans.map(({day})=>`<span>${day.toLocaleDateString('en-GB',{weekday:'short'}).toUpperCase()}<b>${day.getDate()}</b></span>`).join('')}</div>`;
  const row=(field,label)=>`<div class="mini-plan"><time>${label.toUpperCase()}</time>${plans.map(({date,plan})=>`<select aria-label="${label} workspace for ${date}" data-plan-date="${date}" data-plan-field="${field}">${options(plan,field)}</select>`).join('')}</div>`;
  document.getElementById('weekPlanner').innerHTML=dayHeader+row('morning','Morning')+row('afternoon','Afternoon');
  const start=plans[0].day; const end=plans[plans.length-1].day;
  document.getElementById('weekRange').textContent=`${start.toLocaleDateString('en-GB',{day:'numeric',month:'short'})} – ${end.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}`;
}

const noteTemplates={
  literature:{label:'Literature note',body:'# Citation\n\n## Research question\n\n## Methods\n\n## Key findings\n\n## Limitations\n\n## How this changes my project\n'},
  meeting:{label:'Meeting note',body:'# Meeting\n\n**Date:** \n**People:** \n\n## Decisions\n\n## Actions\n\n## Open questions\n'},
  field:{label:'Field log',body:'# Field log\n\n**Date / location:** \n**Conditions:** \n\n## Observations\n\n## Deviations from protocol\n\n## Follow-up\n'}
};
function safeExternalUrl(value=''){ try { const url=new URL(value); return ['http:','https:'].includes(url.protocol)?url.href:''; } catch { return ''; } }
function inlineMarkdown(value){ return escapeHtml(value).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,label,url)=>{const href=safeExternalUrl(url);return href?`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`:label;}); }
function renderMarkdown(value=''){
  if(value.includes('```')) {
    return value.split('```').map((part,i)=>{
      if(i%2===0) return renderMarkdown(part);
      const [language,...code]=part.split('\n');
      return '<pre><code class="language-'+escapeHtml(language.trim().replace(/[^a-z0-9-]/gi,''))+'">'+escapeHtml(code.join('\n'))+'</code></pre>';
    }).join('');
  }
  if(/^\|.*\|[ \t]*$/m.test(value)){
    const parts=value.split(/(^\|[^\n]*\|[ \t]*(?:\n\|[^\n]*\|[ \t]*)*)/m);
    return parts.map((part,i)=>!part.trim()?'':i%2?markdownTable(part):renderMarkdown(part)).join('');
  }
  let html='',list='';
  function switchList(next){
    if(next===list)return;
    if(list)html+='</'+list+'>';
    list=next;
    if(list)html+='<'+list+'>';
  }
  for(const line of String(value).split('\n')){
    if(line==='---'){switchList('');html+='<hr>';continue;}
    const image=line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s]+)\)$/);
    if(image&&safeExternalUrl(image[2])){switchList('');html+='<img loading="lazy" referrerpolicy="no-referrer" alt="'+esc(image[1])+'" src="'+esc(image[2])+'">';continue;}
    const {type,text,prefix}=parsePageLine(line);
    const body=inlineMarkdown(text);
    switchList(type==='number'?'ol':type==='bullet'?'ul':'');
    if(list)html+='<li>'+body+'</li>';
    else if(type==='check')html+='<p><input type="checkbox" disabled '+(/x/i.test(prefix)?'checked':'')+'> '+body+'</p>';
    else if(type==='callout')html+='<aside class="page-callout">'+body+'</aside>';
    else if(type.startsWith('h'))html+='<'+type+'>'+body+'</'+type+'>';
    else if(line.trim())html+='<p>'+body+'</p>';
  }
  switchList('');
  html=html.replace(/\[\[([^<>\]]+)\]\]/g,(raw,title)=>{
    const note=allNotes().find(n=>escapeHtml(n.title)===title);
    return note?noteLink(note):raw;
  });
  return html || '<p class="portfolio-empty">Nothing written yet.</p>';
}
function noteReferencesHtml(note){ const references=note.references||[]; return `<section class="note-references"><p class="eyebrow">LINKED REFERENCES</p><div class="reference-list">${references.length?references.map((reference,index)=>{const href=safeExternalUrl(reference.url);return `<div class="reference-item"><div><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(reference.title)}</a>${reference.meta?`<p>${escapeHtml(reference.meta)}</p>`:''}</div><button class="delete-row" data-delete-reference="${index}">Remove</button></div>`;}).join(''):'<p class="portfolio-empty">Link a DOI, publisher page, or related source.</p>'}</div><form class="reference-form" id="referenceForm"><input id="referenceTitle" maxlength="180" required placeholder="Reference title" /><input id="referenceUrl" type="url" required placeholder="DOI or source URL" /><input id="referenceMeta" maxlength="140" placeholder="Authors, journal, year (optional)" /><button class="archive-button" type="submit">Add reference</button></form></section>`; }
function heroHtml(w){const next=nextWorkspaceDeadline(w);return `<p class="project-kind">${w.kind.toUpperCase()} · ${escapeHtml(w.phase)}</p><div class="project-title-line"><h1>${w.icon?esc(w.icon)+" ":""}${escapeHtml(w.name)}</h1><span class="health" style="${healthStyle(w)}">${workspaceStateLabel(w)}</span></div><p>${escapeHtml(w.goal)}</p><div class="hero-meta"><span class="meta-chip">${progress(w)}% task progress</span>${next?`<span class="meta-chip">Next: ${fmtDate(next.date)} · ${escapeHtml(next.title)}</span>`:''}<span class="meta-chip">${escapeHtml(w.collaborators)}</span>${w.tags.map(tag=>`<span class="tag-chip">#${escapeHtml(tag)}</span>`).join('')}</div>`;}
function renderDetail(){ const w=getWs(); if(!w)return; document.getElementById('projectHero').innerHTML=heroHtml(w); document.getElementById('detailActions').innerHTML=`<button class="archive-button edit-workspace-button" id="editWorkspaceButton">Edit workspace</button><button class="archive-button ${w.status==='completed'?'restore-button':''}" id="toggleWorkspaceStatus">${w.status==='completed'?'Restore to active':'Mark as complete'}</button><button class="archive-button delete-workspace-button" id="deleteWorkspaceButton">Delete workspace</button>`; document.querySelectorAll('.detail-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===activeTab)); let content='';
  if(activeTab==='overview') { const next=nextWorkspaceDeadline(w); content=`<div class="detail-layout"><div><section class="detail-section"><p class="eyebrow">WHAT'S NEXT</p><h2>Tasks</h2><div class="task-list">${w.tasks.map(t=>taskHtml(t,w,false,true)).join('')}</div><button class="add-inline" data-add-task="${w.id}">+ Add task</button></section><section class="detail-section"><p class="eyebrow">RECENT NOTES</p><h2>Research trail</h2><div class="note-list">${w.notes.slice(0,2).map(n=>noteCard(n)).join('')}</div></section></div><aside class="detail-side"><section class="panel"><p class="eyebrow">CURRENT PHASE</p><h3>${escapeHtml(w.phase)}</h3><p>${esc(w.question||w.goal)}</p></section><section class="panel"><p class="eyebrow">NEXT ACTION</p><p>${esc(w.nextAction || w.tasks.find(t=>!t.done)?.title || "No action set")}</p><h3>${w.tasks.filter(t=>!t.done).length} open tasks</h3><p>${next?`Next deadline: ${fmtDate(next.date)} · ${escapeHtml(next.title)}`:'There is no scheduled deadline.'}</p></section></aside></div>`; }
  if(activeTab==='notes') { const note=w.notes.find(item=>item.id===activeNoteId) || w.notes[0]; if(note)activeNoteId=note.id; content=`<div class="notes-layout">${note?`<div class="note-toolbar"><div><p class="eyebrow">NOTE PAGE</p><input class="note-editor-title" id="noteTitle" value="${escapeHtml(note.title)}" aria-label="Note title" /></div><div class="note-actions"><button class="delete-text-button" id="deleteNote">Delete</button><button id="previewNote">Preview</button><button id="saveNote">Save note</button></div></div><div class="note-template-bar"><label>Template<select id="noteTemplate"><option value="">Choose a template…</option>${Object.entries(noteTemplates).map(([id,template])=>`<option value="${id}">${template.label}</option>`).join('')}</select></label><button class="archive-button" id="applyNoteTemplate">Apply template</button><span>Use + to insert a block or / on an empty line to choose its type.</span></div><textarea class="note-editor note-markdown-editor" id="noteEditor" placeholder="Start writing a research note…">${escapeHtml(note.body)}</textarea><article class="note-preview" id="notePreview" hidden>${renderMarkdown(note.body)}</article>${noteReferencesHtml(note)}`:'<p class="portfolio-empty">Create a note to start documenting this workspace.</p>'}<section class="image-section"><div class="image-section-heading"><p class="eyebrow">RESEARCH IMAGES</p><button class="upload-image-button" id="uploadImageButton">+ Upload image</button></div><div class="image-gallery" id="imageGallery"></div></section><section class="detail-section" style="margin-top:31px"><p class="eyebrow">NOTE PAGES</p><div class="note-list">${w.notes.map(noteCard).join('')}</div><button class="add-inline" id="newNote">+ New note page</button></section></div>`; }
  if(activeTab==='timeline') content=`<div class="timeline-detail">${w.dates.length?w.dates.sort((a,b)=>a.date.localeCompare(b.date)).map((d,index)=>`<article class="calendar-event timeline-entry" style="--accent:${w.accent}"><time class="event-date">${fmtDate(d.date).toUpperCase()}</time><span class="event-dot"></span><div class="event-copy"><h3>${escapeHtml(d.title)}</h3><p>${escapeHtml(d.type)} · ${escapeHtml(w.name)}</p></div>${button(d.done?"Reopen":"Reached","milestone",index)}<button class="delete-row" data-delete-date="${index}">Delete</button></article>`).join(''):'<p class="portfolio-empty">No milestones or deadlines recorded yet.</p>'}<button class="add-inline" id="addDate">+ Add key date</button></div>`;
  if(activeTab==='resources') content=`<div class="resources-list"><p class="eyebrow">LINKED MATERIAL</p><h2 style="font-family:var(--serif);font-weight:500;font-size:29px;margin:0 0 13px">Resources</h2>${w.resources.length?w.resources.map((r,index)=>`<div class="resource-item"><span class="resource-icon">↗</span><div><a href="${escapeHtml(safeExternalUrl(r.url))}" target="_blank" rel="noreferrer">${escapeHtml(r.title)}</a><p>${escapeHtml(r.meta)}</p></div><button class="delete-row" data-delete-resource="${index}">Delete</button></div>`).join(''):'<p class="portfolio-empty">No resource links yet.</p>'}<button class="add-inline" id="addResource">+ Add link</button></div>`;
  document.getElementById('detailBody').innerHTML=content || projectSection(w);
  if(activeTab==='notes' && currentNote()) noteTools();
  if(activeTab==='notes'){ hydrateResearchImages(w); enhancePreview(); }
}
function noteCard(n){return `<article class="note-card ${n.id===activeNoteId?'active':''}" data-open-note="${n.id}"><p class="note-date">${escapeHtml(n.date)}</p><h3>${escapeHtml(n.title)}</h3><p>${escapeHtml(n.body)}</p><button data-open-note="${n.id}">Open note →</button></article>`;}
function escapeHtml(str=''){return String(str).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}
function applyTheme(){ const dark=data.theme==='dark'; document.body.classList.toggle('dark-theme',dark); const toggle=document.getElementById('themeToggle'); toggle.textContent=dark?'☀':'☾'; toggle.setAttribute('aria-label',dark?'Enable light mode':'Enable dark mode'); toggle.title=dark?'Enable light mode':'Enable dark mode'; }
function renderAll(){ applyTheme();renderSidebar();renderHome();renderPortfolio();renderTaskOverview();renderExtra();if(currentView==='detail')renderDetail(); renderStudioExtras(); }

function openView(view){
  if(view!=='paper')resetReader();
  if(view==='paper')byId('detailBody').replaceChildren();
  else byId('paperView').replaceChildren();
  currentView=view; document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`${view}View`)); document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===(view==='paper'?'literature':view==='run'?'experiments':view))); document.getElementById('sidebar').classList.remove('open'); window.scrollTo({top:0,behavior:'smooth'}); renderAll(); }
function openWorkspace(id){activeWorkspace=id;activeTab='overview';currentView='detail';openView('detail');}
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200);}
function openModal(workspace=currentView==='detail'?activeWorkspace:null){
  if (!activeWorkspaces().length) return openWorkspaceModal();
  if(!activeWorkspaces().some(w=>w.id===workspace)) workspace=activeWorkspaces()[0].id;
  document.getElementById('taskWorkspace').value=workspace;document.getElementById('modalBackdrop').hidden=false;setTimeout(()=>document.getElementById('taskName').focus(),10);}
function closeModal(){byId('quickAddForm').reset();document.getElementById('modalBackdrop').hidden=true;}
function openWorkspaceModal(){ document.getElementById('workspaceModalBackdrop').hidden=false; setTimeout(()=>document.getElementById('workspaceName').focus(),10); }
function closeWorkspaceModal(){ document.getElementById('workspaceModalBackdrop').hidden=true; }
function workspaceId(name){ return `${name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') || 'workspace'}-${Date.now().toString(36)}`; }
const workspaceTemplates={
  custom:{},
  literature:{kind:'project',goal:'Map the evidence and turn it into a defensible synthesis.',phase:'Literature review',tags:['literature','reading'],tasks:['Define the review question','Set inclusion and exclusion criteria','Screen the first batch of sources'],noteTitle:'Review protocol',noteBody:'Record search terms, databases, inclusion criteria, and decisions that affect the review.'},
  experiment:{kind:'project',goal:'Plan, run, and document a rigorous study or fieldwork cycle.',phase:'Study planning',tags:['methods','data'],tasks:['Write the study protocol','Prepare materials and logistics','Create a data-quality checklist'],noteTitle:'Study log',noteBody:'Capture field decisions, deviations from protocol, observations, and questions to resolve.'},
  manuscript:{kind:'project',goal:'Move a research story from outline to submission.',phase:'Outline',tags:['writing','publication'],tasks:['Draft the paper outline','List target figures and tables','Choose a target journal'],noteTitle:'Manuscript decisions',noteBody:'Track the central claim, audience, journal requirements, and editorial decisions.'},
  course:{kind:'course',goal:'Turn course material into steady weekly progress.',phase:'Week 1',tags:['coursework','study'],tasks:['Review this week’s learning objectives','Block a study session','Capture questions for the next class'],noteTitle:'Course notes',noteBody:'Keep concise notes, worked examples, questions, and links to useful course material.'}
};
function applyWorkspaceTemplate(){
  const template=workspaceTemplates[document.getElementById('workspaceTemplate').value] || {};
  if(!Object.keys(template).length)return;
  document.getElementById('workspaceKind').value=template.kind;
  if(!document.getElementById('workspaceGoal').value.trim())document.getElementById('workspaceGoal').value=template.goal;
}
function createWorkspaceFromForm(){
  const name=document.getElementById('workspaceName').value.trim(); const kind=document.getElementById('workspaceKind').value; const goal=document.getElementById('workspaceGoal').value.trim(); const deadline=document.getElementById('workspaceDeadline').value; const template=workspaceTemplates[document.getElementById('workspaceTemplate').value] || {};
  if(!name)return;
  const palette=[['#799b7c','#406044'],['#7697aa','#416576'],['#a78db3','#675476'],['#b6926f','#76583f'],['#c39750','#805a1a'],['#7e9c91','#41675c']]; const [accent,accentInk]=palette[data.workspaces.length%palette.length]; const id=workspaceId(name);
  const timestamp=Date.now();
  const workspace={id,name,icon:readIcon("workspaceIcon"),kind,status:'active',accent,accentInk,health:'On track',healthTone:'green',goal:goal||template.goal||`A new ${kind==='course'?'course':'research project'} workspace.`,deadline,phase:template.phase || (kind==='course'?'Getting started':'Planning'),collaborators:kind==='course'?'Coursework':'You',tags:[...(template.tags||[])],tasks:(template.tasks||[]).map((title,index)=>({id:`task-${timestamp}-${index}`,title,done:false,due:'No date',dueDate:'',focus:false,priority:'medium',tags:[],description:'',subtasks:[]})),notes:[{id:`note-${timestamp}`,title:template.noteTitle || 'Start here',date:new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase(),body:template.noteBody || 'Capture your first ideas, decisions, or next steps here.'}],images:[],resources:[],dates:[]};
  data.workspaces.push(workspace); logActivity(workspace,'Workspace created'); saveData(); document.getElementById('workspaceForm').reset(); closeWorkspaceModal(); openWorkspace(id); toast(`${name} created`);
}
function deleteCurrentWorkspace() { removeRecord('workspaces',getWs()); }

function openWorkspaceEditor(){
  const workspace=getWs(); if(!workspace)return;
  byId('editWorkspaceIcon').value=workspace.icon||'';
  document.getElementById('editWorkspaceName').value=workspace.name;
  document.getElementById('editWorkspaceKind').value=workspace.kind;
  document.getElementById('editWorkspaceState').value=workspaceState(workspace);
  document.getElementById('editWorkspaceColor').value=workspace.accent;
  document.getElementById('editWorkspaceGoal').value=workspace.goal;
  byId('researchQuestion').value=workspace.question||'';
  byId('nextAction').value=workspace.nextAction||'';
  document.getElementById('editWorkspacePhase').value=workspace.phase;
  document.getElementById('editWorkspaceAuthors').value=workspace.collaborators;
  document.getElementById('editWorkspaceTags').value=workspace.tags.join(', ');
  document.getElementById('editWorkspaceDeadline').value=workspace.deadline || '';
  document.getElementById('workspaceEditorBackdrop').hidden=false;
}
function closeWorkspaceEditor(){ document.getElementById('workspaceEditorBackdrop').hidden=true; }
function saveWorkspaceEditor(){
  const workspace=getWs(); if(!workspace)return;
  const name=document.getElementById('editWorkspaceName').value.trim(); if(!name)return;
  workspace.icon=readIcon('editWorkspaceIcon');
  workspace.question=byId('researchQuestion').value.trim();
  workspace.nextAction=byId('nextAction').value.trim();
  workspace.name=name; workspace.kind=document.getElementById('editWorkspaceKind').value; setWorkspaceState(workspace,document.getElementById('editWorkspaceState').value); workspace.accent=document.getElementById('editWorkspaceColor').value; workspace.accentInk=accentTextColor(workspace.accent); workspace.goal=document.getElementById('editWorkspaceGoal').value.trim() || workspace.goal; workspace.phase=document.getElementById('editWorkspacePhase').value.trim() || 'Planning'; workspace.collaborators=document.getElementById('editWorkspaceAuthors').value.trim() || 'You'; workspace.tags=[...new Set(document.getElementById('editWorkspaceTags').value.split(',').map(tag=>tag.trim().replace(/^#/,'')).filter(Boolean))]; workspace.deadline=document.getElementById('editWorkspaceDeadline').value;
  saveData(); closeWorkspaceEditor(); renderAll(); toast('Workspace settings saved');
}
function openDateModal(){ document.getElementById('dateForm').reset(); document.getElementById('dateModalBackdrop').hidden=false; setTimeout(()=>document.getElementById('timelineDate').focus(),10); }
function closeDateModal(){ document.getElementById('dateModalBackdrop').hidden=true; }
function saveDate(){ const workspace=getWs(); const date=document.getElementById('timelineDate').value; const title=document.getElementById('timelineTitle').value.trim(); if(!workspace || !date || !title)return; workspace.dates.push({date,title,type:document.getElementById('timelineType').value});  saveData(); closeDateModal(); renderDetail(); toast('Key date added'); }
function deleteDate(index){ removeRecord('dates',getWs().dates[index],getWs()); }
function openResourceModal(){ document.getElementById('resourceForm').reset(); document.getElementById('resourceModalBackdrop').hidden=false; setTimeout(()=>document.getElementById('resourceName').focus(),10); }
function closeResourceModal(){ document.getElementById('resourceModalBackdrop').hidden=true; }
function saveResource(){ const workspace=getWs(); const title=document.getElementById('resourceName').value.trim(); const url=document.getElementById('resourceUrl').value.trim(); if(!workspace || !title || !safeExternalUrl(url))return toast('Use an HTTP or HTTPS link.'); workspace.resources.push({title,url,meta:document.getElementById('resourceMeta').value.trim() || 'External link'}); saveData(); closeResourceModal(); renderDetail(); toast('Resource link added'); }
function deleteResource(index){ removeRecord('resources',getWs().resources[index],getWs()); }
function deleteTask(workspaceId,taskId){ removeRecord('tasks',getWs(workspaceId).tasks.find(t=>t.id===taskId),getWs(workspaceId)); }
function openTaskEditor(workspaceId,taskId){
  const workspace=getWs(workspaceId); const task=workspace?.tasks.find(item=>item.id===taskId); if(!task)return;
  editingTask={workspaceId,taskId};
  taskRules(workspace,task);
  document.getElementById('taskEditorTitle').textContent=`Edit task · ${workspace.name}`;
  document.getElementById('editTaskTitle').value=task.title;
  document.getElementById('editTaskDue').value=task.dueDate || '';
  document.getElementById('editTaskPriority').value=task.priority || 'medium';
  document.getElementById('editTaskTags').value=(task.tags||[]).join(', ');
  document.getElementById('editTaskDescription').value=task.description || '';
  document.getElementById('editTaskSubtasks').value=(task.subtasks||[]).map(item=>typeof item==='string'?item:item.title).join('\n');
  document.getElementById('editTaskFocus').checked=Boolean(task.focus);
  document.getElementById('taskEditorBackdrop').hidden=false;
  setTimeout(()=>document.getElementById('editTaskTitle').focus(),10);
}
function closeTaskEditor(){ document.getElementById('taskEditorBackdrop').hidden=true; editingTask=null; }
function saveTaskEditor(){
  if(!editingTask)return;
  const workspace=getWs(editingTask.workspaceId); const task=workspace?.tasks.find(item=>item.id===editingTask.taskId); const title=document.getElementById('editTaskTitle').value.trim();
  if(!workspace || !task || !title)return;
  const dueDate=document.getElementById('editTaskDue').value;
  if(!saveRules(workspace,task))return;
  const original=task.subtasks || [];
  const priorDone=Object.fromEntries(original.filter(item=>typeof item==='object').map(item=>[item.title,item.done]));
  task.title=title; task.dueDate=dueDate; task.due=taskDueLabel(dueDate); task.priority=document.getElementById('editTaskPriority').value; task.tags=parseTags(document.getElementById('editTaskTags').value); task.description=document.getElementById('editTaskDescription').value.trim(); task.focus=document.getElementById('editTaskFocus').checked;
  task.subtasks=document.getElementById('editTaskSubtasks').value.split('\n').map(item=>item.trim()).filter(Boolean).map((title,index)=>({id:`sub-${Date.now()}-${index}`,title,done:Boolean(priorDone[title])}));
  saveData(); closeTaskEditor(); renderAll(); toast('Task updated');
}
function openSearchModal(){ document.getElementById('searchModalBackdrop').hidden=false; document.getElementById('searchInput').value=''; renderSearchResults(''); setTimeout(()=>document.getElementById('searchInput').focus(),10); }
function closeSearchModal(){ document.getElementById('searchModalBackdrop').hidden=true; }
function renderSearchResults(query){
  const term=query.trim().toLowerCase(); const results=[];
  if(term){ data.workspaces.forEach(workspace=>{
    const workspaceText=[workspace.name,workspace.goal,workspace.phase,workspace.collaborators,...(workspace.tags||[])].join(' ').toLowerCase();
    if(workspaceText.includes(term))results.push({type:'Workspace',title:workspace.name,detail:workspace.goal,workspaceId:workspace.id});
    workspace.tasks.forEach(task=>{ if([task.title,task.description,...(task.tags||[])].join(' ').toLowerCase().includes(term))results.push({type:'Task',title:task.title,detail:workspace.name,workspaceId:workspace.id}); });
    workspace.notes.forEach(note=>{ if([note.title,note.body].join(' ').toLowerCase().includes(term))results.push({type:'Note',title:note.title,detail:workspace.name,workspaceId:workspace.id,noteId:note.id}); });
    workspace.resources.forEach(resource=>{ if([resource.title,resource.meta,resource.url].join(' ').toLowerCase().includes(term))results.push({type:'Resource',title:resource.title,detail:workspace.name,workspaceId:workspace.id,tab:'resources'}); });
  }); }
  const researchHits=term?[...data.papers,...data.experiments].filter(item=>[item.title,item.notes,item.doi,item.result,item.parameters].join(' ').toLowerCase().includes(term)):[];
  document.getElementById('searchResults').innerHTML=!term?'<p class="portfolio-empty">Search workspace names, tasks, notes, tags, and resources.</p>':results.length?results.slice(0,30).map(result=>`<button class="search-result" data-search-workspace="${result.workspaceId}" ${result.noteId?`data-search-note="${result.noteId}"`:''} ${result.tab?`data-search-tab="${result.tab}"`:''}><span>${result.type}</span><strong>${escapeHtml(result.title)}</strong><small>${escapeHtml(result.detail)}</small></button>`).join(''):(researchHits.length?'':'<p class="portfolio-empty">No matches found.</p>');
  for(const item of researchHits.slice(0,20)) {
    const action=data.papers.includes(item)?'readPaper':'run';
    byId('searchResults').insertAdjacentHTML('beforeend',button(item.title,action,item.id,'line'));
  }
}
function saveActiveNote(){ const workspace=getWs(); const note=workspace?.notes.find(item=>item.id===activeNoteId); if(!note)return; note.title=document.getElementById('noteTitle').value.trim() || 'Untitled note'; note.body=document.getElementById('noteEditor').value;note.updatedAt=Date.now(); note.date=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase(); saveData(); renderDetail(); toast('Note saved'); }
function toggleNotePreview(){ const editor=document.getElementById('noteEditor'); const preview=document.getElementById('notePreview'); const button=document.getElementById('previewNote'); if(!editor||!preview||!button)return; const showing=!preview.hidden; if(showing){preview.hidden=true;byId('pageEditor').hidden=false;editor.hidden=!byId('pageBlocks').hidden;button.textContent='Preview';return;} preview.innerHTML=renderMarkdown(editor.value); enhancePreview(); preview.hidden=false; byId('pageEditor').hidden=true; editor.hidden=true; button.textContent='Edit'; }
function applyNoteTemplate(){ const editor=document.getElementById('noteEditor'); const template=noteTemplates[document.getElementById('noteTemplate')?.value]; if(!editor||!template)return; if(editor.value.trim()&&!window.confirm('Replace this note with the selected template?'))return; if(!byId('notePreview').hidden)toggleNotePreview();
  editor.value=template.body; setupPageEditor(); autosaveNote(); toast(`${template.label} applied`); }
function addReference(){ const workspace=getWs(); const note=workspace?.notes.find(item=>item.id===activeNoteId); const title=document.getElementById('referenceTitle')?.value.trim(); const url=safeExternalUrl(document.getElementById('referenceUrl')?.value.trim()); if(!note||!title||!url){toast('Add a title and a valid http(s) link.');return;} note.references ||= []; note.references.push({title,url,meta:document.getElementById('referenceMeta').value.trim()}); saveData(); renderDetail(); toast('Reference linked'); }
function deleteReference(index){ removeRecord('references',currentNote().references[index],getWs(),currentNote()); }
function deleteActiveNote(){ removeRecord('notes',currentNote(),getWs()); }

document.addEventListener('click',e=>{
  if(e.target.closest('#searchResults [data-action]')) closeSearchModal();
  const searchResult=e.target.closest('[data-search-workspace]'); if(searchResult){activeWorkspace=searchResult.dataset.searchWorkspace;activeTab=searchResult.dataset.searchTab || (searchResult.dataset.searchNote?'notes':'overview');if(searchResult.dataset.searchNote)activeNoteId=searchResult.dataset.searchNote;closeSearchModal();openView('detail');return;}
  const open=e.target.closest('[data-open-workspace]'); if(open){openWorkspace(open.dataset.openWorkspace);return;}
  const view=e.target.closest('[data-view]'); if(view){openView(view.dataset.view);return;}
  const filter=e.target.closest('[data-filter]'); if(filter){workspaceFilter=filter.dataset.filter;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===filter));renderPortfolio();return;}
  const taskFilterButton=e.target.closest('[data-task-filter]'); if(taskFilterButton){taskFilter=taskFilterButton.dataset.taskFilter;renderTaskOverview();return;}
  const tab=e.target.closest('[data-tab]'); if(tab){activeTab=tab.dataset.tab;renderDetail();return;}
  const noteLink=e.target.closest('[data-open-note]'); if(noteLink){activeTab='notes';activeNoteId=noteLink.dataset.openNote;renderDetail();return;}
  if(e.target.closest('#profileButton')||e.target.closest('#googleSignIn')){connectGoogle();return;}
  if(e.target.closest('#signOutButton')){signOut();return;}
  if(e.target.closest('#downloadConflictBackup'))downloadConflictBackup();
  if(e.target.closest('#loadCloudVersion'))loadCloudVersionAfterConflict();
  if(e.target.closest('#forceCloudSave'))forceCloudSave();
  if(e.target.closest('#themeToggle')){data.theme=data.theme==='dark'?'light':'dark';saveData();applyTheme();toast(`${data.theme==='dark'?'Dark':'Light'} mode enabled`);return;}
  if(e.target.closest('#quickAdd'))openModal();
  if(e.target.closest('#taskOverviewAdd'))openModal();
  if(e.target.closest('#addFocus')){ openModal(); document.getElementById('taskFocus').checked=true; }
  if(e.target.closest('#newWorkspaceBtn')||e.target.closest('#newWorkspaceTop'))openWorkspaceModal();
  if(e.target.closest('#editWorkspaceButton'))openWorkspaceEditor();
  if(e.target.closest('#toggleWorkspaceStatus')){const w=getWs(); if(w.status==='completed'){setWorkspaceState(w,'on_track');toast(`${w.name} restored to active work`);}else{setWorkspaceState(w,'finished');toast(`${w.name} marked as finished`);}saveData();renderAll();}
  if(e.target.closest('#deleteWorkspaceButton'))deleteCurrentWorkspace();
  if(e.target.closest('#closeModal'))closeModal();
  if(e.target.closest('#closeWorkspaceModal'))closeWorkspaceModal();
  if(e.target.closest('#closeWorkspaceEditor'))closeWorkspaceEditor();
  if(e.target.closest('#closeDateModal'))closeDateModal();
  if(e.target.closest('#closeResourceModal'))closeResourceModal();
  if(e.target.closest('#closeTaskEditor'))closeTaskEditor();
  if(e.target.closest('#closeSearchModal'))closeSearchModal();
  if(e.target.closest('#menuButton'))document.getElementById('sidebar').classList.toggle('open');
  if(e.target.closest('[data-add-task]'))openModal(e.target.closest('[data-add-task]').dataset.addTask);
  if(e.target.closest('#newNote')){const w=getWs();const note={id:`n${Date.now()}`,title:'Untitled note',date:new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase(),body:'',references:[]};w.notes.unshift(note);logActivity(w,'New note · '+note.title);activeNoteId=note.id;note.updatedAt=Date.now();saveData();renderDetail();toast('New note page created');}
  if(e.target.closest('#saveNote'))saveActiveNote();
  if(e.target.closest('#previewNote'))toggleNotePreview();
  if(e.target.closest('#applyNoteTemplate'))applyNoteTemplate();
  if(e.target.closest('#deleteNote'))deleteActiveNote();
  if(e.target.closest('[data-delete-reference]'))deleteReference(Number(e.target.closest('[data-delete-reference]').dataset.deleteReference));
  if(e.target.closest('[data-edit-task]')){const taskButton=e.target.closest('[data-edit-task]');openTaskEditor(taskButton.dataset.taskWorkspace,taskButton.dataset.editTask);}
  if(e.target.closest('[data-delete-task]')){const taskButton=e.target.closest('[data-delete-task]');deleteTask(taskButton.dataset.taskWorkspace,taskButton.dataset.deleteTask);}
  if(e.target.closest('#uploadImageButton'))document.getElementById('imageUpload').click();
  if(e.target.closest('[data-delete-image]'))deleteResearchImage(e.target.closest('[data-delete-image]').dataset.deleteImage);
  if(e.target.closest('#addDate'))openDateModal();
  if(e.target.closest('[data-delete-date]'))deleteDate(Number(e.target.closest('[data-delete-date]').dataset.deleteDate));
  if(e.target.closest('#addResource'))openResourceModal();
  if(e.target.closest('[data-delete-resource]'))deleteResource(Number(e.target.closest('[data-delete-resource]').dataset.deleteResource));
  if(e.target.closest('#searchButton'))openSearchModal();
  if(e.target.closest('#researchDigestButton')){ const menu=document.getElementById('researchDigestMenu'); const button=document.getElementById('researchDigestButton'); menu.hidden=!menu.hidden; button.setAttribute('aria-expanded',String(!menu.hidden)); }
  if(e.target.closest('#previousWeek')){plannerWeekOffset-=1;renderWeekPlanner();}
  if(e.target.closest('#nextWeek')){plannerWeekOffset+=1;renderWeekPlanner();}
});
document.addEventListener('change',e=>{if(e.target.matches('[data-task]')){const w=getWs(e.target.dataset.workspace);const task=w.tasks.find(t=>t.id===e.target.dataset.task);if(!setTaskDone(w,task,e.target.checked)){e.target.checked=task.done;return;}saveData();renderAll();toast(task.done?'Task marked complete':'Task reopened');} if(e.target.matches('[data-plan-date]')){const {planDate,planField}=e.target.dataset;data.weekPlan[planDate] ||= {morning:'',afternoon:''};data.weekPlan[planDate][planField]=e.target.value;saveData();toast('Week plan saved');} if(e.target.matches('#imageUpload')){const file=e.target.files?.[0];if(file)uploadImageToWorkspace(file);e.target.value='';} if(e.target.matches('#workspaceTemplate'))applyWorkspaceTemplate();});
document.getElementById('quickAddForm').addEventListener('submit',e=>{e.preventDefault();const title=document.getElementById('taskName').value.trim();const workspace=document.getElementById('taskWorkspace').value;const due=document.getElementById('taskDue').value;const focus=document.getElementById('taskFocus').checked;if(!title)return;getWs(workspace).tasks.push({id:`t${Date.now()}`,title,repeat:byId('taskRepeat').value,done:false,due:taskDueLabel(due),dueDate:due||'',focus,priority:document.getElementById('taskPriority').value,tags:parseTags(document.getElementById('taskTags').value),description:'',subtasks:[]});saveData();e.target.reset();closeModal();renderAll();toast('Task added');});
document.getElementById('modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal();});
document.getElementById('workspaceModalBackdrop').addEventListener('click',e=>{if(e.target.id==='workspaceModalBackdrop')closeWorkspaceModal();});
document.getElementById('workspaceForm').addEventListener('submit',e=>{e.preventDefault();createWorkspaceFromForm();});
document.getElementById('workspaceEditorBackdrop').addEventListener('click',e=>{if(e.target.id==='workspaceEditorBackdrop')closeWorkspaceEditor();});
document.getElementById('workspaceEditorForm').addEventListener('submit',e=>{e.preventDefault();saveWorkspaceEditor();});
document.getElementById('dateModalBackdrop').addEventListener('click',e=>{if(e.target.id==='dateModalBackdrop')closeDateModal();});
document.getElementById('dateForm').addEventListener('submit',e=>{e.preventDefault();saveDate();});
document.getElementById('resourceModalBackdrop').addEventListener('click',e=>{if(e.target.id==='resourceModalBackdrop')closeResourceModal();});
document.getElementById('resourceForm').addEventListener('submit',e=>{e.preventDefault();saveResource();});
document.getElementById('taskEditorBackdrop').addEventListener('click',e=>{if(e.target.id==='taskEditorBackdrop')closeTaskEditor();});
document.getElementById('taskEditorForm').addEventListener('submit',e=>{e.preventDefault();saveTaskEditor();});
document.getElementById('searchModalBackdrop').addEventListener('click',e=>{if(e.target.id==='searchModalBackdrop')closeSearchModal();});

document.getElementById('searchInput').addEventListener('input',e=>renderSearchResults(e.target.value));
document.addEventListener('submit',e=>{if(e.target.id==='referenceForm'){e.preventDefault();addReference();}});
setupVisuals();
renderAll();
loadResearchDigest();
initializeCloud();
