import { scanCandidateId, scanFixtureId, scanFixtureToken, scanGraduate } from './gate-demo';
import { Candidate, DemoState, Fair, FairRegistration, GraduateRecord, User } from './models';
export type GraduateInput = Omit<GraduateRecord,'universityId'|'graduationYear'>&{graduationYear:number|null};
export type EntryInput = {method:'physical'|'digital'; category:'student'|'graduate'; studentId:string; name:string; graduationYear:number|null; faculty:string; department:string};
export const normalized = (s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const canonicalId = (s:string)=>s.trim().toUpperCase();
export function similarName(a:string,b:string){
 const x=normalized(a).split(' '),y=normalized(b).split(' ');
 if(x.length!==y.length || x.length<2)return false;
 let differences=0;
 for(let k=0;k<x.length;k++){
  if(x[k]===y[k])continue;
  const p=x[k],q=y[k];if(Math.min(p.length,q.length)<4 || Math.abs(p.length-q.length)>1)return false;
  let i=0,j=0,n=0;
  while(i<p.length&&j<q.length){if(p[i]===q[j]){i++;j++;}else{n++;if(p.length>=q.length)i++;if(q.length>=p.length)j++;}}
  n+=p.length-i+q.length-j;
  if(n>1||++differences>1)return false;
 }
 return true;
}
export const fairEnd=(f:Fair)=>Date.parse(f.endsAt??new Date(Date.parse(f.date)+8*3600000).toISOString());
export function matchGraduate(d:DemoState, universityId:string, input:GraduateInput){
 return (d.graduateRegistry??[]).find(r=>r.universityId===universityId&&canonicalId(r.studentId)===canonicalId(input.studentId)&&r.graduationYear===Number(input.graduationYear)&&normalized(r.faculty)===normalized(input.faculty)&&normalized(r.department)===normalized(input.department)&&similarName(r.name,input.name));
}
export function assertUniqueIdentity(d:DemoState,candidateId:string,universityId:string,studentId:string){
 const id=canonicalId(studentId);
 if(d.candidates.some(c=>c.id!==candidateId&&c.universityId===universityId&&c.affiliation?.source&&c.affiliation.status==='Verified'&&canonicalId(c.affiliation.studentId)===id)||
 d.registrations.some(r=>r.candidateId!==candidateId&&!r.cancelledAt&&d.fairs.some(f=>f.id===r.fairId&&f.universityId===universityId)&&canonicalId(r.studentId)===id))
 throw Error('This university ID is already linked to another account.');
}
export function registerEntry(d:DemoState,u:User|undefined,fairId:string,input:EntryInput,id:string,token:string,now=Date.now()){
 const c=d.candidates.find(c=>c.id===u?.entityId),f=d.fairs.find(f=>f.id===fairId);
 if(u?.role!=='candidate'||!c||!f||c.universityId!==f.universityId)throw Error('This fair is limited to its university.');
 if(now>=fairEnd(f))throw Error('Registration has closed.');
 if(input.method!=='physical'&&input.method!=='digital'||!['student','graduate'].includes(input.category))throw Error('Select an entry method and category.');
 if(f.eligibility&&f.eligibility!=='both'&&f.eligibility!==(input.category==='student'?'students':'graduates'))throw Error('Your category is not eligible for this event.');
 const sid=canonicalId(input.studentId),name=input.name.trim();
 if(!/^[A-Z0-9-]{3,40}$/.test(sid)||normalized(name).split(' ').length<2)throw Error('Enter your full name and university ID.');
 if(d.registrations.some(r=>r.fairId===fairId&&r.candidateId===c.id&&!r.cancelledAt))throw Error('Already registered.');
 if(d.registrations.some(r=>r.fairId===fairId&&canonicalId(r.studentId)===sid&&r.checkedInAt))throw Error('Entry already recorded.');
 if(f.capacity&&d.registrations.filter(r=>r.fairId===fairId&&!r.cancelledAt).length>=f.capacity)throw Error('Fair is full.');
 if((c.affiliation?.source&&c.affiliation.status==='Verified'&&canonicalId(c.affiliation.studentId)!==sid)||d.registrations.some(r=>r.candidateId===c.id&&!r.cancelledAt&&d.fairs.some(x=>x.id===r.fairId&&x.universityId===f.universityId)&&canonicalId(r.studentId)!==sid))throw Error('Use your linked university ID.');
 assertUniqueIdentity(d,c.id,f.universityId,sid);
 let officialName=name;
 if(input.method==='digital'){
  if(input.category!=='graduate')throw Error('Current students without a physical ID cannot register digitally.');
  const r=matchGraduate(d,f.universityId,input);
  if(!r)throw Error('No matching graduate record. Contact your university outside the platform.');
  officialName=r.name;
  if(c.id===scanCandidateId&&f.id==='f1'&&sid===scanGraduate.studentId){id=scanFixtureId;token=scanFixtureToken;}
  c.affiliation={studentId:sid,email:'',status:'Verified',source:'graduate-registry',officialName,date:new Date(now).toISOString(),reason:'Graduate registry matched; identity checked at the gate.'};
 }
 d.registrations.push({id,candidateId:c.id,fairId,studentId:sid,officialName,category:input.category,method:input.method,...(input.method==='digital'?{ticketToken:token}:{})});
}
// Only the named fictional presentation fixture can be reconstructed on an independent demo browser.
// This is not proof of issuance; production tickets require a shared authenticated backend.
function materializeScanFixture(d:DemoState,fairId:string,method:'physical'|'digital',value:string,now:number){
 if(fairId!=='f1'||method!=='digital'||value.trim()!=='skill2work:fair-ticket:f1:'+scanFixtureToken)return false;
 if(d.registrations.some(r=>r.fairId===fairId&&(r.candidateId===scanCandidateId||r.ticketToken===scanFixtureToken)))return false;
 const account=d.users.find(u=>u.role==='candidate'&&u.entityId===scanCandidateId&&u.email==='scan@skill2work.demo');
 if(!account)return false;
 registerEntry(d,account,fairId,{...scanGraduate,method:'digital',category:'graduate'},scanFixtureId,scanFixtureToken,now);
 return true;
}
export function previewEntry(d:DemoState,u:User|undefined,fairId:string,method:'physical'|'digital',value:string,now=Date.now()):{registration:FairRegistration;candidate:Candidate;graduationYear:number|undefined}{
 const f=d.fairs.find(f=>f.id===fairId);
 if(u?.role!=='staff'||u.entityId!==fairId||!f)throw Error('Not authorized for this event.');
 if(now<Date.parse(f.date)||now>=fairEnd(f))throw Error('Check-in is only available during the event.');
 const r=d.registrations.find(r=>r.fairId===fairId&&r.method===method&&(method==='digital'?!!r.ticketToken&&value.trim()==='skill2work:fair-ticket:'+fairId+':'+r.ticketToken:canonicalId(r.studentId)===canonicalId(value))&&!r.cancelledAt);
 if(!r){const copy=structuredClone(d);if(materializeScanFixture(copy,fairId,method,value,now))return previewEntry(copy,u,fairId,method,value,now);throw Error('Invalid or cancelled registration for this event.');}
 if(r.checkedInAt||d.registrations.some(x=>x.fairId===fairId&&canonicalId(x.studentId)===canonicalId(r.studentId)&&x.checkedInAt))throw Error('Ticket or ID already used. Access denied.');
 const c=d.candidates.find(c=>c.id===r.candidateId);
 if(!c||c.universityId!==f.universityId)throw Error('Invalid affiliation.');
 if(method==='digital'&&(c.affiliation?.source!=='graduate-registry'||c.affiliation.status!=='Verified'||canonicalId(c.affiliation.studentId)!==canonicalId(r.studentId)))throw Error('Invalid affiliation.');
 assertUniqueIdentity(d,c.id,f.universityId,r.studentId);
 const graduate=d.graduateRegistry?.find(g=>g.universityId===f.universityId&&canonicalId(g.studentId)===canonicalId(r.studentId));
 return {registration:r,candidate:c,graduationYear:graduate?.graduationYear};
}
export function admitEntry(d:DemoState,u:User|undefined,fairId:string,method:'physical'|'digital',value:string,observedName:string,confirmed:boolean,now=Date.now()){
 const preview=previewEntry(d,u,fairId,method,value,now);
 if(!confirmed||!similarName(preview.registration.officialName??'',observedName))throw Error('Confirm the original identity document and match the full name.');
 if(!d.registrations.some(r=>r.id===preview.registration.id))materializeScanFixture(d,fairId,method,value,now);
 const {registration:r,candidate:c}=previewEntry(d,u,fairId,method,value,now);
 if(method==='physical'&&c.affiliation?.source!=='graduate-registry')c.affiliation={studentId:r.studentId,email:'',status:'Verified',source:'physical-id',officialName:r.officialName,date:new Date(now).toISOString(),reason:'Physical card confirmed by event staff.'};
 r.checkedInAt=new Date(now).toISOString();
 return r;
}
export function upsertGraduates(d:DemoState,u:User|undefined,universityId:string,rows:GraduateRecord[]){
 if(u?.role!=='admin'||!d.universities.some(x=>x.id===universityId))throw Error('Platform admin required.');
 if(!rows.length||rows.some(r=>r.universityId!==universityId)||new Set(rows.map(r=>canonicalId(r.studentId))).size!==rows.length)throw Error('Invalid or duplicate graduate records.');
 const map=new Map((d.graduateRegistry??[]).map(r=>[r.universityId+':'+canonicalId(r.studentId),r]));
 for(const r of rows)map.set(universityId+':'+canonicalId(r.studentId),r);
 d.graduateRegistry=[...map.values()];
}
