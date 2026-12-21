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
export function addGateDemo(d:DemoState){
 if(d.audit?.some(a=>a.action==='Mobile gate fixtures v4 seeded'))return;
 d.graduateRegistry??=[];
 for(const r of exampleGraduates)if(!d.graduateRegistry.some(g=>g.universityId===r.universityId&&g.studentId===r.studentId))d.graduateRegistry.push(r);
 const f=d.fairs.find(x=>x.id==='f1');
 if(f&&f.name==='ECU Career Fair 2027'){f.date=new Date(Date.now()-3600000).toISOString();f.endsAt=new Date(Date.now()+36*3600000).toISOString();}
 // Pre-issued, fixed test ticket exists on every installation so two browsers can demonstrate scanning without a server.
 const sample=exampleGraduates[1],cid='c-mobile-scan-fixture';
 if(f&&!d.candidates.some(c=>c.id===cid)&&!d.registrations.some(r=>r.studentId===sample.studentId&&!r.cancelledAt)&&!d.candidates.some(c=>c.affiliation?.studentId===sample.studentId&&c.affiliation?.source)){
  d.candidates.push({id:cid,name:sample.name,universityId:'u1',location:'Cairo, Egypt',track:'Software Engineering',bio:'Graduate profile',education:'BSc Software Engineering · 2025',experience:'',projects:'',skills:[],affiliation:{studentId:sample.studentId,email:'',status:'Verified',source:'graduate-registry',officialName:sample.name,date:new Date().toISOString()}});
  d.users.push({id:'u-mobile-scan-fixture',entityId:cid,name:sample.name,role:'candidate',email:'scan@skill2work.demo',password:'Demo123!'});
  d.registrations.push({id:scanFixtureId,candidateId:cid,fairId:'f1',studentId:sample.studentId,method:'digital',category:'graduate',officialName:sample.name,ticketToken:'c50f99f7-86f4-49e2-b320-05319277f618'});
 }
 (d.audit??=[]).push({actor:'System (demo seed)',action:'Mobile gate fixtures v4 seeded',date:new Date().toISOString()});
}
