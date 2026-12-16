import {run,seed,snapshot,mode} from './engine.mjs';
if(process.argv.includes('--seed')&&snapshot().metrics.total===0)seed();
const s=await run(process.argv.find(x=>/^EMP-\d\d$/.test(x))||'all');console.log(JSON.stringify({mode,metrics:s.metrics,brief:s.brief,integration:s.integration},null,2));if((mode==='live'&&s.integration.status!=='Sheet sync confirmed')||Object.values(s.agents).some(a=>['Failed','Blocked','Needs attention'].includes(a.status)))process.exitCode=1;
