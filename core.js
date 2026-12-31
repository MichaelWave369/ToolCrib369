(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ToolCrib=factory();})(globalThis,function(){
'use strict';
const SCHEMA='toolcrib369.ledger.v1',MAX_EVENTS=1024,MAX_TOOLS=128,MAX_BYTES=262144,ID=/^[A-Z][A-Z0-9_-]{0,31}$/;
function fail(s){throw Error(s);}
function exact(v,keys){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join('|')!==keys.slice().sort().join('|'))fail('Unexpected or missing fields');}
function id(s){if(typeof s!=='string'||!ID.test(s))fail('Use uppercase alias/ID, letter first, max 32 characters');}
function date(s){if(typeof s!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s))fail('Use valid YYYY-MM-DD date');const [y,m,d]=s.split('-').map(Number);const month=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];if(y<1900||y>2199||m<1||m>12||d<1||d>month[m-1])fail('Use valid calendar date in 1900–2199');return s;}
function newLedger(){return {schema:SCHEMA,events:[]};}
function replay(l){
 exact(l,['schema','events']);if(l.schema!==SCHEMA||!Array.isArray(l.events)||l.events.length>MAX_EVENTS)fail('Invalid ledger');
 const tools=new Map(),discrepancies=[];let last=null;
 for(let i=0;i<l.events.length;i++){const e=l.events[i];exact(e,['seq','type','tool','date','borrower','due','observation']);
 if(e.seq!==i+1)fail('Nonsequential event');id(e.tool);date(e.date);if(last!==null&&e.date<last)fail('Event date precedes ledger tail');last=e.date;
 const t=tools.get(e.tool);if(e.type==='ADD'){if(t||tools.size>=MAX_TOOLS)fail('Duplicate tool or capacity reached');if(e.borrower!==null||e.due!==null||e.observation!==null)fail('Unexpected add fields');tools.set(e.tool,{id:e.tool,status:'AVAILABLE',loan:null,lastObservation:null,lastDate:e.date,discrepancyCount:0});continue;}
 if(!t)fail('Unknown tool');
 if(e.type==='ISSUE'){id(e.borrower);date(e.due);if(e.due<e.date||e.observation!==null)fail('Invalid issue fields');if(t.loan||t.status!=='AVAILABLE')fail('Tool not available for issue');t.loan={borrower:e.borrower,issued:e.date,due:e.due};t.status='CHECKED_OUT';t.lastObservation=null;
 }else if(e.type==='RETURN'){if(e.borrower!==null||e.due!==null||e.observation!==null)fail('Unexpected return fields');if(!t.loan)fail('No outstanding issue');t.loan=null;t.status='AVAILABLE';t.lastObservation=null;
 }else if(e.type==='RECONCILE'){if(e.borrower!==null||e.due!==null||!['PRESENT','ABSENT','UNSEEN'].includes(e.observation))fail('Invalid observation fields');
 const expected=t.loan?'ABSENT':'PRESENT';const match=e.observation===expected;t.lastObservation=e.observation;
 if(!match){t.discrepancyCount++;discrepancies.push({seq:e.seq,tool:e.tool,date:e.date,expected,observed:e.observation});}
 t.status=match?(t.loan?'CHECKED_OUT':'AVAILABLE'):'UNKNOWN';
 }else fail('Unknown event type');t.lastDate=e.date;
 }
 return {tools:[...tools.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),discrepancies,lastDate:last};
}
function append(l,event,expectedTail){replay(l);exact(event,['type','tool','date','borrower','due','observation']);if(expectedTail!==l.events.length)fail('Stale draft; refresh ledger tail');const next={schema:SCHEMA,events:[...l.events,{seq:expectedTail+1,...event}]};replay(next);return next;}
function snapshot(l,asOf){const r=replay(l);date(asOf);if(r.lastDate!==null&&asOf<r.lastDate)fail('As-of date precedes current ledger; historical snapshots not supported');return {...r,asOf,tools:r.tools.map(t=>({...t,overdue:t.loan!==null&&asOf>t.loan.due}))};}
function sample(){let l=newLedger();const add=(type,tool,date,borrower=null,due=null,observation=null)=>l=append(l,{type,tool,date,borrower,due,observation},l.events.length);
 for(const t of ['DRILL-A','METER-A','CRIMPER-A','LADDER-A'])add('ADD',t,'2030-03-01');
 add('ISSUE','DRILL-A','2030-03-02','CREW-A','2030-03-03');add('ISSUE','METER-A','2030-03-02','CREW-B','2030-03-07');
 add('RECONCILE','METER-A','2030-03-04',null,null,'PRESENT');add('RECONCILE','LADDER-A','2030-03-04',null,null,'ABSENT');return l;}
function csv(l,asOf){const r=snapshot(l,asOf),rows=[['as_of','tool_id','recorded_status','borrower_alias','issue_date','due_date','overdue','last_observation','discrepancy_count','last_event_date'],...r.tools.map(t=>[asOf,t.id,t.status,t.loan?.borrower??'',t.loan?.issued??'',t.loan?.due??'',t.overdue?'YES':'NO',t.lastObservation??'',t.discrepancyCount,t.lastDate])];return rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';}
function canonical(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
async function digest(s){if(!globalThis.crypto?.subtle)fail('SHA-256 unavailable');return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');}
async function backup(l){replay(l);const payload={schema:'toolcrib369.backup.v1',authority:'NONE',ledger:l};return canonical({payload,sha256:await digest(canonical(payload))});}
async function restore(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)fail('Backup exceeds 256KiB');let e;try{e=JSON.parse(raw);}catch{fail('Invalid JSON');}exact(e,['payload','sha256']);exact(e.payload,['schema','authority','ledger']);if(e.payload.schema!=='toolcrib369.backup.v1'||e.payload.authority!=='NONE'||typeof e.sha256!=='string'||!/^[a-f0-9]{64}$/.test(e.sha256))fail('Invalid envelope');replay(e.payload.ledger);if(raw!==canonical(e))fail('Noncanonical backup');if(await digest(canonical(e.payload))!==e.sha256)fail('Hash mismatch');return e.payload.ledger;}
function decode(bytes){if(!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_BYTES)fail('Invalid or oversized file');return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}
return {MAX_EVENTS,MAX_TOOLS,MAX_BYTES,date,newLedger,replay,append,snapshot,sample,csv,canonical,digest,backup,restore,decode};
});


