import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4210';
const go=async path=>{await page.goto(base+path);await page.locator('main').waitFor();};
const login=async role=>{await page.goto(base+'/sign-in');await page.locator('input[formcontrolname=email]').fill(role+'@skill2work.demo');await page.locator('input[formcontrolname=password]').fill('Demo123!');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL(url=>!url.pathname.includes('sign-in'));};
const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skill2work.demo.v1')));
const fill=async (name,value)=>page.locator('input[name="'+name+'"]').fill(value);
const confirm=async()=>page.locator('input[name=confirmed]').check();
try{
 await login('admin');await go('/admin/verification');
 await page.locator('input[type=file]').setInputFiles('public/assets/graduate-registry-sample.xlsx');
 await page.getByText('Records imported successfully.').waitFor();assert.ok((await data()).graduateRegistry.some(r=>r.studentId==='000123'));
 await login('candidate');await go('/candidate/fairs/f1');
 await page.locator('select[name=method]').selectOption('digital');assert.equal(await page.getByRole('button',{name:'Register',exact:true}).isDisabled(),true);
 await page.locator('select[name=category]').selectOption('graduate');
 await fill('studentId','ECU-GRAD-001');await fill('faculty','Wrong faculty');await fill('department','Software Engineering');
 await page.getByRole('button',{name:'Register',exact:true}).click();await page.getByText(/No matching graduate record/).waitFor();
 await fill('faculty','Engineering');await page.getByRole('button',{name:'Register',exact:true}).click();await page.getByAltText('Registration ticket QR code').waitFor();
 const r=(await data()).registrations[0];assert.ok(r.ticketToken);
 await page.screenshot({path:'test-results/fair-candidate.png',fullPage:true});
 await login('staff');await go('/staff/dashboard');const code='skill2work:fair-ticket:f1:'+r.ticketToken;
 await fill('payload',code);await fill('observedName','Other Person');await confirm();await page.getByRole('button',{name:'Validate entry'}).click();await page.getByText(/Confirm the original identity/).waitFor();
 await fill('observedName','Omar Hassan');await page.getByRole('button',{name:'Validate entry'}).click();await page.getByRole('status').filter({hasText:'Entry recorded.'}).first().waitFor();assert.ok((await data()).registrations[0].checkedInAt);
 await fill('payload',code);await fill('observedName','Omar Hassan');await confirm();await page.getByRole('button',{name:'Validate entry'}).click();await page.getByText(/already used/).waitFor();
 await page.screenshot({path:'test-results/fair-staff.png',fullPage:true});
 await login('bakr');await go('/candidate/fairs/f1');await fill('studentId','ECU-STU-BAKR');await page.getByRole('button',{name:'Register',exact:true}).click();await page.getByText(/No digital ticket issued/).waitFor();assert.equal((await data()).registrations.at(-1).ticketToken,undefined);
 await login('staff');await go('/staff/dashboard');await page.locator('select[name=method]').selectOption('physical');await fill('payload','ECU-STU-BAKR');await fill('observedName','Bakr Eldeeb');await confirm();await page.getByRole('button',{name:'Validate entry'}).click();await page.getByRole('status').filter({hasText:'Entry recorded.'}).first().waitFor();assert.ok((await data()).registrations.at(-1).checkedInAt);
 for(const role of ['company','company2','company3','company4','university']){await login(role);assert.ok(await page.locator('main').isVisible());}
 await go('/university/fairs/f1?tab=registrations');assert.equal(await page.getByRole('button',{name:'Validate entry'}).count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: XLSX import, failed and successful graduate matching, QR issue, identity gate, replay denial, card-only registration and admission, 4 company dashboards, ECU read-only scope; no page errors.');
}finally{await browser.close();}
