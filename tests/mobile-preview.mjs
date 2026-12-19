import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist/skill2work/browser');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let p=join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!(await stat(p).catch(()=>null))?.isFile())p=join(root,'index.html');res.setHeader('Content-Type',mime[extname(p)]??'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=500;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
const errors=[];
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const shot=async(name)=>{await page.waitForTimeout(400);await page.screenshot({path:'preview/'+name+'.png',fullPage:true});};
 const go=async(path)=>{await page.goto(url+path);await page.waitForTimeout(300);};
 const login=async(role)=>{await go('/sign-in');await page.locator('input[formcontrolname=email]').fill(role+'@skill2work.demo');await page.locator('input[formcontrolname=password]').fill('Demo123!');await page.locator('form button[type=submit]').click();await page.waitForTimeout(300);};
 await page.setViewportSize({width:390,height:844});await go('/');await shot('13-mobile-landing');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile horizontal overflow');
 await login('candidate');await go('/candidate/profile');await shot('14-mobile-portfolio');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile portfolio overflow');
 await page.getByRole('button',{name:'Change language'}).click();await page.getByRole('button',{name:'Toggle theme'}).click();await shot('15-rtl-dark');
 assert.deepEqual(errors,[]);console.log('PASS: mobile and RTL dark');
}catch(e){console.error(e);console.log('Browser errors',errors);process.exitCode=1;}finally{await browser?.close();server.close();}
