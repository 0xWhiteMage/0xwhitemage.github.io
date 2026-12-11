const refs={
  grid:document.getElementById('grid'),
  featured:document.getElementById('featured'),
  featuredGrid:document.getElementById('featured-grid'),
  query:document.getElementById('q'),
  zone:document.getElementById('zone'),
  depth:document.getElementById('depth'),
  resultCount:document.getElementById('result-count'),
  loading:document.getElementById('loading-state'),
  empty:document.getElementById('empty-state'),
  clear:document.getElementById('clear-filters'),
  statZones:document.getElementById('stat-zones'),
  statAverage:document.getElementById('stat-average'),
  statAverageLabel:document.getElementById('stat-average-label'),
  loadEvidence:document.getElementById('load-evidence'),
  dialog:document.getElementById('preview-dialog'),
  previewKicker:document.getElementById('preview-kicker'),
  previewTitle:document.getElementById('preview-title'),
  previewScreen:document.getElementById('preview-screen'),
  previewState:document.getElementById('preview-state'),
  closePreview:document.getElementById('close-preview'),
  methodDialog:document.getElementById('method-dialog'),
   closeMethod:document.getElementById('close-method'),
   closeMethodInline:document.getElementById('close-method-inline'),
   logsDialog:document.getElementById('logs-dialog'),
   closeLogs:document.getElementById('close-logs'),
   logsKicker:document.getElementById('logs-kicker'),
   logsTitle:document.getElementById('logs-title'),
   logsContent:document.getElementById('logs-content')
};

const state={demos:[],benchmark:null,query:'',zone:'',depth:''};
function compareById(a,b){return a.id.localeCompare(b.id,undefined,{numeric:true});}
function resetLogsScroll(){refs.logsContent.parentElement.scrollTop=0;}

// Do not let an old anchor or browser restoration jump into the catalog on load.
if('scrollRestoration' in history) history.scrollRestoration='manual';
if(location.hash){
  history.replaceState(null,document.title,location.pathname+location.search);
  window.scrollTo(0,0);
}

function pathFor(d){return `demos/${d.id}-${d.slug}/`;}
function evidenceForId(id){return state.benchmark&&state.benchmark.items&&state.benchmark.items[id];}
function labelFor(value){return value.charAt(0).toUpperCase()+value.slice(1);}

function addText(parent,className,text){const node=document.createElement('span');node.className=className;node.textContent=text;parent.append(node);return node;}

