import { DemoState } from './models';
export function addFairDemo(d:DemoState){
 if(d.audit?.some(x=>x.action==='ECU fair demo v3 seeded'))return;
 const ecu=d.universities.find(x=>x.id==='u1');
 if(ecu)Object.assign(ecu,{name:'Egyptian Chinese University (ECU)',location:'Cairo, Egypt',website:'https://ecu.edu.eg',description:'Career services and campus events. Explore employer participation, graduate opportunities and attendance insights.',campuses:'Cairo, Egypt'});
 const firms=[
 ['Valeo Egypt','Automotive software & engineering','https://www.valeo.com','Junior Embedded Software Engineer','C++','OOP','Talent Acquisition Coordinator','Communication','Recruitment'],
 ['Vodafone Egypt','Telecommunications','https://web.vodafone.com.eg','Full Stack Developer','Angular','TypeScript','Customer Care Advisor','Communication','Customer Service'],
 ['IBM Egypt','Technology consulting','https://www.ibm.com','Junior Data Analyst','SQL','Python','Business Operations Associate','Excel','Communication'],
 ['Microsoft Egypt','Cloud & software','https://www.microsoft.com','Cloud Support Engineer','Networking','Azure','Marketing Coordinator','Communication','Digital Marketing']
 ];
 for(let i=0;i<firms.length;i++){
 const [name,industry,website,title,a,b,other,c,e]=firms[i];const cid='co'+(i+1),co=d.companies.find(x=>x.id===cid);
 if(!co)continue;
 Object.assign(co,{name,industry,website,location:'Cairo, Egypt',description:industry+' team based in Egypt. Explore early-career opportunities, technical roles and professional development. ',contactEmail:'company'+(i+1)+'@example.test'});
 const user=d.users.find(x=>x.role==='company'&&x.entityId===cid);if(user)user.name=name;
 const j=d.jobs.find(x=>x.id==='j'+(i+1));if(j&&i!==0)Object.assign(j,{title,description:'Collaborate with cross-functional teams, develop practical solutions and communicate technical decisions.',skills:[{name:a,must:true,minimum:60},{name:b,must:true,minimum:60},{name:'Communication',must:false}]});
 if(i===0&&j)Object.assign(j,{description:'Build accessible interfaces and collaborate with engineering and design teams.'});
 if(!d.jobs.some(x=>x.id==='demo-nontech-'+i))d.jobs.push({id:'demo-nontech-'+i,companyId:cid,title:other,description:'Support day-to-day operations, collaborate with teams and contribute to a positive customer experience.',location:'Cairo',mode:'On-site',type:'Full-time',experience:'0–2 years',salary:'',published:true,skills:[{name:c,must:true,minimum:60},{name:e,must:true,minimum:60}]});
 if(i===0&&!d.jobs.some(x=>x.id==='demo-embedded'))d.jobs.push({id:'demo-embedded',companyId:cid,title,description:'Develop and test embedded software solutions with an engineering team.',location:'Cairo',mode:'Hybrid',type:'Full-time',experience:'0–2 years',salary:'',published:true,skills:[{name:a,must:true,minimum:60},{name:b,must:true,minimum:60}]});
 }
 const u=d.users.find(x=>x.role==='university'&&x.entityId==='u1');if(u&&ecu)u.name=ecu.name;
 const f=d.fairs.find(x=>x.id==='f1');if(f){f.name='ECU Career Fair 2027';f.date=new Date(Date.now()-3600000).toISOString();f.endsAt=new Date(Date.now()+8*3600000).toISOString();f.eligibility='both';f.description='Explore career opportunities, meet employers and connect with recruiting teams. Register with your university ID or verify your graduate record for a digital ticket.';f.companies=Array.from({length:4},(_,i)=>({companyId:'co'+(i+1),jobIds:d.jobs.filter(j=>j.companyId==='co'+(i+1)&&j.published).map(j=>j.id)}));}
 d.users.push({id:'staff-ecu-demo',email:'staff@skill2work.demo',password:'Demo123!',name:'ECU Event Staff (demo)',role:'staff',entityId:'f1'});
 d.graduateRegistry??=[{universityId:'u1',studentId:'ECU-GRAD-001',name:'Omar Hassan',graduationYear:2025,faculty:'Engineering',department:'Software Engineering'},{universityId:'u1',studentId:'ECU-GRAD-002',name:'Nour Tarek',graduationYear:2024,faculty:'Business',department:'Marketing'}];
 for(const c of d.candidates)if(c.affiliation&&!c.affiliation.source)c.affiliation=undefined;
 for(const r of d.registrations)if(!r.method&&!r.cancelledAt)r.cancelledAt=new Date().toISOString();
 (d.audit??=[]).push({actor:'System (demo seed)',action:'ECU fair demo v3 seeded',date:new Date().toISOString()});
}
