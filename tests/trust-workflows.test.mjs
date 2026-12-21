import test from 'node:test';
import assert from 'node:assert/strict';
import { app, go, find, fill, click, login, main, data, pause, text } from './app-harness.mjs';
import { questions } from '../src/app/core/assessment.ts';
import { seed } from '../src/app/core/seed.ts';
import { eligible,match } from '../src/app/core/matching.ts';
const set=(a,el,value)=>{el.value=value;el.dispatchEvent(new a.w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));};
const checked=(a,el)=>{el.click();};
test('Standard blueprint and per-skill thresholds',()=>{
 const q=questions(['Angular'],'Easy');assert.equal(q.length,10);assert.deepEqual(q,questions(['Angular'],'Hard'));assert.equal(q.filter(x=>x.type==='mcq').length,3);
 const d=seed(),c=d.candidates[0],j=d.jobs[0];assert.equal(eligible(c,j),false);c.skills[0].score=95;c.skills[1].score=96;assert.equal(eligible(c,j),true);delete c.skills[1].score;assert.equal(match(c,j),null);
});
test('AOT demo: campus verification and one-time entry; hiring human gate',async()=>{
 const a=await app('/candidate/fairs/f1','candidate');
 try{
 await fill(a,'Entry method','digital');await fill(a,'Category','graduate');
 await fill(a,'University ID','ECU-GRAD-001');await fill(a,'Faculty','Engineering');await fill(a,'Department','Software Engineering');await click(a,'Register');
 const reg=data(a).registrations.find(r=>r.candidateId==='c1');assert.ok(reg?.ticketToken);
 const payload='skill2work:fair-ticket:'+reg.fairId+':'+reg.ticketToken;
 const staff=await app('/staff/dashboard','staff',{state:data(a)});
 try{
 await click(staff,'Scan QR Code');await fill(staff,'Ticket code',payload);await click(staff,'Find registration');await click(staff,'Valid');assert.ok(data(staff).registrations.find(r=>r.candidateId==='c1').checkedInAt);
 await click(staff,'Scan QR Code');await fill(staff,'Ticket code',payload);await click(staff,'Find registration');assert.match(main(staff),/already used/);
 }finally{staff.close();}
 const co=await app('/company/applicants','company',{state:data(a)});
 try{
 const article=co.w.document.querySelector('main article');
 const status=article.querySelector('select');set(co,status,'Offer');await pause();await click(co,'Save status',article);assert.equal(data(co).applications[0].status,'Applied');assert.match(main(co),/Follow the hiring stages/);
 set(co,status,'Shortlisted');await pause();await click(co,'Save status',article);assert.equal(data(co).applications[0].status,'Shortlisted');await fill(co,'Date and time','2028-01-01T12:00',article);await click(co,'Schedule interview',article);assert.equal(data(co).applications[0].status,'Interview');
 }finally{co.close();}
 }finally{a.close();}
});
test('AOT demo: new candidate requires university confirmation, standardized assessment cancellation counts',async()=>{
 const s=seed();s.candidates[0].affiliation=undefined;
 const a=await app('/candidate/fairs/f1','candidate',{state:s});
 try{
 await fill(a,'Entry method','digital');assert.ok(a.w.document.querySelector('button.primary[disabled]'));
 await fill(a,'Entry method','physical');await fill(a,'University ID','ECU-TEST-1');await click(a,'Register');assert.equal(data(a).registrations.find(r=>r.candidateId==='c1').ticketToken,undefined);assert.match(main(a),/No digital ticket issued/);
 await go(a,'/candidate/assessments?skill=Angular');assert.equal(a.w.document.querySelector('select[name=difficulty]'),null);
 checked(a,a.w.document.querySelector('input[name=consent]'));await click(a,'Start assessment');assert.equal(data(a).attempts[0].status,'Started');assert.match(main(a),/Question 1/);
 a.w.confirm=()=>true;await click(a,'Cancel assessment');assert.equal(data(a).attempts[0].status,'Abandoned');
 await click(a,'Start assessment');assert.match(main(a),/Wait seven days/);
 }finally{a.close();}
});
test('AOT demo: flagged assessment waits for admin, then recruiter records human review and candidate accepts offer',async()=>{
 const a=await app('/candidate/assessments?skill=Angular','candidate');
 let state;
 try {
 a.w.document.querySelector('input[name=consent]').click();a.w.document.querySelector('input[name=flag]').click();
 await click(a,'Start assessment');
 for(let i=0;i<10;i++){
  const radios=a.w.document.querySelectorAll('input[type=radio]');
  if(radios.length)radios[0].click();
  else await fill(a,'Answer','A practical example includes explicit requirements, a concrete decision, testing, tradeoffs, an alternative, measurement, and a conclusion with a clear outcome.');
  await click(a,i===9?'Submit assessment':'Next question');
 }
 await new Promise(r=>setTimeout(r,800));await pause();state=data(a);assert.equal(state.results.find(r=>r.candidateId===state.candidates[0].id).review,'Pending');assert.equal(state.candidates[0].skills[0].score,50);
 }finally{a.close();}
 const admin=await app('/admin/trust','admin',{state});
 try {await fill(admin,'Human reviewer rationale','Cleared mock case');await click(admin,'Clear flag & approve');state=data(admin);assert.equal(state.results.find(r=>r.candidateId===state.candidates[0].id).review,'Approved');assert.equal(state.candidates[0].skills[0].score,state.results.find(r=>r.candidateId===state.candidates[0].id).score);}finally{admin.close();}
 state.applications[0].status='Interview';state.applications[0].interview={date:'2027-12-20T12:00',response:'Accepted',note:''};
 const co=await app('/company/applicants','company',{state});
 try {
 const article=co.w.document.querySelector('main article');
 const status=article.querySelector('select');set(co,status,'Offer');await pause();await click(co,'Save status',article);assert.match(main(co),/Complete the human interview scorecard first/);
 const criteria=article.querySelectorAll('section.card select');
 assert.equal(criteria.length,7);
 for(const el of criteria){el.selectedIndex=5;el.dispatchEvent(new co.w.Event('change',{bubbles:true}));await pause();}
 await fill(co,'Interview notes (private to company)','Good communication and practical examples.',article);await click(co,'Save human review',article);assert.ok(data(co).applications[0].humanReview);
 await click(co,'Save status',article);state=data(co);assert.equal(state.applications[0].status,'Offer');
 }finally{co.close();}
 const candidate=await app('/candidate/applications/a1','candidate',{state});
 try {await click(candidate,'Accept offer');state=data(candidate);assert.equal(state.applications[0].offerResponse,'Accepted');assert.doesNotMatch(main(candidate),/Good communication and practical examples/);}finally{candidate.close();}
 const hiring=await app('/company/applicants','company',{state});
 try {const article=hiring.w.document.querySelector('main article');set(hiring,article.querySelector('select'),'Hired');await pause();await click(hiring,'Save status',article);assert.equal(data(hiring).applications[0].status,'Hired');}finally{hiring.close();}
});
test('Platform registry upload/paste, admin cancellation, university and staff scope',async()=>{
 const admin=await app('/admin/verification','admin');let state;
 try{
 await fill(admin,'Or paste CSV','name,id,graduationYear,faculty,department\nJane Smith,ECU-TEST-123,2024,Business,Marketing');await click(admin,'Import records');assert.ok(data(admin).graduateRegistry.some(r=>r.studentId==='ECU-TEST-123'));
 await go(admin,'/admin/fairs/f1?tab=registrations');assert.match(main(admin),/Fair registrations/);state=data(admin);
 }finally{admin.close();}
 const a=await app('/candidate/fairs/f1','candidate',{state});try{await fill(a,'Entry method','digital');await fill(a,'Category','graduate');await fill(a,'University ID','ECU-GRAD-001');await fill(a,'Faculty','Engineering');await fill(a,'Department','Software Engineering');await click(a,'Register');state=data(a);assert.ok(state.registrations.find(r=>r.candidateId==='c1').ticketToken);}finally{a.close();}
 const cancel=await app('/admin/fairs/f1?tab=registrations','admin',{state});try{await click(cancel,'Cancel registration',Array.from(cancel.w.document.querySelectorAll('tr')).find(tr=>tr.textContent.includes('Omar Hassan')));state=data(cancel);assert.ok(state.registrations.find(r=>r.candidateId==='c1').cancelledAt);}finally{cancel.close();}
 const staff=await app('/staff/dashboard','staff',{state});try{await click(staff,'Scan QR Code');await fill(staff,'Ticket code','skill2work:fair-ticket:f1:'+state.registrations.find(r=>r.candidateId==='c1').ticketToken);await click(staff,'Find registration');assert.match(main(staff),/cancelled registration/);await go(staff,'/admin/verification');assert.equal(staff.w.location.pathname,'/staff/dashboard');}finally{staff.close();}
});

test('Mariam opens an empty graduate verification form and only obtains QR after correct submission',async()=>{
 const a=await app('/candidate/fairs/f1','scan');
 try{
 assert.doesNotMatch(main(a),/One entry only/);
 await fill(a,'Entry method','digital');await fill(a,'Category','graduate');
 await fill(a,'Full name (as on university record)','Mariam Adel');await fill(a,'University ID','122300015');await fill(a,'Graduation year','2024');await fill(a,'Faculty','Engineering');await fill(a,'Department','Software Engineering');await click(a,'Register');assert.match(main(a),/No matching graduate record/);
 assert.equal(data(a).registrations.length,0);
 await fill(a,'Graduation year','2025');await click(a,'Register');assert.ok(data(a).registrations.find(r=>r.candidateId==='c-mobile-scan-fixture')?.ticketToken);
 assert.match(main(a),/One entry only/);
 }finally{a.close();}
});
