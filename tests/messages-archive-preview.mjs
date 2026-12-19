import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const server=spawn(process.execPath,['scripts/local-preview.mjs'],{env:{...process.env,PORT:'4317'}});
await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',reject)});
let browser;
try{
 await mkdir('preview/messages-archive',{recursive:true});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:960}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:4317'; const go=async p=>{await page.goto(base+p);await page.waitForTimeout(320)};
 const login=async role=>{await go('/sign-in');if(role==='candidate'){await page.locator('input[type=email]').fill('candidate@skill2work.demo');await page.locator('input[type=password]').fill('Demo123!');await page.locator('button[type=submit]').click();await page.waitForTimeout(350);return;}await page.getByText('Try a demo account',{exact:true}).click();await page.getByRole('button',{name:role,exact:true}).click();await page.waitForTimeout(350)};
 await login('company');await go('/company/talent');await page.getByRole('link',{name:'Message candidate'}).first().click();
 await page.locator('textarea#message').fill('Hello! We would like to discuss our frontend opening.');await page.getByRole('button',{name:'Send'}).click();
 await page.getByText('Hello! We would like to discuss our frontend opening.',{exact:true}).last().waitFor();await page.screenshot({path:'preview/messages-archive/01-company-inbox.png'});
 await login('candidate');await go('/candidate/messages');await page.getByRole('button',{name:/Nile Pixel Studio/}).click();
 await page.locator('textarea#message').fill('Thank you! I am interested in discussing the role.');await page.getByRole('button',{name:'Send'}).click();
 await page.getByText('Thank you! I am interested in discussing the role.',{exact:true}).last().waitFor();await page.screenshot({path:'preview/messages-archive/02-candidate-reply.png'});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('skill2work.demo.v1')).messages.length),2);
 await go('/candidate/messages?company=co2');await page.locator('textarea#message').fill('Hello from candidate first.');await page.getByRole('button',{name:'Send'}).click();await page.getByText('Hello from candidate first.',{exact:true}).last().waitFor();
 await go('/candidate/messages?company=co10');assert.equal(await page.locator('textarea#message').count(),0);
 await login('company');await go('/company/messages?candidate=c1');await page.getByText('Thank you! I am interested in discussing the role.',{exact:true}).last().waitFor();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('skill2work.demo.v1')).messages.filter(m=>m.companyId==='co1').every(m=>m.readAt)),true);
 // Separate disposable browser fixture: multiple original project entries, no fabricated seed facts.
 await login('candidate');
 await page.evaluate(()=>{let d=JSON.parse(localStorage.getItem('skill2work.demo.v1'));d.candidates[0].portfolio=Array.from({length:7},(_,i)=>({id:'fixture'+i,title:'Project '+(i+1),description:'Example project detail '+(i+1),skills:'Angular, TypeScript',team:'Solo',github:'https://example.com'}));localStorage.setItem('skill2work.demo.v1',JSON.stringify(d))});
 await go('/candidate/profile');await page.locator('.archive').scrollIntoViewIfNeeded();await page.getByRole('button',{name:'Next project'}).click();await page.getByRole('button',{name:'Previous project'}).click();await page.waitForTimeout(600);assert.match(await page.locator('.archive-caption').innerText(),/Project 4/);
 await page.screenshot({path:'preview/messages-archive/03-project-shelf.png'});await page.getByRole('button',{name:'View project details'}).click();await page.locator('dialog[open]').waitFor();assert.match(await page.locator('dialog').innerText(),/Example project detail 4/);await page.screenshot({path:'preview/messages-archive/04-project-detail.png'});await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
 await page.setViewportSize({width:390,height:844});await page.locator('.archive').scrollIntoViewIfNeeded();await page.waitForTimeout(400);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.screenshot({path:'preview/messages-archive/05-mobile-shelf.png'});
 await go('/candidate/messages?company=co1');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.screenshot({path:'preview/messages-archive/06-mobile-inbox.png'});
 await page.setViewportSize({width:1440,height:960});await go('/sign-in');await page.getByText('Try a demo account',{exact:true}).click();await page.getByRole('button',{name:'Bakr Eldeeb',exact:true}).click();await go('/candidate/profile');assert.match(await page.locator('body').innerText(),/Bakr Eldeeb/);assert.match(await page.locator('body').innerText(),/UIS/);assert.equal(await page.locator('img[src="assets/demo-profile/bakr.webp"]').count(),1);await page.locator('.archive').scrollIntoViewIfNeeded();await page.waitForTimeout(450);assert.match(await page.locator('.archive-caption').innerText(),/Skill2Work/);await page.screenshot({path:'preview/messages-archive/private-bakr-projects.png'});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'preview/messages-archive/private-bakr-profile.png'});await page.locator('.archive').scrollIntoViewIfNeeded();await page.getByRole('button',{name:'Next project'}).click();await page.getByRole('button',{name:'View project details'}).click();assert.match(await page.locator('dialog').innerText(),/CV Masterpiece/);await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log('PASS: company starts, candidate replies, unread/read persisted, candidate starts independently, pending company blocked, personal demo, seven-project archive, details and mobile.');
}finally{await browser?.close();server.kill()}
