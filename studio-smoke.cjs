// Run from the checkout with Node 22+ and Chrome. No account or real data.
const fs=require('node:fs'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path');
const server=http.createServer((req,res)=>{
 const f=req.url.slice(1)||'index.html';
 if(!/^[\w.-]+\.(js|css|html)$/.test(f)||!fs.existsSync(f))return res.writeHead(404).end();
 res.setHeader('content-type',f.endsWith('css')?'text/css':f.endsWith('js')?'application/javascript':'text/html; charset=utf-8');
 res.end(f==='supabase-config.js'?'':fs.readFileSync(f));
}).listen(0,'127.0.0.1',async()=>{
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'juno-smoke-'));
const chrome=cp.spawn(process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless','--window-size=1440,1000','--no-first-run','--disable-background-networking','--remote-debugging-pipe','--user-data-dir='+profile],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let buf='',id=0,sessionId,cb={},failures=0;
chrome.stdio[4].setEncoding('utf8').on('data',d=>{
 const parts=(buf+d).split('\0');buf=parts.pop();
 for(const p of parts){const m=JSON.parse(p);if(m.id)cb[m.id](m.result||m.error);if(m.method==='Runtime.exceptionThrown'){failures++;console.error(m.params.exceptionDetails.exception?.description)}}
});
function call(method,params={}){return new Promise(r=>{cb[++id]=r;chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})}
const timer=setTimeout(()=>{chrome.kill();process.exit(1)},process.env.JUNO_LIVE_FEED?150000:45000);
try{
const {targetId}=await call('Target.createTarget',{url:'about:blank'});
sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
await call('Runtime.enable');await call('Network.enable');await call('Network.setBlockedURLs',{urls:['https://fonts.*','https://cdn.jsdelivr.net/npm/@supabase/*',...(process.env.JUNO_LIVE_FEED?[]:['https://api.crossref.org/*','https://www.ebi.ac.uk/*']),'https://api.open-meteo.com/*']});
await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});
await new Promise(r=>setTimeout(r,1400));
const run=async fn=>{const out=await call('Runtime.evaluate',{expression:'('+fn+')()',awaitPromise:true,returnByValue:true});if(out.exceptionDetails){failures++;console.error(out.exceptionDetails.exception.description)}else console.log(out.result.value)};
if(process.env.JUNO_LIVE_FEED){
  await run(async()=>{
    openView('feed');
    for(let i=0;i<80&&feed.loading;i++)await new Promise(r=>setTimeout(r,500));
    const summary=[today(),feed.notice,feed.rows.length,digestPapers.length,...new Set(feed.rows.map(r=>r.source))];
    if(!digestPapers.length)return summary;
    const old=window.confirm;window.confirm=()=>true;
    try{semanticFeed();}finally{window.confirm=old;}
    for(let i=0;i<150&&feed.worker;i++)await new Promise(r=>setTimeout(r,500));
    return [...summary,feed.modelStatus,feed.similarities.size];
  });
}
await run(()=>{
  if(hasCloudConfig()||data.workspaces.length!==6)throw Error('Local mode or workspaces');
  return ['Local dashboard',byId('widgets').childElementCount];
});
await run(()=>{
  const w=activeWorkspaces()[0],t={id:uid(),title:'Run',repeat:'Monthly',dueDate:'2028-01-31',done:false},other={id:uid(),title:'Prepare',done:false};
  w.tasks.push(t,other);t.requires=other.id;
  if(setTaskDone(w,t,true))throw Error('Blocked');
  setTaskDone(w,other,true);setTaskDone(w,t,true);setTaskDone(w,t,false);setTaskDone(w,t,true);
  if(w.tasks.at(-1).dueDate!=='2028-02-29'||w.tasks.length-w.tasks.indexOf(t)!==3)throw Error('Repeat');
  openTaskEditor(w.id,t.id);closeTaskEditor();
  byId('startTimer').requestSubmit();actions.pause();actions.pause();data.running.end-=65000;finishFocus();
  if(!data.sessions.length)throw Error('Focus');
  return 'Dependencies, leap year, repeat idempotence, timer';
});
await run(()=>{
  openView('studio');editEntry('Hypothesis');
  const dialog=byId('recordDialog');
  dialog.querySelector('[name=title]').value='Example';
  dialog.querySelector('form').requestSubmit();
  const key=recordKey('Hypothesis',data.registry[0]);connect(key);
  dialog.querySelector('[name=target]').selectedIndex=1;dialog.querySelector('form').requestSubmit();
  actions.connections(key);
  if(document.querySelectorAll('.map g').length!==2)throw Error('Links');
  actions.studioTab('Assistant');
  byId('assistantForm').querySelector('[name=source]').click();
  if(!byId('prompt').textContent.includes('[1]'))throw Error('Prompt');
  actions.studioTab('Logbook');
  return 'Research, graph, assistant prompt, logbook';
});
await run(()=>{
  const w=activeWorkspaces()[0];
  openWorkspace(w.id);activeTab='notes';activeNoteId=w.notes[0].id;renderDetail();
  actions.subpage();const form=byId('recordDialog').querySelector('form');form.elements.title.value='Subpage';form.requestSubmit();
  if(!currentNote().parent)throw Error('Parent');
  actions.table();byId('recordDialog').querySelector('form').requestSubmit();
  if(!byId('gridOutput').querySelector('table'))throw Error('Database');
  if(!renderMarkdown('Introduction\n| A | B |\n|---|---|\n| C | D |\nAfter').includes('<table>'))throw Error('Preview');
  return 'Subpages, database and table';
});
await run(async()=>{
  openView('literature');
  await zoteroImport(new Blob([JSON.stringify([{title:'Trial',DOI:'10.000/example',author:[{family:'Test'}]}])]),()=>true);
  byId('recordDialog').querySelector('form').requestSubmit();comparison();
  readPaper(data.papers[0].id);
  if(!byId('pageBlocks'))throw Error('Reading page');
  validateBackup(JSON.parse(JSON.stringify(data)));
  return 'Zotero import, comparison, reading page, backup schema';
});
await run(async()=>{
  const results=[];
  for(const path of ['ical.js@2.2.1/dist/ical.min.js','pdfjs-dist@4.10.38/build/pdf.min.mjs']){
    try{const x=await import('https://cdn.jsdelivr.net/npm/'+path);results.push([path,typeof (x.getDocument||x.default?.Event)])}
    catch(e){results.push(e.message)}
  }
  return results;
});
await run(async()=>{
  const date=today().replaceAll('-','');
  await importCalendar(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:test\r\nDTSTART:'+date+'T100000\r\nDTEND:'+date+'T110000\r\nRRULE:FREQ=WEEKLY;COUNT=3\r\nSUMMARY:Seminar\r\nEND:VEVENT\r\nEND:VCALENDAR']),()=>true);
  byId('recordDialog').querySelector('form').requestSubmit();
  if(data.blocks.filter(b=>b.title==='Seminar').length!==3)throw Error('ICS');
  return 'Recurring calendar import';
});
await run(async()=>{
  const text='BT /F1 14 Tf 40 400 Td (Sample evidence) Tj ET';
  const parts=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 500] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length '+text.length+' >>\nstream\n'+text+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let pdf='%PDF-1.4\n',xref='xref\n0 6\n0000000000 65535 f \n';
  parts.forEach((v,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+v+'\nendobj\n';});
  pdf+=xref+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n';
  await pdfMetadata(new File([pdf],'evidence.pdf',{type:'application/pdf'}),()=>true);
  byId('recordDialog').querySelector('form').requestSubmit();
  await Promise.resolve();
  if(!reader||reader.id!==activePaperId)throw Error('PDF did not open after import');
  const wait=async test=>{for(let i=0;i<60&&!test();i++)await new Promise(r=>setTimeout(r,50));if(!test())throw Error('Reader timeout '+byId('pdfBody').innerText)};
  await wait(()=>byId('pdfBody').querySelector('canvas'));
  byId('textPDF').click();await wait(()=>byId('pdfBody').textContent.includes('evidence'));
  getSelection().selectAllChildren(byId('pdfBody'));byId('markPDF').click();
  await wait(()=>byId('pdfBody').querySelector('mark'));
  if(!data.papers[0].notes.includes('Sample evidence')||data.papers[0].pdfDocument)throw Error('No highlight');
  byId('closePDF').click();return 'PDF page, text selection and saved highlights';
});
await run(async()=>{
  openView('home');
  const snapshot=structuredClone(data),w=snapshot.workspaces[0];
  const key=recordKey('Task',w.tasks[0],w);
  snapshot.edges.push({id:uid(),from:key,to:recordKey('Paper',snapshot.papers[0]),relation:'Related'});
  w.name+=' revised';snapshot.papers[0].title+=' revised';
  const previous=confirm;window.confirm=()=>true;
  try{await importBackup(new Blob([JSON.stringify(snapshot)]));}finally{window.confirm=previous}
  const edge=data.edges.at(-1),nodes=catalogue();
  if(!nodes.find(n=>n.key===edge.from)?.w.name.includes('revised')||!nodes.find(n=>n.key===edge.to)?.item.title.includes('revised'))throw Error('Incorrect restored links');
  return 'Backup preserves both copies and remaps edges';
});
await run(()=>{
  openView('home');customize();
  const form=byId('recordDialog').querySelector('form');
  form.elements.agenda.value='Hidden';form.requestSubmit();
  if(!byId('agenda').hidden)throw Error('Widget hiding');
  openView('planner');actions.range('Month');
  if(!document.querySelector('#plannerView [data-action=calendarIn]'))throw Error('Calendar tools');
  openView('insights');actions.review('-7');
  if(!document.querySelector('#insightsView [data-action=report]'))throw Error('Reports');
  return 'Layout and view navigation';
});
await run(async()=>{
  openView('experiments');editExperiment('');
  const dialog=byId('recordDialog'),f=dialog.querySelector('form');
  f.elements.title.value='Run A';f.elements.next.value='Compare results';f.elements.job.value='42';
  f.requestSubmit();await Promise.resolve();
  byId('runView').querySelector('[data-action=runTask]').click();
  dialog.querySelector('form').requestSubmit();
  if(!byId('runView').querySelector('[data-action=record]'))throw Error('Missing follow-up');
  openView('studio');actions.studioTab('Assistant');
  const form=byId('assistantForm'),old=window.fetch;
  try{
    form.querySelector('[name=source]').click();
    const expected=byId('prompt').textContent;
    window.fetch=async(url,request)=>{
      if(url!=='http://127.0.0.1:11434/api/chat'||JSON.parse(request.body).messages[0].content!==expected)throw Error('Unexpected request');
      return Response.json({message:{content:'Example [1]'}});
    };
    await form.onsubmit({preventDefault(){}});
    if(byId('answer').textContent!=='Example [1]'||!byId('citations').querySelector('button'))throw Error('Assistant');
  }finally{window.fetch=old;}
  return 'Experiment follow-up, assistant with simulated local model';
});
await run(()=>{
  openView('home');data.running={id:uid(),title:'Timer',seconds:120,end:Date.now()+10000};
  renderTimer();
  if(!byId('remaining').textContent.startsWith('00:'))throw Error('Timer display');
  data.running.end=Date.now()-1;tickFocus();
  if(data.running||data.sessions[0].seconds!==120)throw Error('Timer end');
  openView('studio');actions.studioTab('Register');
  actions.capture();const form=byId('recordDialog').querySelector('form');
  form.elements.type.value='Idea';form.elements.title.value='Test idea';form.requestSubmit();
  if(data.registry[0].kind!=='Idea')throw Error('Capture');
  if(!summaryText(true).includes('Test idea'))throw Error('Report');
  validateBackup(JSON.parse(JSON.stringify(data)));
  return 'Timer expiry, capture, monthly report and schema';
});
await run(async()=>{
  const original=window.fetch;
  const first=feedSince();
  const valid={DOI:'10.1010/a',title:['Genome-wide association results'],published:{'date-parts':[first.split('-').map(Number)]}};
  const euro={doi:'10.1010/A',title:valid.title[0],abstractText:'Polygenic adaptation',firstPublicationDate:first};
  const seen=[];
  window.fetch=async url=>{
    seen.push(decodeURIComponent(url));
    if(url.includes('crossref.org'))return Response.json({message:{items:[valid]}});
    return Response.json({resultList:{result:[euro,{...euro,title:'GWAS today',doi:'10.1010/b',firstPublicationDate:today()},
      {...euro,title:'GWAS prior',doi:'10.1010/old',firstPublicationDate:shiftDay(first,-1)},
      {...euro,title:'GWAS future',doi:'10.1010/future',firstPublicationDate:shiftDay(today(),1)}]}});
  };
  try{
    openView('feed');await loadResearchDigest(true);
    if(digestPapers.length!==2||seen.some(url=>!url.includes(first)||!url.includes(today())||url.includes('Urban Heat')))throw Error('Feed range or privacy');
    const key='10.1010/a',merged=digestPapers.find(p=>p.doi===key);
    if(!merged.source.includes('+')||merged.hits.length<2)throw Error('Metadata merge');
    actions.feedMode('Newest');
    if(document.querySelector('.feed-card time').dateTime!==today())throw Error('Feed sort');
    actions.togglePaper(key);
    if(document.querySelectorAll('.feed-card').length!==1)throw Error('Dismiss');
    actions.togglePaper(key);actions.feedSave(key);
    byId('recordDialog').querySelector('form').requestSubmit();await Promise.resolve();
    if(digestPapers.some(x=>x.doi===key)||currentView!=='paper')throw Error('Feed save');
    return '30-day boundary, duplicate metadata, relevance, newest, hide, save';
  }finally{window.fetch=original;}
});
for(const width of [1440,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:840,deviceScaleFactor:1,mobile:width<600});
  await run(()=>{
    const results=[];
    for(const view of ['home','feed','planner','studio','insights','literature','notebook','experiments']){
      openView(view);results.push([view,document.body.scrollWidth-innerWidth]);
    }
    if(results.some(([,overflow])=>overflow>0))throw Error(JSON.stringify(results));
    return results;
  });
}
if(process.env.JUNO_SCREENSHOT){
  await call('Emulation.setDeviceMetricsOverride',{width:1450,height:1000,deviceScaleFactor:1,mobile:false});
  await run(()=>{data.layout=[];openView('home');window.scrollTo(0,0);return 'Snapshot';});
  const image=await call('Page.captureScreenshot',{format:'jpeg',quality:75,clip:{x:0,y:0,width:1450,height:1000,scale:0.65}});
  fs.writeFileSync(path.join(os.tmpdir(),'juno-layout.jpg'),Buffer.from(image.data,'base64'));
}
if(failures)process.exitCode=1;
}finally{clearTimeout(timer);chrome.kill();server.close()}
});
