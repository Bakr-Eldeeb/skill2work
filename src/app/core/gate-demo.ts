import { DemoState, GraduateRecord } from './models';
// Fictional QA fixtures, not university-supplied records.
const names=[
 'Omar Hassan',
 'Mariam Adel',
 'Youssef Nabil',
 'Salma Mostafa',
 'Ahmed Farouk',
 'Nour Tarek',
 'Karim Emad',
 'Hana Mahmoud',
 'Ali Samir',
 'Dina Hossam',
 'Mostafa Yasser',
 'Jana Khaled',
 'Mohamed Sherif',
 'Farah Amr',
 'Hassan Wael',
 'Laila Hany',
 'Mahmoud Ashraf',
 'Sara Ibrahim',
 'Amir Tamer',
 'Menna Osama'
];
export const exampleGraduates:GraduateRecord[]=names.map((name,i)=>({universityId:'u1',studentId:String(122300014+i),name,graduationYear:i<10?2025:2026,faculty:'Engineering',department:'Software Engineering'}));
export const scanFixtureId='fixture-mobile-ticket';
export const scanCandidateId='c-mobile-scan-fixture';
export const scanFixtureToken='d96f7c1b-4572-4fcd-92b6-434a3ad77470';
export const scanGraduate=exampleGraduates[1];
export function addGateDemo(d:DemoState){
 if(d.audit?.some(a=>a.action==='Mobile gate form v5 seeded'))return;
 d.graduateRegistry??=[];
 for(const r of exampleGraduates)if(!d.graduateRegistry.some(g=>g.universityId===r.universityId&&g.studentId===r.studentId))d.graduateRegistry.push(r);
 const f=d.fairs.find(x=>x.id==='f1');
 if(f&&f.name==='ECU Career Fair 2027'&&!d.audit?.some(a=>a.action==='Mobile gate fixtures v4 seeded')){f.date=new Date(Date.now()-3600000).toISOString();f.endsAt=new Date(Date.now()+36*3600000).toISOString();}
 // Migrate away from the old pre-issued fixture only. Leave real user-created local records alone.
 const old=d.registrations.find(r=>r.id===scanFixtureId&&r.candidateId===scanCandidateId&&r.ticketToken==='c50f99f7-86f4-49e2-b320-05319277f618');
 if(old){
  d.registrations=d.registrations.filter(r=>r!==old);
  const c=d.candidates.find(c=>c.id===scanCandidateId);
  if(c?.affiliation?.studentId===scanGraduate.studentId&&!d.registrations.some(r=>r.candidateId===c.id&&!r.cancelledAt))delete c.affiliation;
 }
 if(f&&!d.candidates.some(c=>c.id===scanCandidateId)){
  d.candidates.push({id:scanCandidateId,name:scanGraduate.name,universityId:'u1',location:'Cairo, Egypt',track:'Software Engineering',bio:'Graduate profile',education:'BSc Software Engineering · 2025',experience:'',projects:'',skills:[]});
 }
 if(f&&!d.users.some(u=>u.entityId===scanCandidateId))
  d.users.push({id:'u-mobile-scan-fixture',entityId:scanCandidateId,name:scanGraduate.name,role:'candidate',email:'scan@skill2work.demo',password:'Demo123!'});
 (d.audit??=[]).push({actor:'System (demo seed)',action:'Mobile gate form v5 seeded',date:new Date().toISOString()});
}
