'use strict';
(()=>{const C=ToolCrib,$=id=>document.getElementById(id),fields=['type','tool','date','borrower','due','observation'];
let ledger=C.newLedger(),tail=0,revision=0,dirty=false,prepared=null;
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text??'';if(cls)e.className=cls;return e;}
function status(s){$('status').textContent=s;}
function invalidate(){revision++;prepared=null;$('json').value='';$('download').disabled=true;}
function run(fn){try{const v=fn();if(v&&typeof v.catch==='function')v.catch(e=>status(e.message));}catch(e){status(e.message);}}
function typeFields(){const t=$('type').value;$('borrower').disabled=$('due').disabled=t!=='ISSUE';$('observation').disabled=t!=='RECONCILE';if(t!=='ISSUE'){$('borrower').value='';$('due').value='';}if(t!=='RECONCILE')$('observation').value='';}
function reset(){dirty=false;tail=ledger.events.length;for(const id of fields)$(id).value=id==='type'?'ADD':id==='date'?(C.replay(ledger).lastDate??''):'';typeFields();}
function clean(){if(dirty)throw Error('Append or discard the event draft first');}
function render(){const raw=C.replay(ledger),asOf=$('asof').value;let r=raw,valid=false;try{r=C.snapshot(ledger,asOf);valid=true;}catch{}
 const counts={AVAILABLE:0,CHECKED_OUT:0,UNKNOWN:0};for(const t of r.tools)counts[t.status]++;
 $('summary').textContent=r.tools.length+' tools · '+counts.AVAILABLE+' available · '+counts.CHECKED_OUT+' checked out · '+counts.UNKNOWN+' unknown · '+r.tools.filter(t=>t.loan).length+' outstanding loans · '+(valid?r.tools.filter(t=>t.overdue).length+' overdue':'overdue unavailable (enter as-of date on/after ledger tail)')+' · '+ledger.events.length+' events';
 const reg=$('register');reg.replaceChildren();for(const t of r.tools){const c=el('div','','card');c.append(el('strong',t.id),el('p',t.status,t.status),el('p',t.loan?'Loan: '+t.loan.borrower+' · due '+t.loan.due:'No outstanding loan'),el('p',valid?(t.overdue?'OVERDUE':'Not overdue'):'Overdue not evaluated',t.overdue?'overdue':''),el('p',t.discrepancyCount+' retained discrepancies'+(t.lastObservation?' · '+t.lastObservation:'')));reg.append(c);}if(!r.tools.length)reg.append(el('p','No inventory recorded.'));
 const disc=$('discrepancies');disc.replaceChildren();for(const d of r.discrepancies)disc.append(el('div','#'+d.seq+' · '+d.tool+' · '+d.date+' · expected '+d.expected+' / observed '+d.observed,'row'));if(!r.discrepancies.length)disc.append(el('p','No recorded discrepancies.'));
 const hist=$('history');hist.replaceChildren();for(const e of [...ledger.events].reverse())hist.append(el('div','#'+e.seq+' · '+e.date+' · '+e.type+' · '+e.tool+(e.borrower?' · '+e.borrower+' · due '+e.due:'')+(e.observation?' · '+e.observation:''),'row'));if(!ledger.events.length)hist.append(el('p','No events yet.'));
}
function commit(next){C.replay(next);ledger=next;invalidate();reset();render();status('Recorded. Physical custody remains unverified.');}
for(const id of fields)$(id).addEventListener('input',()=>{if(id==='type')typeFields();dirty=true;invalidate();status('Event draft pending.');});
$('asof').addEventListener('input',()=>{revision++;render();});
$('save').addEventListener('click',()=>run(()=>{const type=$('type').value,event={type,tool:$('tool').value,date:$('date').value,borrower:type==='ISSUE'?$('borrower').value:null,due:type==='ISSUE'?$('due').value:null,observation:type==='RECONCILE'?$('observation').value:null};commit(C.append(ledger,event,tail));}));
$('discard').addEventListener('click',()=>{reset();invalidate();status('Draft discarded.');});
$('sample').addEventListener('click',()=>run(()=>{if(confirm('Replace ledger and any draft with invented example?')){$('asof').value='2030-03-05';commit(C.sample());}}));
$('clear').addEventListener('click',()=>run(()=>{if(confirm('Replace ledger and any draft with empty ledger? Export first if needed.')){$('asof').value='';commit(C.newLedger());}}));
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
$('csv').addEventListener('click',()=>run(()=>{clean();download(C.csv(ledger,$('asof').value),'text/csv','toolcrib-snapshot.csv');}));
$('backup').addEventListener('click',()=>run(async()=>{clean();const r=revision,raw=await C.backup(ledger);if(r!==revision)throw Error('Ledger changed while preparing backup');prepared=raw;$('json').value=raw;$('download').disabled=false;$('file-status').textContent='Exact backup prepared; no authority.';}));
$('download').addEventListener('click',()=>run(()=>{clean();if(!prepared)throw Error('Prepare current backup first');download(prepared,'application/json','toolcrib-ledger.json');}));
$('file').addEventListener('change',()=>{revision++;$('file-status').textContent='File selected, not applied.';});
$('import').addEventListener('click',()=>run(async()=>{const f=$('file').files[0];if(!f||f.size>C.MAX_BYTES)throw Error('Choose backup up to 256KiB');const r=revision;let next;try{next=await C.restore(C.decode(new Uint8Array(await f.arrayBuffer())));}catch(e){$('file-status').textContent='Refused; ledger unchanged: '+e.message;return;}if(r!==revision||$('file').files[0]!==f)throw Error('Ledger or selection changed during verification');if(!confirm('Valid backup bytes. Replace current ledger and draft?'))return;if(r!==revision)throw Error('Ledger changed; import refused');commit(next);$('file-status').textContent='Backup restored; recorded custody is not verified physical custody.';}));
reset();render();
})();

