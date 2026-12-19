import type { Candidate, DemoState, PortfolioProject } from './models';

const portfolio:PortfolioProject[]=[
 {id:'bakr-gymvance',title:'Gymvance',category:'Gym management SaaS',description:'Full-stack gym management platform covering memberships, renewals, attendance, payments, subscriptions, branches, employee permissions and bilingual daily operations.',skills:'Angular, TypeScript, Supabase',team:'Not specified',role:'Full Stack Developer',website:'https://gymvanceapp.com/login',thumbnail:'assets/project-covers/gymvance.webp'},
 {id:'bakr-biteflow',title:'BiteFlow',category:'Restaurant ordering · Course project',description:'A local single-restaurant platform with customizable meals, kitchen preparation, delivery and admin workflows. Developed as a C++ Software Design Patterns course project.',skills:'C++, SQLite, TypeScript',team:'Not specified',github:'https://github.com/Bakr-Eldeeb/Biteflow'},
 {id:'bakr-skill2work',title:'Skill2Work',category:'Graduation project · Recruitment',description:'A skills-based recruitment platform connecting candidates, employers and universities. Features include a candidate portfolio, skill assessments and evidence, job matching, application workflows and career-fair registration. Angular demo with mock data.',skills:'Angular, TypeScript',team:'Team',github:'https://github.com/Bakr-Eldeeb/skill2work',website:'https://bakr-eldeeb.github.io/skill2work/',thumbnail:'assets/project-covers/skill2work.webp'},
 {id:'bakr-cvm',title:'CV Masterpiece',category:'Career services website',description:'Responsive business website for CV writing, LinkedIn optimization, portfolio services and career-development packages; includes service sections, testimonials and lead-generation flows.',skills:'HTML5, CSS3, JavaScript',team:'Not specified',role:'Frontend Developer',github:'https://github.com/Bakr-Eldeeb/cvmasterpiece',website:'https://www.cvmasterpiece.com/',thumbnail:'assets/project-covers/cvmasterpiece.webp'},
 {id:'bakr-mobile',title:'Mobile Hub',category:'E-commerce application',description:'Angular e-commerce application for browsing mobile devices, searching and filtering products, managing cart quantities and viewing store locations.',skills:'Angular, TypeScript, HTML5, CSS3, Angular Data Service',team:'Not specified',role:'Frontend / Angular Developer',github:'https://github.com/Bakr-Eldeeb/mobile-hub',website:'https://mobile-hub-gamma.vercel.app/',thumbnail:'assets/project-covers/mobilehub.webp'}
];
const demoScores:Record<string,number>={'HTML5':94,'CSS3':92,'JavaScript':88,'Angular':93,'TypeScript':90,'C#':85,'.NET Framework':82,'OOP':89,'SQL':87,'MySQL':84};
function addPresentationEvidence(d:DemoState,c:Candidate){
 // Local presentation fixture only; never overwrite a completed assessment.
 if(d.audit?.some(a=>a.action==='Bakr demo portfolio evidence seeded'))return;
 c.cover ||= 'assets/demo-profile/bakr-cover.webp';
 const date=new Date(Date.now()-10*86400000).toISOString();
 for(const skill of c.skills){
  const score=demoScores[skill.name];
  if(score===undefined||skill.score!==undefined||d.results.some(r=>r.candidateId===c.id&&r.skill===skill.name))continue;
  Object.assign(skill,{score,date,simulated:true,review:'Approved',summary:'Simulated presentation result — not an actual assessment or certificate.'});
  d.results.push({id:'bakr-demo-evidence-'+skill.name,candidateId:c.id,skill:skill.name,score,date,simulated:true,review:'Approved',strengths:'Illustrative skill evidence for the presentation.',weaknesses:'Practice result only; actual assessment is required in production.',explanations:['Synthetic data, not an actual AI or human evaluation.'],topics:[{topic:'Demo skill score',score}]});
 }
 (d.audit??=[]).push({actor:'System (demo seed)',action:'Bakr demo portfolio evidence seeded',date});
}
export function addBakrDemo(d:DemoState){
 const existing=d.candidates.find(c=>c.id==='c-bakr-demo');
 if(existing){addPresentationEvidence(d,existing);return;}
 if(d.candidates.some(c=>c.id==='c-bakr-demo')||d.users.some(u=>u.email==='bakr@skill2work.demo'))return;
 const c:Candidate={
  id:'c-bakr-demo',name:'Bakr Eldeeb',headline:'Full Stack Developer',location:'Cairo, Egypt',universityId:'u1',track:'Frontend Development',
  bio:'Full Stack Developer and Software Engineering student with professional front-end experience at UIS. I build practical, maintainable web applications using Angular and JavaScript, C# and .NET, SQL, Supabase and Firebase.',
  education:'Software Engineering · Expected graduation 2027',experience:'Front-End Developer at UIS · Nov 2025 – Aug 2026',projects:'Selected project portfolio',
  github:'https://github.com/Bakr-Eldeeb',linkedin:'https://www.linkedin.com/in/bakr-eldeeb',photo:'assets/demo-profile/bakr.webp',shareContact:false,contactEmail:'',phone:'',
  skills:['HTML5','CSS3','JavaScript','Angular','TypeScript','C#','.NET Framework','OOP','SQL','MySQL','Supabase','Firebase'].map(name=>({name})),
  portfolio:structuredClone(portfolio),
  educationEntries:[{id:'bakr-edu',title:'Software Engineering',organization:'Egyptian Chinese University · College of Engineering',start:'',end:'2027',description:'Expected graduation: 2027.'},
  ...['Full Stack Development — Digital Egypt Pioneers Initiative (DEPI)','Back-End Development with .NET — Route Academy','Back-End Development with .NET — MEC Academy','Front-End Development — MEC Academy'].map((title,i)=>({id:'bakr-training-'+i,title:title.split(' — ')[0],organization:title.split(' — ')[1],start:'',end:'',description:'Training and courses'}))],
  experienceEntries:[{id:'bakr-uis',title:'Front-End Developer',organization:'UIS',start:'2025-11',end:'2026-08',description:'Built frontend projects from scratch, implemented client-requested interface and functionality changes, and maintained existing client-facing web projects.'}]
 };
 addPresentationEvidence(d,c);d.candidates.push(c);d.users.push({id:'user-bakr-demo',email:'bakr@skill2work.demo',password:'Demo123!',role:'candidate',entityId:c.id,name:c.name});
}
