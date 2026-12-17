function localDateKey(date) {
  const month=String(date.getMonth()+1).padStart(2,'0');
  const day=String(date.getDate()).padStart(2,'0');
  return date.getFullYear()+'-'+month+'-'+day;
}
const byId = id => document.getElementById(id);
const today = () => localDateKey(new Date());
const uid = () => crypto.randomUUID();
const esc = value => escapeHtml(value ?? '');
const empty = text => `<p class="empty">${esc(text)}</p>`;
const parseTags = value => [...new Set(value.split(',').map(tag=>tag.trim().replace(/^#/,'')).filter(Boolean))];

function setupVisuals() {
  setupSidebar();
  refreshWeather();
  setInterval(refreshWeather, 15*60*1000);
  const paths=[
    'M3 10 12 3l9 7v11H3Z M9 21v-8h6v8',
    'M3 5h18v16H3Z M7 3v4m10-4v4M3 10h18',
    'M3 6l2 2 4-5M3 16l2 2 4-5M12 6h9M12 16h9',
    'M3 5h7l3 3h8v12H3Z',
    'M5 3h15v18H5ZM9 3v18M3 8h4M3 15h4',
    'M9 3h6m-5 0v7L3 21h18L14 10V3M7 15h10',
    'M4 3v18M9 3v18M14 4l6 16',
    'M4 20v-7m8 7V4m8 16V9',
    'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
    'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    'M3 4h15v16H4q-1 0-1-2V4M18 8h3v10q0 2-3 2M7 8h7M7 12h7M7 16h4'
  ];
  document.querySelectorAll('.nav-link').forEach((el,i)=>{
    el.title=el.textContent;
    el.setAttribute('aria-label',el.title);
    el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>');
  });
  document.querySelectorAll('.horizon canvas,.auth-gate canvas').forEach(canvas=>{
    new ResizeObserver(()=>paintLandscape(canvas)).observe(canvas);
  });
}
function paintLandscape(canvas) {
  const width=canvas.clientWidth;
  const height=canvas.clientHeight;
  if(!width || !height) return;
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=width*scale;
  canvas.height=height*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const sky=ctx.createLinearGradient(0,0,width,height*.55);
  ['#172947','#263963','#6a739c','#df9893','#ffc98c'].forEach((color,i)=>sky.addColorStop(i/4,color));
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  const x=width*.79,y=height*.4;
  const r=Math.min(width*.065,height*.21);
  ctx.fillStyle='#ffedbd';
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
  for(let i=0;i<100;i++){
    ctx.fillStyle='rgba(255,255,255,.4)';
    ctx.fillRect((i*137.24)%width,(i*i*31.15)%(height*.62),1,1);
  }
  ['#a47d91','#706788','#414e76','#23385b','#142944'].forEach((color,i)=>{
    ctx.beginPath();
    ctx.moveTo(0,height);
    for(let px=0;px<=width+2;px+=2) {
      const t=px/width;
      const ridge=.59+i*.083+.12*Math.sin(10*t+i*.83)+.044*Math.cos(23*t+i)+.021*Math.sin(56*t+i*3)+.008*Math.cos(137*t);
      ctx.lineTo(px,height*(ridge+Math.max(0,.64-t)*.65));
    }
    ctx.lineTo(width,height);
    ctx.fillStyle=color;
    ctx.fill();
  });
  const shade=ctx.createLinearGradient(0,0,width,0);
  shade.addColorStop(0,'#142543');
  shade.addColorStop(.38,'rgba(22,39,73,.8)');
  shade.addColorStop(.77,'transparent');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,width,height);
}
function button(label,action,value='',style='soft') {
  return `<button type="button" class="${style}" data-action="${action}" data-value="${esc(value)}">${esc(label)}</button>`;
}
function heading(title,subtitle,actions='') {
  return `<div class="page-heading compact"><div><h1>${esc(title)}</h1><p class="subheading">${esc(subtitle)}</p></div><div class="tools">${actions}</div></div>`;
}
function field(name,label,value='',type='text',attrs='') {
  let control;
  if (Array.isArray(type)) {
    control=`<select name="${name}" ${attrs}>${type.map(option=>{
      const [id,text]=Array.isArray(option)?option:[option,option];
      return `<option value="${esc(id)}" ${id===value?'selected':''}>${esc(text)}</option>`;
    }).join('')}</select>`;
  } else if (type==='textarea') {
    control=`<textarea name="${name}" ${attrs}>${esc(value)}</textarea>`;
  } else {
    control=`<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}>`;
  }
  return `<label>${esc(label)}${control}</label>`;
}
function editRecord(title,fields,save,remove) {
  const dialog=byId('recordDialog');
  dialog.innerHTML=`<form><h2 id="recordHeading">${esc(title)}</h2>${fields}
    <p role="alert"></p><footer class="tools">${remove?button('Move to trash','remove'):''}
    ${button('Cancel','cancel')}<button class="quick-add">Save</button></footer></form>`;
  dialog.querySelector('[data-action=cancel]').onclick=()=>dialog.close();
  if (remove) dialog.querySelector('[data-action=remove]').onclick=()=>{ if(remove()) dialog.close(); };
  dialog.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const form=new FormData(event.target);
    const error=save(Object.fromEntries(form),form);
    if(error) { dialog.querySelector('[role=alert]').textContent=error; return; }
    dialog.close();
    saveData();
    renderAll();
  };
  dialog.showModal();
}
function deadlines(workspaces=activeWorkspaces()) {
  const entries=[];
  for(const workspace of workspaces) {
    const add=(date,title,type)=>entries.push({date,title,type,workspace});
    if(workspace.deadline && !workspace.dates.some(d=>d.date===workspace.deadline)) add(workspace.deadline,'Workspace deadline','Deadline');
    for(const item of workspace.dates) {
      if(!item.done && item.date) add(item.date,item.title,item.type);
    }
    for(const task of workspace.tasks) if(!task.done && task.dueDate) add(task.dueDate,task.title,'Task');
  }
  return entries.sort((a,b)=>a.date.localeCompare(b.date));
}
function needsAttention(w) {
  return w.status!=='completed' && (w.health==='Needs attention' || w.tasks.some(t=>taskDateState(t)==='overdue'));
}
function logActivity(workspace,title) {
  data.activity.unshift({workspace:workspace.id,title,date:today()});
}
function setTaskDone(w,task,done) {
  if(Boolean(task.done)===done)return true;
  if(done && blockedBy(w,task)){toast('Complete the prerequisite first');return false;}
  if(done)repeatTask(w,task);
  task.done=done;
  task.completedAt=done?today():null;
  task.stage=done?'Done':'To do';
  logActivity(w,(done?'Completed · ':'Reopened · ')+task.title);
  return true;
}
function renderDesk() {
  byId('homeBoard').innerHTML=taskBoard(activeWorkspaces(),true);
  const now=new Date();
  const name=cloudUser?.user_metadata?.full_name?.split(' ')[0] || (cloudUser?'':'Jose');
  byId('greeting').textContent=`Good ${now.getHours()<12?'morning':now.getHours()<18?'afternoon':'evening'}${name?', '+name:''}.`;
  byId('dayStamp').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  byId('brief').innerHTML=['overdue','today','upcoming'].map(key=>{
    const count=allTasks().filter(t=>taskDateState(t)===key).length;
    return button(count+' '+(key==='today'?'due today':key),'filter',key,'stat');
  }).join('');
  const week=Array.from({length:7},(_,i)=>shiftDay(monday(today()),i));
  const strip=week.map(day=>{
    const date=new Date(day+'T12:00:00');
    const count=blocksOn(day).length;
    return `<button data-action="scheduleDay" data-value="${day}" class="${day===today()?'selected':''}">
      ${date.toLocaleDateString('en-GB',{weekday:'short'})}<b>${date.getDate()}</b>${count?'•':''}</button>`;
  }).join('');
  byId('scheduleList').innerHTML='<div class="strip">'+strip+'</div>'+daySchedule(today())+button('+ Schedule time','block',today());
  const due=deadlines().filter(item=>daysUntil(item.date)<=7);
  const reminders=due.map(item=>{
    const distance=daysUntil(item.date);
    const label=distance<0?Math.abs(distance)+'d overdue':taskDueLabel(item.date);
    return `<button class="reminder-item" data-open-workspace="${item.workspace.id}"><span class="reminder-level ${distance<0?'overdue':'soon'}">${label}</span><span class="reminder-copy"><strong>${esc(item.title)}</strong><small>${esc(item.workspace.name)} · ${esc(item.type)}</small></span>›</button>`;
  });
  byId('reminderList').innerHTML=reminders.slice(0,4).join('') || empty('No outstanding deadlines through the next seven days.');
  if(reminders.length>4) byId('reminderList').insertAdjacentHTML('beforeend',
    '<details><summary>Show '+(reminders.length-4)+' more deadlines</summary>'+reminders.slice(4).join('')+'</details>');
  const notes=allNotes().slice(0,3).map(noteLink).join('');
  const papers=data.papers.filter(p=>p.status!=='Reviewed').slice(0,3).map(p=>button(p.title,'readPaper',p.id,'line')).join('');
  byId('resume').innerHTML=`<section class="panel"><h2>Recent notes</h2>${notes||empty('No notes yet.')}</section>
    <section class="panel"><h2>Reading queue</h2>${papers||button('Browse papers →','library')}</section>`;
}
function renderExtra() {
  if(currentView==='paper')renderPaper();
  if(currentView==='planner') renderPlanner();
  if(currentView==='deleted') renderTrash();
  if(currentView==='insights') renderInsights();
  if(['notebook','experiments','literature'].includes(currentView)) renderResearch();
  document.querySelectorAll('.workspace-card,.portfolio-row').forEach(el=>{
    el.tabIndex=0;
    el.setAttribute('role','button');
    el.onkeydown=e=>{ if(['Enter',' '].includes(e.key)){ e.preventDefault(); el.click(); } };
  });
}
function removeRecord(key,item,workspace,note) {
  if(!item || !confirm('Move “'+(item.title||item.name)+'” to Deleted items?')) return false;
  const list=(note||workspace||data)[key];
  const index=list.indexOf(item);
  if(index<0) return false;
  data.trash.unshift({id:uid(),key,item,index,workspace:workspace?.id,note:note?.id,date:today()});
  list.splice(index,1);
  saveData();
  if(key==='experiments' && currentView==='run')openView('experiments');
  else if(key==='papers' && currentView==='paper')openView('literature');
  else if(key==='workspaces') openView('workspaces');
  else renderAll();
  toast('Moved to Deleted items');
  return true;
}
function restore(id) {
  const entry=data.trash.find(item=>item.id===id);
  const parent=entry.workspace?getWs(entry.workspace):data;
  const owner=entry.note?parent?.notes.find(n=>n.id===entry.note):parent;
  if(!owner) return toast('Restore the parent workspace or note first.');
  const list=owner[entry.key];
  if(entry.item.id && list.some(item=>item.id===entry.item.id)) return toast('This item already exists.');
  list.splice(entry.index,0,entry.item);
  data.trash.splice(data.trash.indexOf(entry),1);
  saveData();
  renderAll();
}
function renderTrash() {
  byId('recoveryList').innerHTML=data.trash.map(entry=>`<div class="row"><div><strong>${esc(entry.item.title||entry.item.name)}</strong><small>${esc(entry.key)} · ${entry.date}</small></div>${button('Restore','restore',entry.id)}</div>`).join('') || empty('Deleted items will appear here.');
}
function downloadFile(blob,name) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function downloadJSON(payload,name) {
  downloadFile(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),name+'-'+today()+'.json');
}
function allImages(snapshot) {
  return [...snapshot.workspaces.flatMap(w=>w.images),...snapshot.trash.flatMap(t=>t.key==='images'?[t.item]:t.key==='workspaces'?t.item.images:[])];
}
async function exportBackup() {
  const snapshot=structuredClone(data);
  const files={};
  const session=sessionNumber;
  for(const image of allImages(snapshot)) {
    try {
      const file=await provider.download(image.path);
      files[image.path]=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reject;
        reader.readAsDataURL(file);
      });
    } catch { toast('Some images unavailable. Backup retains their storage paths.'); }
  }
  if(session===sessionNumber) downloadJSON({format:'juno-v2',data:snapshot,files},'juno');
}
function validateBackup(value) {
  if(!value || !Array.isArray(value.workspaces)) throw Error('Invalid dashboard');
  const keys=['workspaces','tasks','notes','dates','references','resources','images','experiments','papers','blocks','activity','trash','registry','edges','sessions'];
  function check(item) {
    if(!item || typeof item!=='object') return;
    for(const [key,val] of Object.entries(item)) {
      if(['__proto__','prototype','constructor'].includes(key)) throw Error('Invalid key');
      if(['id','workspace','note','accent','accentInk','priority','kind','date','completedAt','dueDate','stage','status','start','end'].includes(key) && val!=null && !/^[\w .:#,+()/-]*$/.test(String(val))) throw Error('Invalid field');
      if(key==='notes' && typeof val==='string') continue; // Paper annotations
      if(keys.includes(key) && !Array.isArray(val)) throw Error('Invalid list');
      check(val);
    }
  }
  check(value);
  for(const w of value.workspaces) if(!w.id || !w.name || !['project','course'].includes(w.kind) || !Array.isArray(w.tasks)) throw Error('Invalid workspace');
  for(const paper of value.papers||[]) if(!Array.isArray(paper.projects)) throw Error('Invalid paper');
  for(const entry of value.trash||[]) if(!keys.includes(entry.key) || !entry.item) throw Error('Invalid trash');
}
async function importBackup(file) {
  const session=sessionNumber;
  try {
    const payload=JSON.parse(await file.text());
    const snapshot=payload.data||payload;
    validateBackup(snapshot);
    normalizeData(snapshot);
    if(session!==sessionNumber || !confirm('Merge this backup? Conflicting projects will be kept as separate copies.')) return;
    for(const image of allImages(snapshot)) {
      const encoded=payload.files?.[image.path];
      if(!encoded || !provider) continue;
      if(!/^data:image\/(png|jpeg|gif|webp);base64,/.test(encoded)) throw Error('Invalid image');
      const blob=await (await fetch(encoded)).blob();
      if(session!==sessionNumber) return;
      image.path=await uploadResearchImage(new File([blob],image.name,{type:blob.type}));
    }
    if(session!==sessionNumber) return;
    const ids=new Map();
    for(const w of snapshot.workspaces) {
      const original=getWs(w.id);
      if(!original || JSON.stringify(original)===JSON.stringify(w)) continue;
      ids.set(w.id,uid());
      w.id=ids.get(w.id);
      w.name+=' (restored)';
    }
    const remap=id=>ids.get(id)||id;
    const merged=structuredClone(data);
    remapResearch(snapshot,merged,remap);
    if(!merged.layout&&snapshot.layout)merged.layout=snapshot.layout;
    if(!merged.interests&&snapshot.interests)merged.interests=snapshot.interests;
    for(const key of ['workspaces','experiments','papers','blocks','trash','activity','registry','sessions','edges']) {
      for(const item of snapshot[key]) {
        if(item.workspace) item.workspace=remap(item.workspace);
        if(item.linkedNote) {
          const [workspace,note]=item.linkedNote.split('/');
          item.linkedNote=remap(workspace)+'/'+note;
        }
        if(item.projects) item.projects=item.projects.map(remap);
        if(merged[key].some(existing=>JSON.stringify(existing)===JSON.stringify(item))) continue;
        if(item.id && merged[key].some(existing=>existing.id===item.id)) item.id=uid();
        merged[key].push(item);
      }
    }
    for(const [day,plan] of Object.entries(snapshot.weekPlan)) {
      const target=merged.weekPlan[day] ||= {};
      for(const slot of ['morning','afternoon']) if(!target[slot]) target[slot]=remap(plan[slot]);
    }
    const previous=data;
    try {
      data=merged;
      renderAll();
      saveData();
    } catch(error) { data=previous; renderAll(); throw error; }
    toast('Backup merged. Existing projects retained.');
  } catch(error) { console.error(error); toast('Could not import this backup.'); }
}
byId('exportDashboard').onclick=exportBackup;
byId('importDashboard').onclick=()=>byId('backupImport').click();
byId('backupImport').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(file) importBackup(file);
};
const actions={
  scheduleDay:day=>{calendarDate=day;calendarMode='Day';openView('planner');},
  filter:key=>{taskFilter=key;openView('tasks');},
  restore, library:()=>openView('literature')
};
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-action]');
  if(control) actions[control.dataset.action]?.(control.dataset.value,control);
  if(e.target.closest('main') && !e.target.closest('#menuButton')) byId('sidebar').classList.remove('open');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    if(byId('recordDialog').open) return;
    document.querySelector('.modal-backdrop:not([hidden]) .close-modal')?.click();
    byId('sidebar').classList.remove('open');
    byId('researchDigestMenu').hidden=true;
  }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k' && !byId('appShell').classList.contains('locked')) {
    e.preventDefault();
    if(!byId('recordDialog').open && !cloudConflict) openSearchModal();
  }
});

