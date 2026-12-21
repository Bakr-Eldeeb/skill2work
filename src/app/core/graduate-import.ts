import { GraduateRecord } from './models';
import { canonicalId,normalized } from './fair-access';
export function csvRows(text:string):string[][]{
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&(c===','||c==='\n'||c==='\r')){row.push(cell);cell='';if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;rows.push(row);row=[];}}else cell+=c;}
 if(quoted)throw Error('Unclosed CSV quote.');if(cell||row.length)rows.push([...row,cell]);return rows.filter(r=>r.some(c=>c.trim()));
}
export function toGraduateRecords(rows:string[][],universityId:string):GraduateRecord[]{
 const header=rows.shift()?.map(s=>s.replace(/^\uFEFF/,'').toLowerCase().replace(/[^a-z]/g,''))??[];
 const cols=[['name','fullname'],['id','studentid','universityid'],['graduationyear','year'],['faculty','college'],['department']].map(names=>header.findIndex(h=>names.includes(h)));
 if(cols.some(i=>i<0)||!rows.length||rows.length>10000)throw Error('Use name,id,graduationYear,faculty,department (1–10000 rows).');
 const seen=new Set<string>();
 return rows.map((r,i)=>{const [name,id,year,faculty,department]=cols.map(j=>String(r[j]??'').trim());const studentId=canonicalId(id),graduationYear=Number(year);
 if(!/^[A-Z0-9-]{3,40}$/.test(studentId)||normalized(name).split(' ').length<2||!Number.isInteger(graduationYear)||graduationYear<1950||graduationYear>new Date().getFullYear()||!faculty||!department||seen.has(studentId))throw Error('Invalid or duplicate row '+(i+2)+'. Check text IDs, names, year, faculty and department.');
 seen.add(studentId);return {universityId,studentId,name,graduationYear,faculty,department};});
}
// Minimal bounded XLSX reader: first worksheet, shared/inline strings and numeric cells, no macros or formulas.
export async function xlsxRows(buffer:ArrayBuffer):Promise<string[][]>{
 const dv=new DataView(buffer),bytes=new Uint8Array(buffer);if(bytes.length>5*1024*1024)throw Error('File exceeds 5 MB.');
 let end=bytes.length-22;while(end>=Math.max(0,bytes.length-65557)&&dv.getUint32(end,true)!==0x06054b50)end--;
 if(end<0||dv.getUint32(end,true)!==0x06054b50)throw Error('Invalid XLSX.');
 let pos=dv.getUint32(end+16,true);const files=new Map<string,{method:number,size:number,offset:number,raw:number}>();const count=dv.getUint16(end+10,true);
 if(count>500)throw Error('Too many ZIP entries.');
 for(let i=0;i<count;i++){if(dv.getUint32(pos,true)!==0x02014b50)throw Error('Invalid ZIP directory.');const n=dv.getUint16(pos+28,true),extra=dv.getUint16(pos+30,true),comment=dv.getUint16(pos+32,true);const name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+n));files.set(name,{method:dv.getUint16(pos+10,true),size:dv.getUint32(pos+20,true),raw:dv.getUint32(pos+24,true),offset:dv.getUint32(pos+42,true)});pos+=46+n+extra+comment;}
 async function xml(path:string){const f=files.get(path);if(!f)return null;if(f.raw>12*1024*1024||f.size>5*1024*1024)throw Error('Workbook entry too large.');const o=f.offset;if(dv.getUint32(o,true)!==0x04034b50)throw Error('Invalid ZIP entry.');const start=o+30+dv.getUint16(o+26,true)+dv.getUint16(o+28,true);const data=bytes.slice(start,start+f.size);let out:Uint8Array;
 if(f.method===0)out=data;else if(f.method===8){const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();const parts:Uint8Array[]=[];let total=0;while(true){const v=await reader.read();if(v.done)break;total+=v.value.length;if(total>12*1024*1024){await reader.cancel();throw Error('Workbook exceeds expanded size limit.');}parts.push(v.value);}out=new Uint8Array(total);let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length;}}else throw Error('Unsupported XLSX compression.');
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(out),'application/xml');if(doc.querySelector('parsererror'))throw Error('Invalid workbook XML.');return doc;
 }
 const workbook=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');const sheet=workbook?.getElementsByTagName('sheet')[0];const rid=sheet?.getAttribute('r:id');const target=Array.from(rels?.getElementsByTagName('Relationship')??[]).find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target');const path=target?(target.startsWith('/')?target.slice(1):'xl/'+target):'xl/worksheets/sheet1.xml';
 const strings=await xml('xl/sharedStrings.xml');const ss=Array.from(strings?.getElementsByTagName('si')??[]).map(si=>Array.from(si.getElementsByTagName('t')).map(t=>t.textContent??'').join(''));
 const ws=await xml(path);if(!ws)throw Error('No first worksheet.');
 return Array.from(ws.getElementsByTagName('row')).map(r=>{const cells:string[]=[];for(const c of Array.from(r.getElementsByTagName('c'))){const ref=c.getAttribute('r')??'';const letters=ref.match(/^[A-Z]+/)?.[0]??'A';let col=0;for(const l of letters)col=col*26+l.charCodeAt(0)-64;if(col>100)throw Error('Too many columns.');if(c.getElementsByTagName('f').length)throw Error('Use values, not formulas.');const v=c.getElementsByTagName('v')[0]?.textContent??'';cells[col-1]=c.getAttribute('t')==='s'?ss[Number(v)]??'':c.getAttribute('t')==='inlineStr'?Array.from(c.getElementsByTagName('t')).map(x=>x.textContent).join(''):v;}return cells;}).filter(r=>r.some(c=>c?.trim()));
}
