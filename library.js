const comparisonFields={methods:'Methods',population:'Population',assumptions:'Assumptions',findings:'Findings',limitations:'Limitations',gap:'Research gaps'};
function paperFields(p){
  return '<details><summary>Comparison and reading time</summary>'+
    field('readingMinutes','Estimated minutes',p.readingMinutes,'number','min="1"')+
    Object.entries(comparisonFields).map(([k,label])=>field(k,label,p[k],'textarea')).join('')+'</details>';
}
function rankDigest(papers){
  const words=(data.interests||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
  const score=p=>words.filter(s=>p.title.toLowerCase().includes(s)).length;
  return [...papers].sort((a,b)=>score(b)-score(a));
}
function renderDigestWidget(){
  const target=byId('digestWidget');
  if(!target)return;
  target.innerHTML=`<div class="panel-heading"><h2>Research digest</h2>${button('Interests','interests')}</div>`+
    digestPapers.slice(0,3).map((p,i)=>button(p.title,'digest',i,'line')).join('')+(digestPapers.length?'':empty('No recent papers available.'));
}
function libraryTools(){
  const pending=data.papers.filter(p=>p.status!=='Reviewed');
  const estimated=pending.reduce((sum,p)=>sum+Number(p.readingMinutes||0),0);
  byId('literatureView').querySelector('.page-heading').insertAdjacentHTML('afterend',
    `<div class="tools">${button('+ DOI','doi')}${button('+ PDF','pdf')}${button('Compare papers','compare')}${button('Zotero import','zotero')}${button('BibTeX','bibtex')}${button('Interests','interests')}</div>
    <p>${pending.length} unread · ${estimated} min estimated across ${pending.filter(p=>p.readingMinutes).length} timed papers</p><div id="comparison"></div>`);
}
function comparison(){
  const el=byId('comparison');
  if(el.childElementCount){el.replaceChildren();return;}
  const rows=data.papers.map(p=>[p.title,...Object.keys(comparisonFields).map(k=>p[k]||'—')]);
  el.innerHTML=`<section class="panel"><div class="tools">${field('term','Filter papers','','search')}${field('sort','Sort','Paper',['Paper',...Object.values(comparisonFields)])}</div><div class="scroll-table"><table></table></div></section>`;
  const labels=['Paper',...Object.values(comparisonFields)];
  function refresh(){
    const term=el.querySelector('input').value.toLowerCase(),index=labels.indexOf(el.querySelector('select').value);
    const list=rows.filter(row=>row.join(' ').toLowerCase().includes(term)).sort((a,b)=>a[index].localeCompare(b[index]));
    el.querySelector('table').innerHTML='<thead><tr>'+labels.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+
      list.map(row=>'<tr><td>'+button(row[0],'readPaper',data.papers[rows.indexOf(row)].id,'paper-title')+'</td>'+row.slice(1).map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  }
  el.oninput=refresh;refresh();
}
function citationData(item){
  const parts=(item.issued||item.published)?.['date-parts']?.[0]||[];
  const first=value=>Array.isArray(value)?value[0]:value;
  return {title:String(first(item.title)||''),author:item.author?.map(a=>[a.given,a.family].filter(Boolean).join(' ')||a.name).join(' and ')||'',
    doi:doiKey(item.DOI||''),journal:String(first(item['container-title'])||''),year:parts[0]||'',
    published:parts.length===3?parts.map(n=>String(n).padStart(2,'0')).join('-'):'',
    citations:(item.reference||[]).filter(r=>r.DOI).map(r=>doiKey(r.DOI))};
}
async function lookupDOI(doi,paper){
  const session=sessionNumber;
  try{
    const response=await fetch('https://api.crossref.org/works/'+encodeURIComponent(doiKey(doi)));
    if(!response.ok)throw Error();
    const meta=citationData((await response.json()).message);
    if(session!==sessionNumber)return;
    const existing=data.papers.find(p=>p.doi&&doiKey(p.doi)===meta.doi);
    if(paper&&data.papers.includes(paper)){
      paper.citations=meta.citations;saveData();actions.connections(recordKey('Paper',paper));
    }else if(existing)readPaper(existing.id);
    else editPaper('',meta);
  }catch{if(session===sessionNumber)toast('Crossref lookup failed. Check the DOI or add the paper manually.');}
}
async function zoteroImport(file,valid){
  const items=JSON.parse(await file.text());
  if(!valid())return;
  if(!Array.isArray(items))throw Error('Choose a Zotero CSL JSON export.');
  const rows=[],seen=new Set();
  for(const item of items){
    const p=citationData(item),key=p.doi||p.title.toLowerCase();
    if(!p.title||seen.has(key)||data.papers.some(x=>p.doi?doiKey(x.doi||'')===p.doi:x.title.toLowerCase()===key))continue;
    seen.add(key);rows.push({...p,id:uid(),status:'Inbox',projects:[],notes:'',url:safeExternalUrl(item.URL||'')||''});
  }
  if(!rows.length)return toast('No new papers found.');
  editRecord('Import '+rows.length+' Zotero records',field('workspace','Workspace','',[['','Unassigned'],...workspaceOptions()]),v=>{
    for(const row of rows)if(v.workspace)row.projects=[v.workspace];
    data.papers.unshift(...rows);
  });
}
function exportBib(){
  const clean=s=>String(s).replace(/[{}\\\r\n]/g,' ').replace(/[%&#_$]/g,'\\$&');
  const text=data.papers.map((p,i)=>{
    const fields={title:p.title,author:p.author,journal:p.journal,year:p.published?.slice(0,4)||p.year,doi:p.doi,url:p.url};
    return '@article{juno'+(i+1)+',\n'+Object.entries(fields).filter(([,v])=>v).map(([k,v])=>'  '+k+' = {'+clean(v)+'}').join(',\n')+'\n}';
  }).join('\n\n');
  downloadFile(new Blob([text],{type:'text/plain'}),'juno.bib');
}
let reader=null;
function resetReader(){
  reader?.doc.destroy();
  reader=null;
}
async function loadPDF(file,valid){
  const base='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
  const pdf=await import(base+'pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
  const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
  if(!valid()){doc.destroy();return;}
  return doc;
}
async function pdfMetadata(file,valid){
  const doc=await loadPDF(file,valid);
  if(!doc)return;
  try{
    const {info}=await doc.getMetadata(),text=await (await doc.getPage(1)).getTextContent();
    const page=text.items.map(x=>x.str).join(' ');
    const doi=page.match(/10\.\d{4,9}\/[^\s]+/i)?.[0]?.replace(/[.,;]+$/,'')||'';
    const estimate=Math.ceil(doc.numPages*page.split(/\s+/).length/220);
    if(!valid()){doc.destroy();return;}
    const source={title:info.Title||file.name.replace(/\.pdf$/i,''),author:info.Author,doi,readingMinutes:estimate||'',pdfDocument:doc};
    editPaper('',source);
    byId('recordDialog').addEventListener('close',()=>{if(source.pdfDocument)source.pdfDocument.destroy();},{once:true});
  }catch(error){doc.destroy();throw error;}
}
function prepareReader(p){
  const article=byId('paperView').querySelector('article');
  article.insertAdjacentHTML('afterbegin',`<div class="tools">${button('Open local PDF','openPDF')}${linkButton('Paper',p)}
    ${p.doi?button('Find citations','citations'):''}${button('Capture gap','paperGap')}</div>`);
  displayTable(p);
  if(reader?.id===p.id)showReader(p);
}
function showReader(p){
  const state=reader,view=byId('paperView');
  const fingerprint=state.doc.fingerprints[0];
  view.querySelector('.pdf-pane')?.remove();
  view.insertAdjacentHTML('afterbegin',`<aside class="pdf-pane panel">
    <div class="tools"><button class="soft" id="prevPDF">‹</button><small id="pdfCount"></small><button class="soft" id="nextPDF">›</button>
    <button class="soft" id="textPDF">Select text</button><button class="soft" id="markPDF" hidden>Highlight</button>
    <button class="soft" id="closePDF">Close</button></div><div id="pdfBody"></div></aside>`);
  const pane=byId('pdfBody');
  let generation=0,raw='';
  async function draw(){
    const ticket=++generation;
    byId('pdfCount').textContent=state.page+' / '+state.doc.numPages;
    byId('textPDF').textContent=state.text?'Page image':'Select text';
    byId('markPDF').hidden=!state.text;
    byId('prevPDF').disabled=state.page<=1;byId('nextPDF').disabled=state.page>=state.doc.numPages;
    pane.textContent='Loading…';
    try{
      const page=await state.doc.getPage(state.page);
      if(state.text){
        raw=(await page.getTextContent()).items.map(x=>x.str).join(' ');
        if(ticket!==generation)return;
        pane.textContent=raw;
        for(const h of p.highlights||[]){
          if(h.documentKey!==fingerprint||h.page!==state.page||!h.quote)continue;
          const part=Array.from(pane.childNodes).find(n=>n.nodeType===3&&n.data.includes(h.quote));
          if(!part)continue;
          const tail=part.splitText(part.data.indexOf(h.quote));
          tail.splitText(h.quote.length);
          const mark=document.createElement('mark');
          mark.textContent=h.quote;tail.replaceWith(mark);
        }
      }else{
        const canvas=document.createElement('canvas'),viewport=page.getViewport({scale:1.55});
        canvas.width=viewport.width;canvas.height=viewport.height;
        await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        if(ticket===generation)pane.replaceChildren(canvas);
      }
    }catch{if(pane.isConnected)pane.textContent='Could not display this page.';}
  }
  function move(delta){
    state.page+=delta;
    p.bookmark={documentKey:fingerprint,page:state.page,total:state.doc.numPages};
    saveData();pane.scrollTop=0;draw();
  }
  byId('prevPDF').onclick=()=>move(-1);
  byId('nextPDF').onclick=()=>move(1);
  byId('textPDF').onclick=()=>{state.text=!state.text;draw();};
  byId('closePDF').onclick=()=>{resetReader();view.querySelector('.pdf-pane').remove();};
  byId('markPDF').onmousedown=e=>e.preventDefault();
  byId('markPDF').onclick=()=>{
    const selection=getSelection(),quote=selection.toString().trim();
    if(!quote||!pane.contains(selection.anchorNode)||!pane.contains(selection.focusNode)||!raw.includes(quote))return toast('Select a passage in this PDF first.');
    (p.highlights||=[]).push({documentKey:fingerprint,page:state.page,quote});
    p.notes=(p.notes||'')+'\n\n> p. '+state.page+' · '+quote;
    p.updatedAt=Date.now();saveData();renderPaper();
  };
  draw();
}
Object.assign(actions,{
  compare:comparison,zotero:()=>pickFile('.json',zoteroImport),bibtex:exportBib,
  interests:()=>editRecord('Digest interests',field('topics','Comma-separated title keywords',data.interests),v=>{
    data.interests=v.topics;renderResearchDigest(digestPapers);
  }),
  doi:()=>editRecord('Crossref lookup',field('doi','DOI or DOI URL','','text','required'),v=>{lookupDOI(v.doi);}),
  pdf:()=>pickFile('.pdf',pdfMetadata),
  openPDF:()=>{
    const id=activePaperId;
    pickFile('.pdf',async(file,valid)=>{
      const doc=await loadPDF(file,valid);
      if(!doc)return;
      if(currentView!=='paper'||activePaperId!==id){doc.destroy();return;}
      const bookmark=data.papers.find(p=>p.id===id)?.bookmark;
      const page=bookmark?.documentKey===doc.fingerprints[0]?bookmark.page:1;
      resetReader();reader={id,doc,page,text:false};renderPaper();
    });
  },
  citations:()=>{const p=data.papers.find(x=>x.id===activePaperId);lookupDOI(p.doi,p);},
  paperGap:()=>{
    const p=data.papers.find(x=>x.id===activePaperId);
    if(!data.workspaces.length)return openWorkspaceModal();
    editRecord('Research gap',field('title','Open question',p.gap,'text','required')+field('workspace','Workspace',p.projects[0],workspaceOptions()),v=>{
      const item={...v,id:uid(),kind:'Gap',state:'Open',updatedAt:Date.now()};
      data.registry.unshift(item);
      data.edges.push({id:uid(),from:recordKey('Gap',item),to:recordKey('Paper',p),relation:'Source'});
      p.gap=v.title;logActivity(getWs(v.workspace),'Gap · '+v.title);
    });
  }
});
