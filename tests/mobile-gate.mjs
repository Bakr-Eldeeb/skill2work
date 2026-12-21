import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...(process.env.QR_VIDEO?['--use-file-for-fake-video-capture='+process.env.QR_VIDEO]:[])]});
const base=process.env.PREVIEW_URL||'http://localhost:4210';
const desktop=await browser.newPage({viewport:{width:1280,height:800}});
const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,permissions:['camera']});
const errors=[];for(const p of [desktop,phone])p.on('pageerror',e=>errors.push(e.message));
async function demo(page,name){await page.goto(base+'/sign-in');await page.getByText('Try a demo account',{exact:true}).click();await page.getByRole('button',{name,exact:true}).click();}
try{
 await demo(desktop,'Candidate · Mariam Adel');
 assert.equal(await desktop.getByAltText('Registration ticket QR code').count(),0);
 await desktop.selectOption('select[name=method]','digital');await desktop.selectOption('select[name=category]','graduate');await desktop.fill('input[name=name]','Mariam Adel');await desktop.fill('input[name=studentId]','122300015');await desktop.fill('input[name=year]','2024');await desktop.fill('input[name=faculty]','Engineering');await desktop.fill('input[name=department]','Software Engineering');await desktop.getByRole('button',{name:'Register',exact:true}).click();await desktop.getByText(/No matching graduate record/).waitFor();await desktop.fill('input[name=year]','2025');await desktop.getByRole('button',{name:'Register',exact:true}).click();await desktop.getByAltText('Registration ticket QR code').waitFor();
 const payload=await desktop.getByLabel('Ticket payload').inputValue();assert.match(payload,/d96f7c1b/);
 await demo(phone,'ECU Event Staff');await phone.getByRole('button',{name:'Scan QR Code'}).waitFor();
 assert.equal(await phone.locator('table').count(),0);assert.equal(await phone.locator('.sidebar').count(),0);
 if(process.env.QR_VIDEO){await phone.getByRole('button',{name:'Scan QR Code'}).click();await phone.getByRole('heading',{name:'Mariam Adel'}).waitFor({timeout:15000});}
 else {await phone.locator('input[type=file]').setInputFiles(process.env.QR_IMAGE||'/tmp/s2w-qr.png');await phone.getByRole('heading',{name:'Mariam Adel'}).waitFor();}
 assert.ok(await phone.getByText('Graduation year: 2025').isVisible());await phone.getByRole('button',{name:'Valid',exact:false}).click();await phone.getByRole('status').filter({hasText:'Entry recorded.'}).waitFor();
 await phone.locator('input[type=file]').setInputFiles(process.env.QR_IMAGE||'/tmp/s2w-qr.png');await phone.getByRole('alert').filter({hasText:'already used'}).waitFor();
 await phone.screenshot({path:'/tmp/s2w-mobile-staff.png'});
 assert.deepEqual(errors,[]);console.log('PASS: independent browser QR fixture, camera/image decoder, mobile check-in, replay denial, graduate form verification.');
}finally{await browser.close();}
