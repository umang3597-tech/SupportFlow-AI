// SupportFlow AI. Set Script Properties before running setupAgency().
// SHEET_ID, BRIDGE_SECRET (random >=32 chars), REPORT_EMAIL (comma-separated).
const HEADER = ['Timestamp','Agent Name','Task Performed','Output Status'];
function config_(){const p=PropertiesService.getScriptProperties();const id=p.getProperty('SHEET_ID'),secret=p.getProperty('BRIDGE_SECRET'),email=p.getProperty('REPORT_EMAIL');if(!id||!secret||secret.length<32||!email)throw new Error('Missing Script Properties');return {id,secret,email};}
function sheets_(){const ss=SpreadsheetApp.openById(config_().id);let ledger=ss.getSheetByName('Agent Ledger');if(!ledger){ledger=ss.insertSheet('Agent Ledger');ledger.appendRow(HEADER);ledger.setFrozenRows(1);ledger.getRange(1,1,1,4).setFontWeight('bold').setBackground('#dbeafe');}let ids=ss.getSheetByName('_RunIDs');if(!ids){ids=ss.insertSheet('_RunIDs');ids.appendRow(['Run ID']);ids.hideSheet();}let snap=ss.getSheetByName('_Snapshot');if(!snap){snap=ss.insertSheet('_Snapshot');snap.hideSheet();}return {ledger,ids,snap};}
function setupAgency(){const c=config_();SpreadsheetApp.openById(c.id).setSpreadsheetTimeZone("Europe/Riga");sheets_();for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='sendDailyBrief')ScriptApp.deleteTrigger(t);ScriptApp.newTrigger('sendDailyBrief').timeBased().everyDays(1).atHour(18).inTimezone('Europe/Riga').create();}
function out_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){let lock;try{const c=config_(),b=JSON.parse(e.postData.contents);if(b.secret!==c.secret)return out_({ok:false,error:'Unauthorized'});lock=LockService.getScriptLock();lock.waitLock(20000);if(typeof b.action==='string'&&b.action.startsWith('remote'))return out_(remote_(b));const {ledger,ids,snap}=sheets_();if(b.action==='status'){const raw=snap.getRange('A1').getValue();return out_({ok:true,snapshot:raw?JSON.parse(raw):null});}if(b.action!=='sync'||!Array.isArray(b.rows)||b.rows.length>500||b.snapshot.mode!=='live')return out_({ok:false,error:'Invalid payload'});const seen=new Set(ids.getLastRow()>1?ids.getRange(2,1,ids.getLastRow()-1,1).getValues().flat():[]);const rows=[],keys=[],accepted=[];for(const r of b.rows){if(!/^[0-9a-f-]{36}$/i.test(r.id)||!['Success','Failed','Blocked','No work','Needs attention'].includes(r.status)||!Number.isFinite(Date.parse(r.timestamp)))throw new Error('Invalid row');accepted.push(r.id);if(seen.has(r.id))continue;seen.add(r.id);const safe=v=>String(v).replace(/^[=+\-@]/,"'$&").slice(0,500);rows.push([new Date(r.timestamp),safe(r.agent),safe(r.task),r.status]);keys.push([r.id]);}if(rows.length){ledger.getRange(ledger.getLastRow()+1,1,rows.length,4).setValues(rows);ids.getRange(ids.getLastRow()+1,1,keys.length,1).setValues(keys);}snap.getRange('A1').setValue(JSON.stringify(b.snapshot));SpreadsheetApp.flush();return out_({ok:true,accepted});}catch(e){return out_({ok:false,error:'Bridge operation failed; inspect Apps Script executions'});}finally{if(lock&&lock.hasLock())lock.releaseLock();}}
function sendDailyBrief(){const c=config_(),p=PropertiesService.getScriptProperties(),lock=LockService.getScriptLock();lock.waitLock(20000);try{const date=Utilities.formatDate(new Date(),'Europe/Riga','yyyy-MM-dd');if(p.getProperty('LAST_EMAIL_DATE')===date)return;const {ledger,snap}=sheets_();const all=ledger.getDataRange().getValues().slice(1);const today=all.filter(r=>r[0] instanceof Date&&Utilities.formatDate(r[0],'Europe/Riga','yyyy-MM-dd')===date);const raw=snap.getRange('A1').getValue(),s=raw?JSON.parse(raw):null;const counts={};today.forEach(r=>counts[r[3]]=(counts[r[3]]||0)+1);const message=['SupportFlow AI | Daily Project Manager brief','Date (Riga): '+date,'Ledger entries today: '+today.length,'Status counts: '+JSON.stringify(counts),'Last synchronized run: '+(s&&s.updated?Utilities.formatDate(new Date(s.updated),'Europe/Riga','yyyy-MM-dd HH:mm:ss z'):'No live run received'),'Latest PM audit: '+(s&&s.brief?s.brief.success+'/7 workers successful; attention: '+(s.brief.attention.join(', ')||'None'):'No audit received'),'Ticket metrics: '+(s?JSON.stringify(s.metrics):'Unavailable'),'Ledger: https://docs.google.com/spreadsheets/d/'+c.id,'Draft approvals are not actual customer resolutions.'].join('\n');MailApp.sendEmail(c.email,'SupportFlow AI | Daily brief | '+date,message);p.setProperty('LAST_EMAIL_DATE',date);}finally{lock.releaseLock();}}

