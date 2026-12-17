const insertions={
  'Table':'| Column | Value |\n| --- | --- |\n| Item | Result |',
  'Database':null,'Equation':'$$ x = y $$','Code':'```python\n# code\n```',
  'Divider':'---','Image':'![Description](https://)'
};
function markdownTable(text){
  const rows=text.split('\n').map(line=>line.trim().slice(1,-1).split('|').map(s=>s.trim()));
  const html=rows.filter((row,i)=>i!==1||!row.every(cell=>/^:?-+:?$/.test(cell))).map((row,i)=>{
    const tag=i?'td':'th';
    return '<tr>'+row.map(cell=>'<' +tag+'>'+inlineMarkdown(cell)+'</'+tag+'>').join('')+'</tr>';
  }).join('');
  return '<div class="scroll-table"><table>'+html+'</table></div>';
}
function pageTools(){
  const n=currentNote(),w=getWs();
  const parent=w.notes.find(p=>p.id===n.parent);
  const links=w.notes.filter(p=>p.parent===n.id);
  const title=byId('noteTitle');
  if(n.cover)title.closest('.note-toolbar').style.borderTop='22px solid '+n.cover;
  if(n.icon)title.insertAdjacentHTML('beforebegin','<span class="page-icon">'+esc(n.icon)+'</span>');
  byId('noteEditor').insertAdjacentHTML('beforebegin',`<div class="tools">${linkButton('Note',n,w)}
    ${button('Page settings','pageSettings')}${button('+ Subpage','subpage')}${button(n.grid?'Edit database':'+ Database','table')}
    ${parent?button('↑ '+parent.title,'record',recordKey('Note',parent,w)):''}</div>
    ${links.map(p=>button('↳ '+p.title,'record',recordKey('Note',p,w),'line')).join('')}`);
  displayTable(n);
}
function editTable(n){
  editRecord('Database',field('grid','One row per line · separate columns with |',n.grid||'Name | State | Details\nExample | Open | Edit this row','textarea','rows="12"')+
    '<small>First row defines columns. Clear all text to remove the database.</small>',v=>{
      const grid=v.grid.trim(),rows=grid.split('\n').map(line=>line.split('|'));
      if(grid&&rows.some(r=>r.length!==rows[0].length))return 'Each row must have the same number of columns.';
      n.grid=grid;n.updatedAt=Date.now();
    });
}
function displayTable(n){
  if(!n.grid)return;
  const [columns,...rows]=n.grid.split('\n').map(line=>line.split('|').map(x=>x.trim()));
  byId('noteEditor').insertAdjacentHTML('beforebegin',`<details class="panel" open><summary>Database · ${rows.length}</summary>
    <div class="filters tools" id="tableTools">${field('q','Filter','','search')}${field('column','Order by','',[['','Original'],...columns.map((c,i)=>[String(i),c])])}
    ${field('display','View','Table',['Table','Cards'])}${button('Edit','table')}</div><div id="gridOutput"></div></details>`);
  const tools=byId('tableTools');
  function update(){
    const term=tools.querySelector('input').value.toLowerCase(),sort=tools.querySelector('select').value;
    const visible=rows.filter(r=>r.join(' ').toLowerCase().includes(term));
    if(sort!=='')visible.sort((a,b)=>a[sort].localeCompare(b[sort],undefined,{numeric:true}));
    byId('gridOutput').innerHTML=tools.querySelector('[name=display]').value==='Table'?
      markdownTable([columns,...visible].map(r=>'|'+r.join('|')+'|').join('\n')):
      '<div class="today-grid">'+visible.map(row=>'<section class="panel">'+row.map((v,i)=>'<p><b>'+esc(columns[i])+'</b> '+esc(v)+'</p>').join('')+'</section>').join('')+'</div>';
  }
  tools.oninput=update;update();
}
Object.assign(actions,{
  table:()=>editTable(currentView==='paper'?data.papers.find(p=>p.id===activePaperId):currentNote()),
  pageSettings:()=>{
    const n=currentNote(),w=getWs(),excluded=new Set([n.id]);
    for(let i=0;i<w.notes.length;i++)for(const p of w.notes)if(excluded.has(p.parent))excluded.add(p.id);
    editRecord('Page settings',field('icon','Icon',n.icon,'text','maxlength="10" list="iconChoices"')+
      field('cover','Cover color',n.cover||'#91a8ec','color')+
      field('parent','Parent page',n.parent,[['','Top level'],...w.notes.filter(p=>!excluded.has(p.id)).map(p=>[p.id,p.title])]),v=>{Object.assign(n,v);});
  },
  subpage:()=>{
    const parent=currentNote(),w=getWs();
    editRecord('New subpage',field('title','Page title','','text','required'),v=>{
      const note={title:v.title,id:uid(),body:'',references:[],parent:parent.id,date:today(),updatedAt:Date.now()};
      w.notes.unshift(note);activeNoteId=note.id;logActivity(w,'Subpage · '+v.title);
    });
  }
});
