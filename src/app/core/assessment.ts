import { AssessmentQuestion, Skill } from './models';
export const DEMO_QUESTION_SECONDS=120;
export const QUESTION_COUNT:Record<string,number>={Standard:10};
const banks:Record<string,[string,string,string,string][]> = {
 angular:[['Which Angular feature declares a reusable UI unit?','Component','Interceptor','Environment variable'],['Which mechanism supplies application services?','Dependency injection','CSS cascade','Local storage'],['How should a component react to a signal update?','Read the signal in a reactive template','Poll the DOM','Reload the page']],
 typescript:[['What does a TypeScript interface describe?','A structural type contract','Runtime encryption','A database table'],['How do you safely handle an unknown value?','Narrow its type before using it','Cast every value to any','Disable checks'],['What does a generic parameter help preserve?','Type information across reusable code','CSS specificity','HTTP caching']],
 sql:[['What does a primary key identify?','A unique row','A database password','A column color'],['What does an INNER JOIN return?','Matching rows from both sides','Every row regardless of match','Only duplicate columns'],['How can a query avoid unsafe string interpolation?','Use parameterized queries','Concatenate user input','Disable constraints']]
};
export function questions(skills:string[], _difficulty:string):AssessmentQuestion[]{
 return skills.flatMap(skill=>Array.from({length:10},(_,i)=>{
 const bank=banks[skill.trim().toLowerCase()]??[
 [`What is a reliable way to check your understanding of ${skill}?`,'Apply it to a concrete problem and validate the result','Memorize a label without context','Avoid testing'],
 [`When choosing an approach with ${skill}, what should you establish first?`,'Requirements and constraints','The longest possible solution','An unrelated tool'],
 [`How do you evaluate a result involving ${skill}?`,'Compare it with explicit success criteria','Assume it is correct','Ignore feedback']];
 const open=[`Describe a practical task using ${skill} and explain your decisions.`,`Explain how you would investigate an unexpected issue involving ${skill}.`,`Give an example of testing a solution using ${skill} against a requirement.`,`How would you communicate trade-offs in a ${skill} solution to a teammate?`,`Design a maintainable solution involving ${skill} under conflicting constraints.`,`Describe a limitation of ${skill}, how you would detect it, and an alternative.`,`Explain how you would validate assumptions, measure results and handle failure in a complex ${skill} project.`];
 if(i<3){const [prompt,correct,...wrong]=bank[i];const options=[correct,...wrong];const k=i%3;return {id:skill+'-'+i,skill,type:'mcq' as const,prompt,options:[...options.slice(k),...options.slice(0,k)],correctAnswer:correct};}
 return {id:skill+'-'+i,skill,type:'open' as const,prompt:open[i-3]};
 }));
}
export function fixtureScore(skill:string){return 65+([...skill].reduce((n,c)=>n+c.charCodeAt(0),0)%26);}
export function nextAssessmentTime(skill:Skill):number{return skill.date?Date.parse(skill.date)+7*86400000:0;}
