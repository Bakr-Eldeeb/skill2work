import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const server=spawn(process.execPath,['scripts/local-preview.mjs'],{env:{...process.env,PORT:'4317'}});
await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',reject)});
let browser;
try{
 await mkdir('preview/typewriter',{recursive:true});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1440,height:960}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4317',{waitUntil:'domcontentloaded'});await page.locator('h1').waitFor();
 const count=await page.evaluate(()=>CSS.highlights.get('s2w-type-pending')?.size);
 assert(count>0);
 await page.waitForTimeout(220);await page.screenshot({path:'preview/typewriter/01-typing.png'});
 await page.waitForTimeout(1900);await page.screenshot({path:'preview/typewriter/02-final.png'});
 assert.match(await page.locator('h1').innerText(),/Your skills deserve/);
 const positions=await page.locator('h1').evaluate(el=>[...CSS.highlights.get('s2w-type-pending')].filter(r=>el.contains(r.startContainer)).length);assert.equal(positions,0);
 await page.locator('footer').scrollIntoViewIfNeeded();await page.waitForTimeout(1700);await page.screenshot({path:'preview/typewriter/03-footer.png'});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.getByRole('button',{name:'Change language'}).click();await page.getByRole('button',{name:'تبديل المظهر'}).click();await page.waitForTimeout(1900);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.screenshot({path:'preview/typewriter/04-mobile-ar.png'});
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!CSS.highlights.has('s2w-type-pending'));
 assert.deepEqual(errors,[]);
 console.log('PASS: typing ranges, completed heading, desktop/mobile Arabic dark, reduced motion, no errors.');
}finally{await browser?.close();server.kill();}