function setupSidebar(){
  const toggle=byId('foldSidebar');
  const key='juno:compactSidebar';
  function fold(compact){
    byId('appShell').classList.toggle('compact-nav',compact);
    toggle.title=compact?'Expand sidebar':'Collapse sidebar';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(!compact));
    toggle.textContent=compact?'»':'«';
  }
  try{fold(localStorage.getItem(key)==='yes');}catch{fold(false);}
  toggle.onclick=()=>{
    const compact=!byId('appShell').classList.contains('compact-nav');
    fold(compact);
    try{localStorage.setItem(key,compact?'yes':'no');}catch{ /* Session only */ }
  };
}
function readIcon(id){
  const value=byId(id).value.trim();
  const segments=Array.from(new Intl.Segmenter().segment(value),part=>part.segment);
  return segments.slice(0,/^[a-z0-9]/i.test(value)?2:1).join('');
}
function workspaceIcon(w){
  return w.icon||w.name.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
}
async function refreshWeather(){
  const el=byId('weather');
  try{
    const response=await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.3874&longitude=2.1686&current=temperature_2m,weather_code,is_day&timezone=Europe%2FMadrid',{signal:AbortSignal.timeout(9000)});
    if(!response.ok)throw Error();
    const {current}=await response.json();
    const {weather_code:code,temperature_2m:temp}=current;
    if(!Number.isFinite(temp)||!Number.isFinite(code))throw Error();
    const condition=code===0?(current.is_day?'☀ Clear':'☾ Clear'):code===1?'Mostly clear':
      code===2?'Partly cloudy':code===3?'☁ Overcast':code<=48?'Fog':code<=57?'Drizzle':
      code<=67?'Rain':code<=77?'Snow':code<=82?'Showers':code<=86?'Snow showers':'Thunderstorms';
    el.innerHTML=`<strong>Barcelona · ${Math.round(temp)}°C</strong><span>${condition}</span><small>Open-Meteo ↗</small>`;
    el.title='Barcelona local time · '+current.time.replace('T',' ');
    el.hidden=false;
  }catch{el.hidden=true;}
}
