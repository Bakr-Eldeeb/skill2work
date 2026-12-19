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
 await fill(a,'Student ID','122300001');await click(a,'Register');
 const reg=data(a).registrations[0];assert.ok(reg?.ticketToken);
 const payload='skill2work:fair-ticket:'+reg.fairId+':'+reg.ticketToken;
 const univ=await app('/university/fairs/f1?tab=registrations','university',{state:data(a)});
 try{
 await fill(univ,'Scan result / ticket payload',payload);await click(univ,'Validate entry');assert.ok(data(univ).registrations[0].checkedInAt);
 await fill(univ,'Scan result / ticket payload',payload);await click(univ,'Validate entry');assert.match(main(univ),/already used/);
 await go(univ,'/university/verification');assert.match(main(univ),/University verification/);
 }finally{univ.close();}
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
 assert.match(main(a),/University approval required/);assert.equal(a.w.document.querySelector('input[name=studentId]'),null);
 await go(a,'/candidate/verification');await fill(a,'Student ID','ECU-TEST-1');await fill(a,'University email','student@ecu.example');await click(a,'Request verification');assert.equal(data(a).candidates[0].affiliation.status,'Pending');
 const u=await app('/university/verification','university',{state:data(a)});
 try{
 const row=[...u.w.document.querySelectorAll('article')].find(el=>text(el).includes('Omar Hassan'));
 assert.ok(row);await fill(u,'Review reason / registry evidence','Matched demo registry',row);await click(u,'Verify',row);assert.equal(data(u).candidates[0].affiliation.status,'Verified');
 }finally{u.close();}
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
