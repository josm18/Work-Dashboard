let calendarMode='Week';
let calendarDate=today();
let reviewDate=today();

function shiftDay(day,offset) {
  const date=new Date(day+'T12:00:00');
  date.setDate(date.getDate()+offset);
  return localDateKey(date);
}
function monday(day) {
  return shiftDay(day,-((new Date(day+'T12:00:00').getDay()+6)%7));
}
function blocksOn(day,includeFinished=false) {
  return data.blocks.filter(block=>(getWs(block.workspace)?.status==='active' ||
    (includeFinished && getWs(block.workspace)?.status==='completed' && block.finished.includes(day))) &&
    (block.date===day || (block.repeat==='Weekly' && block.date<day && (!block.until || day<=block.until) &&
    new Date(block.date+'T12:00:00').getDay()===new Date(day+'T12:00:00').getDay())))
    .sort((a,b)=>a.start.localeCompare(b.start));
}
function minutes(time) {
  const [hours,mins]=time.split(':').map(Number);
  return hours*60+mins;
}
function duration(block) { return minutes(block.end)-minutes(block.start); }
function hours(total) { return Number((total/60).toFixed(1))+' h'; }
function daySchedule(day,compact=false) {
  const plan=data.weekPlan[day]||{};
  const slots=['morning','afternoon'].flatMap(slot=>{
    const w=plan[slot] && getWs(plan[slot]);
    return w?.status==='active'?[`<button class="line" data-open-workspace="${w.id}">${titleCase(slot)} · ${esc(w.name)}</button>`]:[];
  });
  const blocks=blocksOn(day);
  const items=blocks.map((block,i)=>{
    const done=block.finished?.includes(day);
    const overlap=blocks.slice(0,i).some(other=>other.end>block.start);
    return `<div class="session" style="--accent:${getWs(block.workspace).accent}">
      <button data-action="editBlock" data-value="${block.id}"><small>${block.start}–${block.end} ${overlap?'· Overlap':''}</small>
      <strong>${esc(block.title)}</strong><small>${esc(getWs(block.workspace).name)} · ${esc(block.kind)}</small></button>
      ${day<=today()?`<input type="checkbox" aria-label="Session completed" data-session="${block.id}" data-day="${day}" ${done?'checked':''}>`:''}</div>`;
  });
  return [...slots,...items].join('') || (compact?'':empty('No sessions scheduled.'));
}
function workspaceOptions() { return data.workspaces.map(w=>[w.id,w.name]); }
function editBlock(day,block,task) {
  if(!data.workspaces.length) return openWorkspaceModal();
  const item=block || {date:day,start:'09:00',end:'10:00',workspace:task?.workspace.id || activeWorkspaces()[0]?.id,title:task?.title};
  const fields=field('title','Session',item.title,'text','required')+
    field('workspace','Workspace',item.workspace,workspaceOptions(),'required')+
    field('kind','Type',item.kind,['Deep work','Meeting','Reading','Writing','Other'])+
    field('date','Date',item.date,'date','required')+
    '<div class="pair">'+field('start','Start',item.start,'time','required')+field('end','End',item.end,'time','required')+'</div>'+
    field('repeat','Repeat',item.repeat,['Once','Weekly'])+field('until','Repeat through (optional)',item.until,'date');
  editRecord(block?'Edit session series':'Schedule time',fields,values=>{
    if(values.start>=values.end) return 'Choose an end time after the start.';
    if(values.until && values.until<values.date) return 'Choose a later repeat end date.';
    if(block) Object.assign(block,values);
    else data.blocks.push({...values,id:uid(),taskId:task?.id,finished:[]});
    calendarDate=values.date;
  },block?()=>removeRecord('blocks',block):null);
}
function renderPlanner() {
  const month=calendarMode==='Month';
  const first=month?calendarDate.slice(0,8)+'01':calendarDate;
  const start=calendarMode==='Day'?first:monday(first);
  const days=Array.from({length:month?42:calendarMode==='Week'?7:1},(_,i)=>shiftDay(start,i));
  const due=deadlines();
  const capacity=Number(data.capacity||40);
  const planned=days.filter(day=>!month||day.slice(0,7)===first.slice(0,7)).flatMap(day=>blocksOn(day)).reduce((sum,b)=>sum+duration(b),0);
  const tools=button('‹','move','-1')+button('Today','move','0')+button('›','move','1')+
    ['Day','Week','Month'].map(mode=>button(mode,'range',mode,mode===calendarMode?'quick-add':'soft')).join('');
  const monthLabel=new Date(first+'T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  const dates=days.map(day=>{
    const label=new Date(day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
    const items=due.filter(item=>item.date===day).map(item=>`<button class="due" data-open-workspace="${item.workspace.id}">${esc(item.title)}</button>`).join('');
    return `<section class="day ${day===today()?'current':''}" data-drop="${day}">${button(label,'day',day,'day-name')}
      ${daySchedule(day,true)}${items}${button('+ Add','block',day,'small-link')}</section>`;
  }).join('');
  const tasks=allTasks().filter(t=>!t.done).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999'));
  byId('plannerView').innerHTML=heading('Planner',monthLabel,button('+ Schedule time','block',calendarDate,'quick-add'))+
    `<div class="tools">${tools}<strong>${hours(planned)} planned ${calendarMode==='Week'?'/ '+capacity+' h':''}
    ${calendarMode==='Week' && planned>capacity*60?' · Over capacity':''}</strong>${button('Capacity','capacity')}</div>
    <div class="calendar ${calendarMode}">${dates}</div>
    <div class="today-grid lower"><section class="panel"><h2>Open tasks</h2><p>Drag to a day or select a task to schedule it.</p><div class="scroll-list">
    ${tasks.map((task,i)=>`<button class="line" draggable="true" data-slot="${i}">${esc(task.title)}<small>${esc(task.workspace.name)} · ${taskDueLabel(task.dueDate)}</small></button>`).join('')||empty('No open tasks.')}</div></section>
    <section class="panel"><h2>Weekly assignments</h2><div class="week-controls"><button id="previousWeek">‹</button><span id="weekRange"></span><button id="nextWeek">›</button></div><div id="weekPlanner"></div></section></div>`;
  calendarTools();
  plannerWeekOffset=Math.round((new Date(monday(calendarDate))-new Date(monday(today())))/604800000);
  renderWeekPlanner();
  byId('plannerView').querySelectorAll('[data-slot]').forEach(el=>{
    el.onclick=()=>editBlock(calendarDate,null,tasks[el.dataset.slot]);
    el.ondragstart=e=>e.dataTransfer.setData('application/juno-task',el.dataset.slot);
  });
  document.querySelectorAll('[data-drop]').forEach(el=>{
    el.ondragover=e=>e.preventDefault();
    el.ondrop=e=>{
      e.preventDefault();
      const task=tasks[e.dataTransfer.getData('application/juno-task')];
      if(task) editBlock(el.dataset.drop,null,task);
    };
  });
}
function renderInsights() {
  const start=monday(reviewDate);
  const days=Array.from({length:7},(_,i)=>shiftDay(start,i));
  const within=date=>days.includes(date?.slice(0,10));
  const blocks=days.flatMap(day=>blocksOn(day,true).map(b=>({...b,done:b.finished?.includes(day)})));
  const sum=items=>items.reduce((total,b)=>total+duration(b),0);
  const logged=blocks.filter(b=>b.done);
  const tasks=data.workspaces.flatMap(w=>w.tasks).filter(t=>t.done && within(t.completedAt));
  const milestones=data.workspaces.flatMap(w=>w.dates).filter(d=>d.done && within(d.completedAt));
  const experiments=data.experiments.filter(r=>getWs(r.workspace) && within(r.completedAt));
  const papers=data.papers.filter(p=>within(p.completedAt));
  const metrics=[['Tasks completed',tasks.length],['Milestones',milestones.length],['Experiments finished',experiments.length],
    ['Papers reviewed',papers.length],['Deep work',hours(sum(logged.filter(b=>b.kind==='Deep work')))],['Logged / planned',hours(sum(logged))+' / '+hours(sum(blocks))]];
  const completed=[...tasks,...milestones,...experiments,...papers].map(r=>r.title);
  const open=allTasks().filter(t=>!t.done && t.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const list=items=>items.map(title=>`<p>• ${esc(title)}</p>`).join('')||empty('None recorded');
  const workload=data.workspaces.map(w=>{
    const planned=sum(blocks.filter(b=>b.workspace===w.id));
    if(!planned) return '';
    const done=sum(logged.filter(b=>b.workspace===w.id));
    return `<p>${esc(w.name)} · ${hours(done)} / ${hours(planned)}</p><progress value="${done}" max="${planned}"></progress>`;
  }).join('');
  byId('insightsView').innerHTML=heading('Weekly review',fmtDate(start)+' – '+fmtDate(days[6])+' · '+start.slice(0,4),
    button('‹','review','-7')+button('This week','review','0')+button('›','review','7'))+
    `<div class="metrics">${metrics.map(([label,value])=>`<section class="panel"><small>${label}</small><h2>${value}</h2></section>`).join('')}</div>
    <p>Counts use recorded completion dates. Hours use the duration of sessions you checked off.</p>
    <div class="today-grid lower"><section class="panel"><h2>Accomplished</h2>${list(completed)}</section>
    <section class="panel"><h2>Time by workspace</h2>${workload||empty('No sessions planned.')}</section>
    <section class="panel"><h2>Still open through Sunday</h2>${list(open.filter(t=>t.dueDate<=days[6]).map(t=>t.title))}</section>
    <section class="panel"><h2>Due next week</h2>${list(open.filter(t=>t.dueDate>days[6] && t.dueDate<=shiftDay(start,13)).map(t=>t.title))}</section></div>`;
  renderReview();
}
Object.assign(actions,{
  block:day=>editBlock(day),
  editBlock:id=>editBlock(null,data.blocks.find(b=>b.id===id)),
  day:date=>{calendarDate=date;calendarMode='Day';renderPlanner();},
  range:mode=>{calendarMode=mode;renderPlanner();},
  move:value=>{
    const offset=Number(value);
    if(!offset) calendarDate=today();
    else if(calendarMode==='Month') {
      const first=new Date(calendarDate.slice(0,8)+'01T12:00:00');
      first.setMonth(first.getMonth()+offset);
      calendarDate=localDateKey(first);
    } else calendarDate=shiftDay(calendarDate,offset*(calendarMode==='Week'?7:1));
    renderPlanner();
  },
  review:value=>{reviewDate=Number(value)?shiftDay(reviewDate,Number(value)):today();renderInsights();},
  capacity:()=>editRecord('Weekly capacity',field('capacity','Hours',data.capacity||40,'number','min="1" max="168" required'),values=>{data.capacity=Number(values.capacity);})
});
document.addEventListener('change',e=>{
  if(e.target.matches('[data-plan-date]')) setTimeout(renderAll,0);
  if(!e.target.matches('[data-session]')) return;
  const {session,day}=e.target.dataset;
  const block=data.blocks.find(b=>b.id===session);
  block.finished=block.finished.filter(d=>d!==day);
  if(e.target.checked) block.finished.push(day);
  saveData();
  renderAll();
});