function verifyLedger(){const ss=SpreadsheetApp.openById(config_().id);const sheet=ss.getSheetByName("Agent Ledger");Logger.log("Sheet URL: "+ss.getUrl());Logger.log("Sheet time zone: "+ss.getSpreadsheetTimeZone());Logger.log("Ledger records: "+(sheet?Math.max(0,sheet.getLastRow()-1):"Tab missing"));}

// Single-job remote queue. Only authenticated bridge requests reach this function.
// Do not manually clear a running job while the worker is executing it.
function remote_(b) {
  const p=PropertiesService.getScriptProperties();
  const read=k=>JSON.parse(p.getProperty(k)||'null');
  const write=(k,v)=>p.setProperty(k,JSON.stringify(v));
  let job=read('REMOTE_JOB'), worker=read('REMOTE_WORKER');
  const now=new Date().toISOString();
  const publicJob=j=>j?{id:j.id,kind:j.kind,agent:j.agent||null,status:j.status,created:j.created,started:j.started||null,finished:j.finished||null,result:j.result||null}:null;
  if(b.action==='remoteStatus')return {ok:true,job:publicJob(job),worker};
  if(b.action==='remoteEnqueue'){
    if(job&&['queued','running'].includes(job.status))return {ok:false,error:'A job is already queued or running'};
    const j=b.job||{};let payload;
    if(j.kind==='run'&&/^(all|EMP-0[1-8])$/.test(j.agent))payload={kind:'run',agent:j.agent};
    else if(j.kind==='sync')payload={kind:'sync'};
    else if(j.kind==='ticket'&&typeof j.subject==='string'&&typeof j.message==='string'&&j.subject.trim()&&j.message.trim()&&j.subject.length<=120&&j.message.length<=2000)payload={kind:'ticket',subject:j.subject,message:j.message,run:j.run===true};
    else return {ok:false,error:'Invalid job'};
    job={id:Utilities.getUuid(),...payload,status:'queued',created:now};write('REMOTE_JOB',job);return {ok:true,job:publicJob(job),worker};
  }
  if(typeof b.workerId!=='string'||!/^[0-9a-f-]{36}$/i.test(b.workerId))return {ok:false,error:'Invalid worker ID'};
  if(b.action==='remotePoll'){
    worker={id:b.workerId,lastSeen:now,busy:b.busy===true};write('REMOTE_WORKER',worker);
    if(job&&job.status==='queued'&&!b.busy){job.status='running';job.workerId=b.workerId;job.started=now;write('REMOTE_JOB',job);return {ok:true,job};}
    return {ok:true,job:null};
  }
  if(b.action==='remoteFinish'){
    if(!job||job.id!==b.id||job.workerId!==b.workerId)return {ok:false,error:'Job ownership mismatch'};
    if(['completed','failed'].includes(job.status))return {ok:true,job:publicJob(job)};
    if(job.status!=='running')return {ok:false,error:'Job not running'};
    job.status=b.success===true?'completed':'failed';job.finished=now;job.result=String(b.result||'').slice(0,350);
    delete job.subject;delete job.message;write('REMOTE_JOB',job);return {ok:true,job:publicJob(job)};
  }
  return {ok:false,error:'Unknown remote action'};
}

// Owner-only recovery: run manually in the Apps Script editor ONLY after stopping the PC worker.
function recoverRemoteJob() {
  const p=PropertiesService.getScriptProperties(),lock=LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const j=JSON.parse(p.getProperty('REMOTE_JOB')||'null');
    if(!j||!['queued','running'].includes(j.status)){Logger.log('No unfinished remote job.');return;}
    j.status='failed';j.finished=new Date().toISOString();j.result='Cancelled by script owner; inspect local activity before retrying.';
    delete j.subject;delete j.message;p.setProperty('REMOTE_JOB',JSON.stringify(j));
    Logger.log('Unfinished job cancelled. You can restart the worker.');
  } finally {lock.releaseLock();}
}
