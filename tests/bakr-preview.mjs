import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['scripts/local-preview.mjs'],{env:{...process.env,PORT:'4396'}});
await new Promise(r=>server.stdout.once('data',r));
let b;
try{
b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1366,height:800}});p.setDefaultTimeout(4500);
for(const route of ['sign-up','company-sign-up','sign-in']){
await p.goto('http://localhost:4396/'+route);await p.locator('form').waitFor();await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/'+route+'.png'});
}
await p.locator('.demo-picker summary').click();
assert.equal(await p.locator('.demo-choices button').count(),4);
assert.equal(await p.locator('.demo-choices').getByText('candidate',{exact:true}).count(),0);
await p.getByText('Bakr Eldeeb',{exact:true}).click();
await p.locator('.sidebar a[href="/candidate/profile"]').click();
await p.locator('.demo-banner img').waitFor();
await p.waitForTimeout(550);
assert.equal(await p.locator('.skill-proof strong').filter({hasText:'Verified'}).count(),10);
assert.equal(await p.locator('.skill-proof strong').filter({hasText:'Claimed'}).count(),2);
await p.screenshot({path:'/tmp/profile.png'});
await p.reload();await p.locator('.demo-banner img').waitFor();
await p.setViewportSize({width:375,height:812});
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
console.log('PASS');
}finally{await b?.close();server.kill()}
