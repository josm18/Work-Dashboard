const registerTypes={
  Hypothesis:['Prediction','Supporting evidence','Contradictions','Conclusion'],
  Question:['Background','Approach','Answer'],
  Gap:['Missing evidence','Next study'],
  Method:['Purpose','Commands','Versions','Limitations'],
  Dataset:['Location','Version','Provenance','Processing'],
  Decision:['Decision','Alternatives','Rationale','Consequences'],
  Idea:['Description','Next step']
};
let studioTab='Register',graphRoot='',studioQuery='',studioFilter='';
function resetStudio(){
  studioTab='Register';graphRoot=studioQuery=studioFilter='';currentRun='';activePaperId=null;
  resetReader();
  byId('widgets').querySelectorAll('input,select').forEach(el=>el.value='');
}
const recordKey=(kind,item,w)=>JSON.stringify([kind,w?.id||'',item.id]);
function catalogue(){
  const nodes=[];
  function add(kind,item,w){
    const key=recordKey(kind,item,w);
    const label=[kind,w?.name||getWs(item.workspace)?.name,item.title].filter(Boolean).join(' · ');
    nodes.push({kind,key,item,w,label});
  }
  for(const w of data.workspaces){
    w.tasks.forEach(t=>add('Task',t,w));
    w.notes.forEach(n=>add('Note',n,w));
  }
  data.papers.forEach(p=>add('Paper',p));
  data.experiments.forEach(r=>add('Experiment',r));
  data.registry.forEach(r=>add(r.kind,r));
  return nodes;
}
function remapResearch(snapshot,merged,remap){
  const replaced=new Map();
  for(const group of ['papers','experiments','registry']){
    for(const item of snapshot[group]){
      const old=merged[group].find(r=>r.id===item.id);
      if(!old)continue;
      if(JSON.stringify(old)===JSON.stringify(item) && remap(item.workspace)===item.workspace &&
          !item.projects?.some(id=>remap(id)!==id)&&(!item.linkedNote||remap(item.linkedNote.split('/')[0])===item.linkedNote.split('/')[0]))continue;
      const kind=group==='papers'?'Paper':group==='experiments'?'Experiment':item.kind;
      const before=recordKey(kind,item);
      item.id=uid();
      replaced.set(before,recordKey(kind,item));
    }
  }
  function update(key){
    const [kind,w,id]=JSON.parse(key);
    return replaced.get(key)||JSON.stringify([kind,remap(w),id]);
  }
  for(const edge of snapshot.edges){edge.from=update(edge.from);edge.to=update(edge.to);}
}
function linkButton(kind,item,w){
  const key=recordKey(kind,item,w);
  const count=data.edges.filter(e=>e.from===key||e.to===key).length;
  return button(count?'Links · '+count:'＋ Link','connections',key);
}
function openRecord(key){
  const node=catalogue().find(n=>n.key===key);
  if(!node)return toast('Record unavailable');
  const {kind,item,w}=node;
  if(kind==='Task')openTaskEditor(w.id,item.id);
  else if(kind==='Paper')readPaper(item.id);
  else if(kind==='Note'){
    activeWorkspace=w.id;activeNoteId=item.id;activeTab='notes';openView('detail');
  }else if(kind==='Experiment')actions.run(item.id);
  else editEntry(item.kind,item);
}
function editEntry(kind,item={}){
  if(!data.workspaces.length)return openWorkspaceModal();
  const inputs=field('title',kind,item.title,'text','required')+
    field('workspace','Workspace',item.workspace||activeWorkspace,workspaceOptions(),'required')+
    field('state','State',item.state,['Open','Investigating','Resolved','Archived'])+
    registerTypes[kind].map((label,i)=>field('value'+i,label,item['value'+i],'textarea','rows="3"')).join('');
  editRecord(item.id?'Edit '+kind.toLowerCase():'New '+kind.toLowerCase(),inputs,v=>{
    if(!v.title.trim())return 'Enter a title.';
    if(!item.id){item.id=uid();data.registry.unshift(item);}
    Object.assign(item,v,{kind,updatedAt:Date.now()});
    logActivity(getWs(v.workspace),kind+' · '+v.title);
  },item.id?()=>removeRecord('registry',item):null);
}
function connect(key){
  const nodes=catalogue(),node=nodes.find(n=>n.key===key);
  if(!node)return;
  const options=nodes.filter(n=>n!==node).map(n=>[n.key,n.label]);
  const existing=data.edges.filter(e=>e.from===key||e.to===key);
  const rows=existing.map(e=>{
    const target=nodes.find(n=>n.key===(e.from===key?e.to:e.from));
    return `<label class="choice"><input name="remove" type="checkbox" value="${esc(e.id)}">${esc((e.from===key?'→ ':'← ')+e.relation+' · '+(target?.label||'Unavailable'))}</label>`;
  }).join('');
  editRecord('Connections',`<strong>${esc(node.label)}</strong>`+
    field('relation','Relationship','Related',['Related','Supports','Contradicts','Uses','Cites','Tests','Produced'])+
    field('target','Connect to','',[['','Choose a record'],...options])+
    (rows?'<fieldset><legend>Check to unlink</legend>'+rows+'</fieldset>':'')+button('Explore map','connections',key), (v,form)=>{
      const remove=form.getAll('remove');
      data.edges=data.edges.filter(e=>!remove.includes(e.id));
      if(v.target&&!data.edges.some(e=>e.from===key&&e.to===v.target&&e.relation===v.relation))
        data.edges.push({id:uid(),from:key,to:v.target,relation:v.relation});
    });
}
function neighbours(key,nodes){
  const edges=[...data.edges];
  for(const n of nodes){
    if(n.kind==='Note'){
      const titles=new Set(Array.from((n.item.body||'').matchAll(/\[\[([^\]]+)\]\]/g),m=>m[1]));
      for(const m of nodes)if(m.kind==='Note'&&m!==n&&titles.has(m.item.title))edges.push({from:n.key,to:m.key,relation:'Mentions'});
    }
    if(n.kind==='Note'&&n.item.parent)edges.push({from:n.key,to:recordKey('Note',{id:n.item.parent},n.w),relation:'Child of'});
    if(n.kind==='Task'&&n.item.requires)edges.push({from:n.key,to:recordKey('Task',{id:n.item.requires},n.w),relation:'Requires'});
    if(n.kind==='Experiment'&&n.item.linkedNote){
      const linked=nodes.find(m=>m.kind==='Note'&&m.w.id+'/'+m.item.id===n.item.linkedNote);
      if(linked)edges.push({from:n.key,to:linked.key,relation:'Notes'});
    }
    if(n.kind==='Paper'&&n.item.citations?.length){
      for(const m of nodes)if(m.kind==='Paper'&&m.item.doi&&n.item.citations.includes(doiKey(m.item.doi)))
        edges.push({from:n.key,to:m.key,relation:'Cites'});
    }
  }
  return edges.filter(e=>e.from===key||e.to===key).map(e=>({
    node:nodes.find(n=>n.key===(e.from===key?e.to:e.from)),
    label:(e.from===key?'→ ':'← ')+e.relation
  })).filter(e=>e.node);
}
function graphHTML(){
  const nodes=catalogue(),root=nodes.find(n=>n.key===graphRoot)||nodes[0];
  if(!root)return empty('Create a research record to start connecting your work.');
  graphRoot=root.key;
  const links=neighbours(root.key,nodes);
  const rows=links.map(({node,label})=>`<div class="row"><div><small>${esc(label)}</small>${button(node.label,'record',node.key,'line')}</div>${button('Explore','connections',node.key)}</div>`).join('');
  const points=links.slice(0,10).map(({node},i,list)=>{
    const a=2*Math.PI*i/list.length;
    return {node,x:320+212*Math.cos(a),y:184+148*Math.sin(a)};
  });
  const diagram=points.length?`<svg class="map" viewBox="0 0 640 368" aria-label="Connected records">
    ${points.map(({x,y})=>`<line x1="320" y1="184" x2="${x}" y2="${y}" stroke="currentColor" opacity=".3"/>`).join('')}
    ${[...points,{node:root,x:320,y:184}].map(({node,x,y})=>`<g role="button" tabindex="0" data-action="connections" data-value="${esc(node.key)}" transform="translate(${x} ${y})"><title>${esc(node.label)}</title><rect x="-84" y="-25" width="168" height="50" rx="14"/><text y="-5">${esc(node.kind)}</text><text y="13">${esc(node.item.title.slice(0,21))}</text></g>`).join('')}</svg>`:'';
  return `<section class="panel"><div class="tools">${field('root','Explore',root.key,nodes.map(n=>[n.key,n.label]),'id="graphSelect"')}${button('Open','record',root.key)}${button('Manage links','connect',root.key,'quick-add')}</div>
    ${diagram}${links.length>10?'<small>Map shows the first ten links.</small>':''}${rows||empty('Link this record to a task, note, experiment, paper or research entry.')}</section>`;
}
function renderStudio(){
  const tabs=['Register','Connections','Logbook','Assistant'];
  const nav=tabs.map(t=>button(t,'studioTab',t,t===studioTab?'quick-add':'soft')).join('');
  const view=byId('studioView');
  view.innerHTML=heading('Research','Trace ideas from question to evidence.',nav);
  if(studioTab==='Connections')view.insertAdjacentHTML('beforeend',graphHTML());
  else if(studioTab==='Assistant')renderAssistant(view);
  else{
    const log=studioTab==='Logbook';
    const list=log?data.activity:data.registry;
    const rows=list.map(r=>`<div class="row" data-w="${esc(r.workspace)}"><div><small>${esc(getWs(r.workspace)?.name||'Unassigned')} · ${esc(log?r.date:r.kind+' · '+r.state)}</small>
      ${log?esc(r.title):button(r.title,'record',recordKey(r.kind,r),'line')+`<p>${esc((r.value0||'').slice(0,200))}</p>`}</div>
      ${log?'':linkButton(r.kind,r)}</div>`).join('');
    view.insertAdjacentHTML('beforeend',`<section class="panel">
      ${log?'':`<div class="tools">${Object.keys(registerTypes).map(t=>button('+ '+t,'entry',t)).join('')}</div>`}
      <div class="filters tools">${field('q','Search',studioQuery,'search','id="studioQuery"')}${field('filter','Workspace',studioFilter,[['','All'],...workspaceOptions()],'id="studioFilter"')}</div>
      ${rows}<p id="noEntries">No entries yet.</p></section>`);
    function filter(){
      studioQuery=byId('studioQuery').value;studioFilter=byId('studioFilter').value;
      let shown=0;
      view.querySelectorAll('[data-w]').forEach((row,i)=>{
        row.hidden=Boolean(studioFilter&&row.dataset.w!==studioFilter)||!JSON.stringify(list[i]).toLowerCase().includes(studioQuery.toLowerCase());
        if(!row.hidden)shown++;
      });
      byId('noEntries').hidden=shown>0;
    }
    byId('studioQuery').oninput=byId('studioFilter').onchange=filter;filter();
  }
  if(byId('graphSelect'))byId('graphSelect').onchange=e=>actions.connections(e.target.value);
  view.querySelectorAll('g[role=button]').forEach(el=>el.onkeydown=e=>{if(e.key==='Enter')actions.connections(el.dataset.value);});
}
Object.assign(actions,{
  record:openRecord,entry:kind=>editEntry(kind),connect,
  connections:key=>{
    byId('recordDialog').close();closeTaskEditor();
    graphRoot=key;studioTab='Connections';openView('studio');
  },
  studioTab:tab=>{studioTab=tab;renderStudio();}
});
function renderStudioExtras(){
  if(currentView==='home')renderDaily();
  if(currentView==='studio')renderStudio();
  if(currentView==='run')renderRun();




}

