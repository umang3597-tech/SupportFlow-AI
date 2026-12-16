import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {busy,mode,root,addTicket,run,retrySync,executionPlan} from './engine.mjs';
export function startRemoteWorker({pollMs=15000,dailyMs=60000}={}){
 const url=process.env.GOOGLE_WEB_APP_URL,secret=process.env.GOOGLE_SECRET;
 if(mode!=='live'||!url||!secret){console.log('Remote worker disabled: live Google settings required.');return;}
 const workerId=randomUUID();let active=false,polling=false,finish=null,lastError='';
 const dailyFile=path.join(process.env.DATA_DIR||path.join(root,'data',mode),'daily-riga.json');
 const bridge=async(action,fields={})=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,secret,workerId,...fields}),signal:AbortSignal.timeout(25000)});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'Bridge request failed');return j;};
 async function execute(job){active=true;let success=false,result='';try{
  while(busy)await new Promise(r=>setTimeout(r,500));
  let s;
  if(job.kind==='ticket'){addTicket(job.subject,job.message);if(job.run)s=await run('all');else{result='Ticket added on PC; use Run all agents to process it.';s=await retrySync();}}
  else if(job.kind==='run')s=await run(job.agent);
  else if(job.kind==='sync')s=await retrySync();
  else throw Error('Unknown job');
  const bad=job.kind==='run'||job.run?Object.entries(s.agents).filter(([id,a])=>['Failed','Blocked','Needs attention'].includes(a.status)&&(job.run||executionPlan(job.agent||'all').includes(id))):[];
  success=s.integration.status==='Sheet sync confirmed'&&!bad.length;
  result=(result||`Execution ended; pending tickets: ${s.metrics.pending}; escalated: ${s.metrics.escalated}.`)+` Sheet: ${s.integration.status}.`+(bad.length?' Attention: '+bad.map(([id])=>id).join(', '):'');
 }catch(e){result='Worker error: '+e.message;}finally{finish={id:job.id,success,result};active=false;}}
 async function tick(){if(polling)return;polling=true;try{
  if(finish){await bridge('remoteFinish',finish);finish=null;}
  const j=await bridge('remotePoll',{busy:busy||active||!!finish});
  if(j.job&&!active){void execute(j.job);}
  lastError='';
 }catch(e){if(lastError!==e.message)console.error('Remote worker:',e.message,'— verify updated Apps Script deployment.');lastError=e.message;}finally{polling=false;}}
 // Once per Riga calendar day, from 09:00 to 17:59, when this PC is available.
 async function daily(){if(process.env.DAILY_RUN_RIGA==='off'||busy||active||polling||finish)return;const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Riga',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));const date=`${parts.year}-${parts.month}-${parts.day}`;if(+parts.hour<9||+parts.hour>=18)return;try{if(fs.existsSync(dailyFile)&&JSON.parse(fs.readFileSync(dailyFile,'utf8')).date===date)return;fs.writeFileSync(dailyFile,JSON.stringify({date}));active=true;console.log('Scheduled Riga daily agent run:',date);await run('all');}catch(e){console.error('Daily run:',e.message);}finally{active=false;}}
 console.log('Remote worker started. Keep this window and Ollama running.');void tick();const a=setInterval(tick,pollMs),b=setInterval(daily,dailyMs);return ()=>{clearInterval(a);clearInterval(b);};
}
