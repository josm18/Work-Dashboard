const taskStages=['To do','In progress','Done'];
function taskBoard(workspaces,showWorkspace=false){
  const lanes=taskStages.map(()=>[]);
  for(const w of workspaces)for(const task of w.tasks){
    const index=task.done?2:task.stage==='In progress'?1:0;
    lanes[index].push(`<article class="move-card" draggable="true" data-project="${esc(w.id)}" data-card="${esc(task.id)}">
      ${showWorkspace?`<small>${esc(w.name)}</small>`:''}
      <button class="card-title" data-edit-task="${esc(task.id)}" data-task-workspace="${esc(w.id)}">${esc(task.title)}</button>
      ${blockedBy(w,task)?'<small>Waiting for '+esc(blockedBy(w,task).title)+'</small>':''}
      <footer><span class="${taskDateState(task)}">${task.priority==='high'?'High &middot; ':''}${esc(taskDueLabel(task.dueDate))}</span>
      ${showWorkspace?'':`<button class="delete-task" data-delete-task="${esc(task.id)}" data-task-workspace="${esc(w.id)}">Delete</button>`}
      <select aria-label="Move ${esc(task.title)}">${taskStages.map((stage,i)=>`<option ${i===index?'selected':''}>${stage}</option>`).join('')}</select></footer>
    </article>`);
  }
  return `<div class="board">${lanes.map((cards,i)=>`<section class="task-lane" data-lane="${taskStages[i]}">
    <header>${taskStages[i]} <span>${cards.length}</span></header>
    ${cards.join('')||'<p>Drop a task here</p>'}</section>`).join('')}</div>`;
}
function moveCard(card,stage){
  const w=getWs(card.dataset.project);
  const task=w?.tasks.find(t=>t.id===card.dataset.card);
  if(!task || !taskStages.includes(stage) || stage===card.closest('[data-lane]').dataset.lane)return;
  if(!setTaskDone(w,task,stage==='Done')){renderAll();return;}
  task.stage=stage;
  saveData();
  renderAll();
  toast('Moved to '+stage);
}
let movingCard=null;
function clearDrag(){
  movingCard?.classList.remove('moving');
  movingCard=null;
  document.querySelectorAll('.drop-here').forEach(el=>el.classList.remove('drop-here'));
}
document.addEventListener('dragstart',e=>{
  const card=e.target.closest('.move-card');
  if(!card)return;
  movingCard=card;
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData('application/juno-card',card.dataset.card);
  card.classList.add('moving');
});
document.addEventListener('dragover',e=>{
  if(!movingCard)return;
  const lane=e.target.closest('[data-lane]');
  if(lane)e.preventDefault();
  document.querySelectorAll('[data-lane]').forEach(el=>el.classList.toggle('drop-here',el===lane));
});
document.addEventListener('dragend',clearDrag);
document.addEventListener('drop',e=>{
  if(!movingCard)return;
  e.preventDefault();
  const lane=e.target.closest('[data-lane]');
  const card=movingCard;
  clearDrag();
  if(lane)moveCard(card,lane.dataset.lane);
});
document.addEventListener('change',e=>{
  if(e.target.matches('.move-card select'))moveCard(e.target.closest('.move-card'),e.target.value);
});

