import fs from 'node:fs';
const file=new URL('../.env',import.meta.url);
if(!fs.existsSync(file))fs.copyFileSync(new URL('../.env.example',import.meta.url),file);
let s=fs.readFileSync(file,'utf8');
if(/^\s*MODE\s*=/m.test(s))s=s.replace(/^\s*MODE\s*=.*$/gm,'MODE=live');else s+='\nMODE=live\n';
fs.writeFileSync(file,s);
console.log('MODE=live saved. Existing Google settings preserved.');
const get=k=>s.match(new RegExp('^'+k+'=(.*)$','m'))?.[1]?.trim();
if(!get('GOOGLE_WEB_APP_URL')||!get('GOOGLE_SECRET')){console.log('Google settings missing. Copy your old .env or enter the deployment URL and matching secret in .env.');process.exitCode=1;}else console.log('Google URL and secret are present (not yet verified). Start dashboard and run agents.');
