function blockedBy(w,t){
  return t.requires&&w.tasks.find(x=>x.id===t.requires&&!x.done);
}
function taskRules(w,t){
  byId('taskRules').innerHTML=linkButton('Task',t,w)+field('repeat','Repeat',t.repeat||'Once',['Once','Daily','Weekly','Monthly'],'id="repeatRule"')+
    field('requires','Requires',t.requires,[['','None'],...w.tasks.filter(x=>x!==t).map(x=>[x.id,x.title])],'id="requiresRule"');
}
function saveRules(w,t){
  const requires=byId('requiresRule').value,visited=new Set([t.id]);
  let cursor=requires;
  while(cursor){
    if(visited.has(cursor)){toast('This creates a dependency cycle');return false;}
    visited.add(cursor);cursor=w.tasks.find(x=>x.id===cursor)?.requires;
  }
  t.requires=requires;t.repeat=byId('repeatRule').value;
  return true;
}
function repeatTask(w,t){
  if(!['Daily','Weekly','Monthly'].includes(t.repeat)||t.nextOccurrence)return;
  const start=t.dueDate||today();
  let dueDate=shiftDay(start,t.repeat==='Weekly'?7:1);
  if(t.repeat==='Monthly'){
    const date=new Date(start+'T12:00:00');
    t.monthDay=t.monthDay||date.getDate();
    date.setMonth(date.getMonth()+2,0);
    date.setDate(Math.min(t.monthDay,date.getDate()));
    dueDate=localDateKey(date);
  }
  const next={...structuredClone(t),id:uid(),dueDate,due:taskDueLabel(dueDate),stage:'To do',done:false,completedAt:null};
  next.subtasks=(next.subtasks||[]).map(s=>({id:uid(),title:s.title||s,done:false}));
  t.nextOccurrence=next.id;
  w.tasks.push(next);
}
function capture(){
  if(!activeWorkspaces().length)return openWorkspaceModal();
  const options=activeWorkspaces().map(w=>[w.id,w.name]);
  editRecord('Quick capture',field('type','Save as','Task',['Task','Idea','Note','Paper','Question'])+
    field('title','Title','', 'text','required autofocus')+field('workspace','Workspace',activeWorkspace,options)+
    field('body','Details','', 'textarea'),v=>{
    const w=getWs(v.workspace),title=v.title.trim(),id=uid();
    if(!title)return 'Enter a title.';
    if(v.type==='Task')w.tasks.unshift({id,title,done:false,tags:[],subtasks:[],priority:'medium',description:v.body,dueDate:''});
    else if(v.type==='Note')w.notes.unshift({id,title,date:today(),updatedAt:Date.now(),body:v.body,references:[]});
    else if(v.type==='Paper'){
      data.papers.unshift({id,title,projects:[w.id],status:'Inbox',notes:v.body});
      queueMicrotask(()=>readPaper(id));
    }else data.registry.unshift({id,title,kind:v.type,workspace:w.id,state:'Open',value0:v.body});
    logActivity(w,v.type+' · '+title);
  });
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.shiftKey&&e.code==='Space'&&!byId('appShell').classList.contains('locked')&&!document.querySelector('dialog[open],.modal-backdrop:not([hidden])')){
    e.preventDefault();capture();
  }
});
const widgetNames={agenda:'Agenda',timer:'Focus timer',boardWidget:'Task board',priorities:'Priorities and schedule',resume:'Continue working',deadlinesWidget:'Deadlines',workspaceWidget:'Workspaces',pulse:'Weekly activity',digestWidget:'Reading suggestions'};
function layoutRows(){
  const order=data.layout||[];
  return Object.keys(widgetNames).map((id,i)=>order.find(x=>x.id===id)||{id,size:['agenda','timer','pulse','digestWidget'].includes(id)?'Half':'Full',order:i+1}).sort((a,b)=>a.order-b.order);
}
function customize(){
  const rows=layoutRows();
  editRecord('Customize Today',rows.map(({id,size,order})=>`<div class="pair">${field(id,widgetNames[id],size,['Full','Half','Hidden'])}${field(id+'Order','Position',order,'number','min="1" max="99" required')}</div>`).join(''),v=>{
    data.layout=rows.map(({id})=>({id,size:v[id],order:Number(v[id+'Order'])}));
  });
}
function renderDaily(){
  for(const {id,size} of layoutRows()){
    const el=byId(id);el.hidden=size==='Hidden';el.classList.toggle('half',size==='Half');byId('widgets').append(el);
  }
  const items=deadlines().filter(d=>d.date===today()).map(d=>`<button class="line" data-open-workspace="${esc(d.workspace.id)}"><small>Due today · ${esc(d.workspace.name)}</small>${esc(d.title)}</button>`).join('');
  byId('agenda').innerHTML=`<div class="panel-heading"><h2>Today’s agenda</h2>${button('+ Session','block',today())}</div><div class="agenda-rows">${daySchedule(today(),true)||(!items?empty('Your day is clear.'):'')}${items}</div>`;
  renderTimer();
  renderPulse();renderDigestWidget();
}
function renderTimer(){
  const t=data.running;
  const available=allTasks().filter(x=>!x.done&&!blockedBy(x.workspace,x));
  byId('timer').innerHTML=`<div class="panel-heading"><h2>Focus</h2><small>${data.sessions.filter(x=>x.date===today()).reduce((a,s)=>a+Math.round(s.seconds/60),0)} min today</small></div>
    <div id="clockRing"><output id="remaining">25:00</output><small>${t?(t.paused?'Paused':'Focusing'):'Focus session'}</small></div>
    ${t?`<p>${esc(t.title)}</p><div class="tools">${button(t.paused?'Resume':'Pause','pause')}${button('Finish','finish','','quick-add')}</div>`:
    `<form id="startTimer" class="filters tools">${field('task','Work on','',[['','Unassigned focus'],...available.map(x=>[recordKey('Task',x,x.workspace),x.workspace.name+' · '+x.title])])}
    ${field('length','Minutes',25,'number','min="1" max="240" required')}<button class="quick-add">Start focus</button></form>`}`;
  if(!t)byId('startTimer').oninput=e=>{
    const min=e.currentTarget.querySelector('[name=length]').value;
    byId('remaining').textContent=String(min).padStart(2,'0')+':00';
  };
  if(!t)byId('startTimer').onsubmit=e=>{
    e.preventDefault();
    const form=new FormData(e.target),node=catalogue().find(n=>n.key===form.get('task'));
    const seconds=Number(form.get('length'))*60;
    data.running={id:uid(),task:node?.item.id,workspace:node?.w.id,title:node?.item.title||'Focus',seconds,end:Date.now()+seconds*1000};
    saveData();renderTimer();
  };
  tickFocus();
}
function left(t){return Math.max(0,Math.ceil((t.end-(t.paused||Date.now()))/1000));}
function tickFocus(){
  if(!data.running||byId('appShell').classList.contains('locked'))return;
  const secs=left(data.running);
  if(!secs)return finishFocus();
  if(byId('clockRing'))byId('clockRing').style.setProperty('--sweep',100*secs/data.running.seconds+'%');
  if(byId('remaining'))byId('remaining').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
}
function finishFocus(){
  const t=data.running;
  if(!t)return;
  const seconds=t.seconds-left(t);
  delete data.running;
  if(seconds>0&&!data.sessions.some(x=>x.id===t.id)){
    const date=localDateKey(new Date(Math.min(Date.now(),t.end)));
    data.sessions.unshift({id:t.id,title:t.title,workspace:t.workspace,task:t.task,date,seconds});
    data.activity.unshift({workspace:t.workspace,date,title:'Focus · '+t.title+' · '+Math.round(seconds/60)+' min'});
  }
  saveData();
  if(currentView==='home'){renderTimer();renderPulse();}
  if(currentView==='insights')renderInsights();
  toast('Focus session finished');
}
setInterval(tickFocus,1000);
Object.assign(actions,{capture,layout:customize,finish:finishFocus,pause:()=>{
  const t=data.running;if(!t)return;
  if(t.paused){t.end+=Date.now()-t.paused;delete t.paused;}else t.paused=Date.now();
  saveData();renderTimer();
}});
function calendarTools(){
  byId('plannerView').querySelector('.page-heading').insertAdjacentHTML('afterend',
    `<div class="tools">${button('Import calendar','calendarIn')}${button('Export 90 days','calendarOut')}</div>`);
}
function pickFile(accept,read){
  const input=document.createElement('input'),session=sessionNumber;
  input.type='file';input.accept=accept;
  input.onchange=async()=>{
    if(!input.files.length||session!==sessionNumber)return;
    try{await read(input.files[0],()=>session===sessionNumber);}
    catch(err){if(session===sessionNumber)toast(err.message||'Unable to open file');}
  };
  input.click();
}
async function importCalendar(file,valid){
  const {default:I}=await import('https://cdn.jsdelivr.net/npm/ical.js@2.2.1/dist/ical.min.js');
  const calendar=new I.Component(I.parse(await file.text()));
  if(!valid())return;
  for(const zone of calendar.getAllSubcomponents('vtimezone'))I.TimezoneService.register(new I.Timezone(zone));
  const events=calendar.getAllSubcomponents('vevent'),rows=[];
  const endDay=shiftDay(today(),89);
  const localTime=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  let skipped=0;
  for(const component of events){
    const event=new I.Event(component);
    if(event.isRecurrenceException())continue;
    if(event.startDate.isDate||component.getFirstPropertyValue('status')==='CANCELLED'){skipped++;continue;}
    const timezone=component.getFirstProperty('dtstart').getParameter('tzid');
    if(timezone&&!I.TimezoneService.has(timezone)&&timezone!==Intl.DateTimeFormat().resolvedOptions().timeZone){skipped++;continue;}
    const it=event.iterator();
    for(let i=0;i<10000;i++){
      const next=it.next();if(!next)break;
      const occurrence=event.getOccurrenceDetails(next);
      const a=occurrence.startDate.toJSDate(),b=occurrence.endDate.toJSDate(),date=localDateKey(a);
      if(date>endDay)break;
      if(date<today())continue;
      if(date!==localDateKey(b)||localTime(a)>=localTime(b)){skipped++;continue;}
      const externalId=event.uid+'@'+a.toISOString();
      if(!data.blocks.some(x=>x.externalId===externalId)&&!rows.some(x=>x.externalId===externalId))
        rows.push({id:uid(),date,start:localTime(a),end:localTime(b),title:occurrence.item.summary||'Meeting',kind:'Meeting',repeat:'Once',externalId,finished:[]});
    }
  }
  if(!rows.length)return toast('No new timed events in the next 90 days. Skipped '+skipped);
  editRecord('Import '+rows.length+' timed events',field('workspace','Workspace',activeWorkspace,workspaceOptions(),'required')+'<p>Next 90 days · '+skipped+' unsupported events skipped.</p>',v=>{
    data.blocks.push(...rows.map(r=>({...r,workspace:v.workspace})));
  });
}
function exportCalendar(){
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Juno//Planner//EN'];
  for(let i=0;i<90;i++){
    const day=shiftDay(today(),i);
    for(const b of blocksOn(day)){
      lines.push('BEGIN:VEVENT','UID:'+b.id+'-'+day+'@juno','DTSTAMP:'+stamp(new Date()),
        'DTSTART:'+stamp(new Date(day+'T'+b.start)),'DTEND:'+stamp(new Date(day+'T'+b.end)),
        'SUMMARY:'+b.title.replace(/([\\;,])/g,'\\$1').replace(/[\r\n]+/g,'\\n'),'END:VEVENT');
    }
  }
  downloadFile(new Blob([[...lines,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}),'juno.ics');
}
Object.assign(actions,{calendarIn:()=>pickFile('.ics',importCalendar),calendarOut:exportCalendar});