let currentRun='';
function renderRun(){
  const r=data.experiments.find(item=>item.id===currentRun);
  if(!r)return openView('experiments');
  const key=recordKey('Experiment',r);
  const related=neighbours(key,catalogue());
  const sections=[['Seed',r.seed],['HPC job',r.job],['Runtime',r.runtime],['Parameters and versions',r.parameters],
    ['Script',r.script],['Outputs',r.output],['Results',r.result],['Next action',r.next]];
  const detail=sections.filter(([,v])=>v).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  byId('runView').innerHTML=heading(r.title,[getWs(r.workspace)?.name,r.date,r.status].filter(Boolean).join(' · '),
    button('← Experiments','runs')+button('Edit run','experiment',r.id)+button('Link evidence','connect',key,'quick-add'))+
    `<div class="today-grid lower"><section class="panel"><h2>Run details</h2><dl>${detail}</dl>
    <div class="tools">${external(r.script,'Script')}${external(r.output,'Output')}</div></section>
    <section class="panel"><div class="panel-heading"><h2>Evidence and work</h2>${button('Map','connections',key)}</div>
    ${related.map(({node,label})=>`<button class="line" data-action="record" data-value="${esc(node.key)}"><small>${esc(label)} · ${esc(node.kind)}</small>
    ${esc(node.item.title)}<small>${esc(node.kind==='Task'?(node.item.done?'Done':node.item.stage||'To do'):node.item.state||node.item.status||node.item.value0||'')}</small></button>`).join('')||empty('Link hypotheses, methods, datasets, tasks, papers and notes here.')}
    ${button('+ Follow-up task','runTask',r.id)}</section></div>`;
}
Object.assign(actions,{
  run:id=>{currentRun=id;openView('run');},
  runs:()=>openView('experiments'),
  runTask:id=>{
    const run=data.experiments.find(r=>r.id===id),w=getWs(run.workspace);
    if(!w)return;
    editRecord('Follow-up task',field('title','Task',run.next,'text','required')+field('dueDate','Due date','','date'),v=>{
      const task={...v,id:uid(),done:false,priority:'medium',tags:[],subtasks:[],description:'',focus:true};
      w.tasks.unshift(task);
      data.edges.push({id:uid(),from:recordKey('Experiment',run),to:recordKey('Task',task,w),relation:'Follow-up'});
      logActivity(w,'Follow-up · '+v.title);
    });
  }
});