// Keep the original marker (including indentation) until the user changes block type.
const pageTypes={
  text:['Text',''],h2:['Heading 1','# '],h3:['Heading 2','## '],h4:['Heading 3','### '],
  bullet:['Bulleted list','- '],number:['Numbered list','1. '],check:['Checklist','- [ ] '],callout:['Callout','> ']
};
function parsePageLine(line){
  const match=line.match(/^\s*(#{1,3}|[-*] \[[ xX]\]|[-*]|\d+\.|>)\s+/);
  if(!match)return {type:'text',text:line,prefix:''};
  const [prefix,marker]=match;
  const type=marker.startsWith('#')?'h'+(marker.length+1):marker==='>'?'callout':
    marker.includes('[')?'check':marker.endsWith('.')?'number':'bullet';
  return {type,prefix,text:line.slice(prefix.length)};
}

function setupPageEditor(){
  const source=byId('noteEditor');
  byId('pageEditor')?.remove();
  source.insertAdjacentHTML('beforebegin',`<div id="pageEditor">
    <div class="page-bar"><button class="soft" type="button">Markdown</button></div>
    <div id="pageBlocks"></div></div>`);
  const blocks=byId('pageBlocks');
  const toggle=byId('pageEditor').querySelector('button');
  const options=Object.entries(pageTypes).map(([key,[name]])=>`<option value="${key}">${name}</option>`).join('');
  function saveBlocks(){
    source.value=Array.from(blocks.children,row=>row.dataset.prefix+row.querySelector('textarea').value).join('\n');
    autosaveNote();
  }
  function focusRow(row,pos=0){
    const input=row.querySelector('textarea');
    input.focus();
    input.setSelectionRange(pos,pos);
  }
  let dragged;
  function addRow(line,after){
    const row=document.createElement('div');
    row.className='page-row';
    row.innerHTML=`<button type="button" aria-label="Insert block below">+</button>
      <label class="block-kind" title="Change block type"><span></span><select aria-label="Block type">${options}</select></label>
      <input type="checkbox" aria-label="Completed"><textarea rows="1" placeholder="Write or type /"></textarea>`;
    const input=row.querySelector('textarea'), kind=row.querySelector('select'), check=row.querySelector('input');
    function styleBlock({type,text,prefix}){
      row.dataset.type=kind.value=type;
      row.dataset.prefix=prefix;
      check.hidden=type!=='check';
      check.checked=/x/i.test(prefix);
      input.value=text;
      input.setAttribute('aria-label',pageTypes[type][0]);
      row.querySelector('span').textContent=({text:'T',bullet:'•',number:'1.',check:'☑',callout:'!'})[type]||'H'+(Number(type[1])-1);
    }
    styleBlock(parsePageLine(line));
    const grip=document.createElement('button');
    grip.type='button';grip.draggable=true;grip.textContent=':';
    grip.title='Drag to move block or press Alt + arrow keys';grip.className='grip';
    row.append(grip);
    grip.ondragstart=e=>{dragged=row;e.dataTransfer.setData('application/juno-block','move');};
    grip.ondragend=()=>{dragged=null;};
    grip.onkeydown=e=>{
      if(!e.altKey)return;
      if(e.key==='ArrowUp')row.previousElementSibling?.before(row);
      else if(e.key==='ArrowDown')row.nextElementSibling?.after(row);
      else return;
      e.preventDefault();grip.focus();saveBlocks();
    };
    row.ondragover=e=>{if(dragged)e.preventDefault();};
    row.ondrop=e=>{
      if(!dragged||dragged===row)return;
      e.preventDefault();
      if(e.clientY<row.getBoundingClientRect().top+row.offsetHeight/2)row.before(dragged);
      else row.after(dragged);
      saveBlocks();
    };
    if(after)after.after(row);
    else blocks.append(row);
    function changeType(type){
      styleBlock({type,text:input.value,prefix:pageTypes[type][1]});
      focusRow(row,input.value.length);
      saveBlocks();
    }
    for(const name of Object.keys(insertions))kind.add(new Option(name,name));
    kind.onchange=()=>{
      if(!Object.hasOwn(insertions,kind.value))return changeType(kind.value);
      const value=insertions[kind.value];kind.value=row.dataset.type;
      if(value===null)return editTable(currentView==='paper'?data.papers.find(p=>p.id===activePaperId):currentNote());
      const lines=value.split('\n');
      let last=row;
      if(!input.value)styleBlock(parsePageLine(lines.shift()));
      for(const line of lines)last=addRow(line,last);
      saveBlocks();focusRow(last);
    };
    check.onchange=()=>{
      row.dataset.prefix=row.dataset.prefix.replace(/\[.\]/,check.checked?'[x]':'[ ]');
      saveBlocks();
    };
    function insert(line=''){
      const next=addRow(line,row);
      focusRow(next);
      saveBlocks();
      return next;
    }
    row.querySelector('button').onclick=()=>insert();
    input.oninput=()=>{
      if(kind.value==='text' && !input.value.includes('\n')){
        const parsed=parsePageLine(input.value);
        if(parsed.prefix)styleBlock(parsed);
      }
      saveBlocks();
    };
    input.onpaste=e=>{
      const pasted=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
      if(!pasted.includes('\n'))return;
      e.preventDefault();
      const tail=input.value.slice(input.selectionEnd);
      const replacesBlock=!input.selectionStart && !tail && parsePageLine(pasted.split('\n')[0]).prefix;
      const prefix=replacesBlock?'':row.dataset.prefix;
      const lines=(prefix+input.value.slice(0,input.selectionStart)+pasted+tail).split('\n');
      styleBlock(parsePageLine(lines.shift()));
      let last=row;
      for(const line of lines)last=addRow(line,last);
      focusRow(last,Math.max(0,last.querySelector('textarea').value.length-tail.length));
      saveBlocks();
    };
    input.onkeydown=e=>{
      if(e.isComposing)return;
      const start=input.selectionStart,end=input.selectionEnd;
      if(e.key==='/' && !input.value){
        e.preventDefault();
        kind.focus();
        try{kind.showPicker?.();}catch{ /* Arrow keys still select the type. */ }
      }else if(e.key==='Enter' && !e.shiftKey){
        e.preventDefault();
        if(!input.value && kind.value!=='text')return changeType('text');
        const prefix=['bullet','number','check'].includes(kind.value)?pageTypes[kind.value][1]:'';
        const rest=input.value.slice(end);
        input.value=input.value.slice(0,start);
        insert(prefix+rest);
      }else if(e.key==='Backspace' && !end){
        if(kind.value!=='text'){e.preventDefault();return changeType('text');}
        const prev=row.previousElementSibling;
        if(!prev)return;
        e.preventDefault();
        const above=prev.querySelector('textarea'), pos=above.value.length;
        above.value+=input.value;
        row.remove();
        focusRow(prev,pos);
        saveBlocks();
      }else if(e.key==='ArrowUp' && !end && row.previousElementSibling){
        e.preventDefault();
        focusRow(row.previousElementSibling,row.previousElementSibling.querySelector('textarea').value.length);
      }else if(e.key==='ArrowDown' && start===input.value.length && row.nextElementSibling){
        e.preventDefault();
        focusRow(row.nextElementSibling);
      }
    };
    return row;
  }
  function setMode(markdown){
    source.hidden=!markdown;
    blocks.hidden=markdown;
    toggle.textContent=markdown?'Page editor':'Markdown';
    if(!markdown){
      blocks.replaceChildren();
      source.value.split('\n').forEach(line=>addRow(line));
    }
  }
  toggle.onclick=()=>setMode(source.hidden);
  setMode(source.value.includes('```'));
}