function display(value){return value===null||value===undefined||value===''?'not measured':String(value);}
function displayBool(value){return value===true?'passed':value===false?'failed':'not measured';}
function makeLogSection(title, rows){
  const section=document.createElement('section');section.className='log-section';
  const heading=document.createElement('h3');heading.textContent=title;section.append(heading);
  const list=document.createElement('dl');list.className='log-facts';
  rows.forEach(([label,value])=>{const term=document.createElement('dt');term.textContent=label;const detail=document.createElement('dd');detail.textContent=display(value);list.append(term,detail);});
  section.append(list);return section;
}
function appendRawRound(parent,round,label){
  const item=document.createElement('details');item.className='log-round';
  const summary=document.createElement('summary');summary.textContent=`${label}: ${round.status||'unknown'}`;item.append(summary);
  const copy=document.createElement('pre');copy.textContent=JSON.stringify({source_sha256:round.source_sha256,failure_categories:round.functional&&round.functional.failure_categories,actions:round.functional&&round.functional.actions,repair:round.repair,runtime:round.runtime&&{checks:round.runtime.checks,page_errors:round.runtime.page_errors,console_errors:round.runtime.console_errors,dialogs:round.runtime.dialogs}},null,2);item.append(copy);parent.append(item);
}
async function openLogs(d){
  resetLogsScroll();
  if(!state.benchmark){
    await loadBenchmark();
  }
  const evidence=evidenceForId(d.id);
  refs.logsKicker.textContent=`${d.id} / ${labelFor(d.excel)} / evidence`;
  refs.logsTitle.textContent=d.title;
  refs.logsContent.replaceChildren();
  if(!evidence){const empty=document.createElement('p');empty.className='preview-loading';empty.textContent='Evidence has not been loaded yet.';refs.logsContent.append(empty);}
  else{
    const generation=evidence.generation||{};
    const functional=evidence.functional||{};
    const repairTokens=evidence.functional_repair_tokens||{};
    refs.logsContent.append(
      makeLogSection('Result',[
        ['Model target',evidence.model_target||generation.model_target||'MiniCPM5-2B-0822'],
        ['Model verified',displayBool(evidence.model_verified??generation.model_verified)],
        ['Generation provenance',generation.provenance],
        ['Runtime smoke',displayBool(evidence.runtime_pass)],
        ['Functional first state',functional.status],
        ['Self-repair first round',evidence.self_repair_first_functional_round],
        ['Functional source',evidence.functional_generation&&evidence.functional_generation.source_provenance],
        ['Semantic correctness','not measured']
      ]),
      makeLogSection('Generation',[
        ['Generation rounds',evidence.attempts],
        ['Accepted round',generation.accepted_attempt],
        ['Prompt tokens',generation.accepted_prompt_tokens],
        ['Completion tokens',generation.accepted_completion_tokens],
        ['Reasoning tokens',generation.accepted_reasoning_tokens],
        ['Request time',generation.accepted_request_s===null||generation.accepted_request_s===undefined?'not measured':`${generation.accepted_request_s}s`],
        ['Model returned',generation.api_model]
      ]),
      makeLogSection('Functional audit',[
        ['Current repair session',evidence.functional_session_id],
        ['Audit session',evidence.functional_audit_session_id],
        ['Session kind',evidence.functional_session_kind||evidence.functional_audit_session_kind],
        ['Session model turns',evidence.functional_generation&&evidence.functional_generation.repair_calls],
        ['Successful candidate turns',evidence.functional_generation&&evidence.functional_generation.successful_repair_calls],
        ['Unchanged candidate turns',Array.isArray(evidence.functional_sessions)?evidence.functional_sessions.reduce((total,session)=>total+(session.rounds||[]).filter(round=>round.repair&&!round.repair.candidate_changed).length,0):'not measured'],
        ['Total recorded sessions',Array.isArray(evidence.functional_sessions)?evidence.functional_sessions.length:'not measured'],
        ['Audit rounds',evidence.functional_rounds?evidence.functional_rounds.length:'not measured'],
        ['First functional round',evidence.first_functional_round],
        ['Audit time',evidence.functional_total_s===null||evidence.functional_total_s===undefined?'not measured':`${evidence.functional_total_s}s`],
        ['Repair calls',evidence.functional_repair_rounds],
        ['Repair prompt tokens',repairTokens.prompt_tokens],
        ['Repair completion tokens',repairTokens.completion_tokens],
        ['Repair total tokens',repairTokens.total_tokens],
        ['Controls exercised',functional.coverage&&functional.coverage.controls_exercised],
        ['Setup controls',functional.coverage&&functional.coverage.setup_controls],
        ['Buttons exercised',functional.coverage&&functional.coverage.buttons_exercised],
        ['Disabled buttons skipped',functional.coverage&&functional.coverage.disabled_buttons_skipped],
        ['Meaningful outcomes',functional.coverage&&functional.coverage.meaningful_actions]
      ])
    );
    if(Array.isArray(evidence.functional_sessions)&&evidence.functional_sessions.length){
      const sessions=document.createElement('section');sessions.className='log-section';const heading=document.createElement('h3');heading.textContent='All sessions and turns';sessions.append(heading);
      evidence.functional_sessions.forEach(session=>{const item=document.createElement('details');item.className='log-session';const summary=document.createElement('summary');summary.textContent=`${session.session_kind||'session'} / ${session.session_id||'unlabeled'}: first state ${display(session.first_functional_round)}`;item.append(summary);const copy=document.createElement('pre');copy.textContent=JSON.stringify({session_id:session.session_id,session_kind:session.session_kind,first_functional_round:session.first_functional_round,repair_tokens:session.repair_tokens,repair_calls:session.repair_calls,total_s:session.total_s},null,2);item.append(copy);(session.rounds||[]).forEach((round,index)=>appendRawRound(item,round,`Turn ${round.round||index+1}`));sessions.append(item);});
      refs.logsContent.append(sessions);
    }
    if(Array.isArray(evidence.functional_rounds)){
      const rounds=document.createElement('section');rounds.className='log-section';const heading=document.createElement('h3');heading.textContent='Round details';rounds.append(heading);
      evidence.functional_rounds.forEach(round=>{const item=document.createElement('details');item.className='log-round';const summary=document.createElement('summary');summary.textContent=`Round ${round.round}: ${round.status||'unknown'}`;item.append(summary);const copy=document.createElement('pre');copy.textContent=JSON.stringify({failure_categories:round.functional&&round.functional.failure_categories,actions:round.functional&&round.functional.actions,repair:round.repair,runtime:round.runtime&&{checks:round.runtime.checks,page_errors:round.runtime.page_errors,console_errors:round.runtime.console_errors,dialogs:round.runtime.dialogs}},null,2);item.append(copy);rounds.append(item);});
      refs.logsContent.append(rounds);
    }
  }
  if(typeof refs.logsDialog.showModal==='function') refs.logsDialog.showModal();else refs.logsDialog.setAttribute('open','');
  resetLogsScroll();
}

