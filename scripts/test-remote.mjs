import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import vm from 'node:vm';import http from 'node:http';import {randomUUID} from 'node:crypto';import handler,{normalizeJob} from '../api/control.js';
const props=new Map();const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},Utilities:{getUuid:randomUUID}});vm.runInContext(fs.readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8'),ctx);const queue=b=>ctx.remote_(b);
function response(){return {code:0,data:null,setHeader(){},status(c){this.code=c;return this;},json(j){this.data=j;return this;}};}
const sleep=n=>new Promise(r=>setTimeout(r,n));
test('Remote API authentication, queue claim, ownership, worker end-to-end and redaction',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sf-remote-'));let ledger=[];let lastSnapshot;let stop;
 const server=http.createServer(async(req,res)=>{let raw='';for await(const c of req)raw+=c;const b=JSON.parse(raw);res.setHeader('Content-Type','application/json');let j;if(req.url==='/api/chat'){const q=b.messages[0].content;const answer=q.startsWith('Classify')?{category:'account',priority:'normal'}:q.startsWith('Assess')?{sentiment:'neutral',escalation:false}:q.startsWith('Draft')?{reply:'Use official reset page.'}:{pass:true,reason:'Policy aligned'};j={message:{content:JSON.stringify(answer)}};}else if(b.secret!=='test-secret')j={ok:false,error:'Unauthorized'};else if(b.action==='sync'){ledger.push(...b.rows);lastSnapshot=b.snapshot;j={ok:true,accepted:b.rows.map(r=>r.id)};}else j=queue(b);res.end(JSON.stringify(j));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;const token='a'.repeat(48);
 Object.assign(process.env,{MODE:'live',DATA_DIR:dir,OLLAMA_URL:url,GOOGLE_WEB_APP_URL:url+'/exec',GOOGLE_SECRET:'test-secret',ADMIN_TOKEN:token,DAILY_RUN_RIGA:'off'});
 const auth={authorization:'Bearer '+token};try{
 let res=response();await handler({method:'POST',headers:{},body:{kind:'run',agent:'all'}},res);assert.equal(res.code,401);assert.equal(queue({action:'remoteStatus'}).job,null);
 res=response();await handler({method:'POST',headers:auth,body:{kind:'run',agent:'bogus'}},res);assert.equal(res.code,400);assert.throws(()=>normalizeJob({kind:'ticket',subject:'',message:'x'}));
 res=response();await handler({method:'POST',headers:auth,body:{kind:'ticket',subject:'Password reset',message:'I forgot my password',run:true}},res);assert.equal(res.code,200);assert.equal(res.data.job.status,'queued');assert.equal(res.data.job.message,undefined);
 assert.equal(queue({action:'remoteEnqueue',job:{kind:'run',agent:'all'}}).ok,false);
 const w=await import('./remote-worker.mjs');stop=w.startRemoteWorker({pollMs:30,dailyMs:60000});
 let status;for(let i=0;i<200;i++){await sleep(25);status=queue({action:'remoteStatus'});if(status.job.status==='completed')break;}
 assert.equal(status.job.status,'completed',JSON.stringify(status));assert.equal(ledger.length,8);assert.equal(lastSnapshot.brief.success,7);assert.equal(lastSnapshot.metrics.ready,1);assert.equal(lastSnapshot.tickets,undefined);assert.equal(status.job.subject,undefined);assert.ok(status.worker.lastSeen);
 assert.equal(queue({action:'remoteFinish',workerId:randomUUID(),id:status.job.id,success:true}).ok,false);
 res=response();await handler({method:'GET',headers:auth},res);assert.equal(res.code,200);assert.equal(res.data.job.status,'completed');
 }finally{stop?.();await sleep(70);await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
});