function makeCard(d,featured=false){
  const card=document.createElement('article');
  card.className=`demo-card${featured?' featured-card':''}`;

  const top=document.createElement('div');top.className='card-top';
  addText(top,'card-number',d.id);
  addText(top,'card-zone',labelFor(d.excel));
  card.append(top);

  const poster=document.createElement('img');
  poster.className='card-poster';poster.loading='lazy';poster.decoding='async';poster.alt='';
  poster.src=`assets/thumbs/${d.id}-${d.slug}.webp`;card.append(poster);

  const title=document.createElement('h4');title.className='card-title';title.textContent=d.title;card.append(title);

  const bottom=document.createElement('div');bottom.className='card-bottom';
  const details=document.createElement('span');details.className='card-depth';
  const evidence=evidenceForId(d.id);
  const validationSeconds=evidence&&evidence.runtime_checks&&evidence.runtime_checks.validation_s;
  details.textContent=typeof validationSeconds==='number'?`${d.depth} · ${validationSeconds}s smoke`:(d.slot==='FEATURED'?'FEATURED':d.depth);
  bottom.append(details);

   const actions=document.createElement('div');actions.className='card-actions';
   const preview=document.createElement('button');preview.type='button';preview.className='card-action card-action-preview';preview.textContent='Preview';
   preview.addEventListener('click',()=>openPreview(d));
   const logs=document.createElement('button');logs.type='button';logs.className='card-action card-action-logs';logs.textContent='Logs';
   logs.addEventListener('click',()=>openLogs(d));
   actions.append(logs,preview);
  bottom.append(actions);card.append(bottom);
  return card;
}

function populateZones(){
  const zones=[...new Set(state.demos.map(d=>d.excel))].sort();
  refs.zone.replaceChildren(new Option('All zones',''));
  zones.forEach(value=>refs.zone.append(new Option(labelFor(value),value)));
  refs.statZones.textContent=zones.length;
}

function matches(d){
  const term=state.query.trim().toLowerCase();
  const haystack=`${d.id} ${d.title} ${d.slug} ${d.excel} ${d.depth}`.toLowerCase();
  return (!term||haystack.includes(term))&&(!state.zone||d.excel===state.zone)&&(!state.depth||(state.depth==='FEATURED'?d.slot==='FEATURED':d.depth.includes('L3')));
}

function render(){
  const visible=state.demos.filter(matches).sort(compareById);
  refs.grid.replaceChildren(...visible.map(d=>makeCard(d)));
  refs.empty.hidden=visible.length!==0;
  refs.resultCount.textContent=`${visible.length} ${visible.length===1?'proof':'proofs'} shown`;
  const filtering=Boolean(state.query.trim()||state.zone||state.depth);
  refs.featured.hidden=filtering;
}

function renderFeatured(){
  const picks=state.demos.filter(d=>d.slot==='FEATURED').sort(compareById);
  refs.featuredGrid.replaceChildren(...picks.map(d=>makeCard(d,true)));
  refs.featured.hidden=picks.length===0;
}

function showError(message){
  refs.loading.hidden=true;
  refs.grid.replaceChildren();
  const error=document.createElement('p');error.className='loading-state';error.textContent=message;refs.grid.append(error);
  refs.resultCount.textContent='Catalog unavailable';
}

async function loadDemos(){
  try{
    const response=await fetch('data/demos.json');
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    state.demos=await response.json();
    refs.loading.hidden=true;
    document.getElementById('stat-builds').textContent=state.demos.length;
    document.getElementById('collection-note').textContent=`${state.demos.length} proofs / sorted by ID`;
    populateZones();renderFeatured();render();
  }catch(error){
    showError('The catalog could not be loaded. Open the repository and try again.');
    console.error(error);
  }
}

async function loadBenchmark(){
  if(state.benchmark) return;
  refs.loadEvidence.disabled=true;refs.loadEvidence.textContent='loading…';
  try{
    const response=await fetch('data/benchmark.json');
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    state.benchmark=await response.json();
    const summary=state.benchmark.summary;
    const runtimeAverage=summary&&summary.runtime_avg_validation_s;
    refs.statAverage.textContent=typeof runtimeAverage==='number'?`${runtimeAverage}s`:'—';
    refs.statAverageLabel.textContent=summary?`${summary.runtime_smoke_pass}/${summary.runtime_validated} smoke passes · average load`:'Evidence unavailable';
    refs.loadEvidence.remove();
    render();
  }catch(error){
    refs.loadEvidence.disabled=false;refs.loadEvidence.textContent='try again';
    console.error(error);
  }
}

function openPreview(d){
  refs.previewKicker.textContent=`${d.id} / ${labelFor(d.excel)} / ${d.depth}`;
  refs.previewTitle.textContent=d.title;
  refs.previewScreen.replaceChildren();
  const loading=document.createElement('p');loading.className='preview-loading';loading.textContent='Opening build…';refs.previewScreen.append(loading);
  const frame=document.createElement('iframe');frame.title=`${d.title} preview`;frame.loading='eager';frame.src=pathFor(d);
  frame.addEventListener('load',()=>loading.remove(),{once:true});
  refs.previewScreen.append(frame);
  refs.previewState.textContent='One preview at a time. It unloads when closed.';
  if(typeof refs.dialog.showModal==='function') refs.dialog.showModal();else refs.dialog.setAttribute('open','');
}

function closePreview(){
  if(refs.dialog.open&&typeof refs.dialog.close==='function'){refs.dialog.close();return;}
  refs.dialog.removeAttribute('open');
  refs.previewScreen.replaceChildren();
  const message=document.createElement('p');message.className='preview-loading';message.textContent='Choose a proof to begin.';refs.previewScreen.append(message);
}

function openMethod(){
  if(typeof refs.methodDialog.showModal==='function') refs.methodDialog.showModal();
  else refs.methodDialog.setAttribute('open','');
}

function closeMethod(){
  if(refs.methodDialog.open&&typeof refs.methodDialog.close==='function'){refs.methodDialog.close();return;}
  refs.methodDialog.removeAttribute('open');
}

function closeLogs(){
  if(refs.logsDialog.open&&typeof refs.logsDialog.close==='function') refs.logsDialog.close();else refs.logsDialog.removeAttribute('open');
  resetLogsScroll();
}

[refs.query,refs.zone,refs.depth].forEach(control=>control.addEventListener('input',()=>{
  state.query=refs.query.value;state.zone=refs.zone.value;state.depth=refs.depth.value;render();
}));
refs.clear.addEventListener('click',()=>{refs.query.value='';refs.zone.value='';refs.depth.value='';state.query='';state.zone='';state.depth='';render();});
refs.loadEvidence.addEventListener('click',loadBenchmark);
refs.closePreview.addEventListener('click',closePreview);
refs.dialog.addEventListener('close',closePreview);
refs.dialog.addEventListener('click',event=>{if(event.target===refs.dialog) closePreview();});
document.querySelectorAll('[data-open-method]').forEach(button=>button.addEventListener('click',openMethod));
refs.closeMethod.addEventListener('click',closeMethod);
refs.closeMethodInline.addEventListener('click',closeMethod);
refs.methodDialog.addEventListener('close',closeMethod);
refs.methodDialog.addEventListener('click',event=>{if(event.target===refs.methodDialog) closeMethod();});
refs.closeLogs.addEventListener('click',closeLogs);
refs.logsDialog.addEventListener('close',resetLogsScroll);
refs.logsDialog.addEventListener('click',event=>{if(event.target===refs.logsDialog) refs.closeLogs.click();});
document.querySelectorAll('[data-scroll-to]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.scrollTo).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})));
document.addEventListener('keydown',event=>{const tag=document.activeElement&&document.activeElement.tagName;if(event.key==='/'&&document.activeElement!==refs.query&&!['INPUT','TEXTAREA','SELECT'].includes(tag)){event.preventDefault();refs.query.focus();}});

loadDemos();
