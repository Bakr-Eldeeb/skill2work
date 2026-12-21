import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DemoRepository } from '../../core/store';
import { Preferences } from '../../core/preferences';
import { csvRows, toGraduateRecords, xlsxRows } from '../../core/graduate-import';
@Component({selector:'s2w-verification',imports:[FormsModule,RouterLink],template:`
<section class="card trust-panel">
<h1>{{l(admin?'Graduate registry':'University verification',admin?'سجل الخريجين':'التحقق الجامعي')}}</h1>
@if(admin){
<p>{{l('Platform-admin workspace. Import synthetic university records only. Existing IDs are updated and new IDs are added.','مساحة إدارة المنصة. استخدم بيانات خريجين وهمية فقط. يتم تحديث الأرقام الموجودة وإضافة الجديدة.')}}</p>
<label>{{l('University','الجامعة')}}<select [(ngModel)]="university">@for(u of s.state().universities;track u.id){<option [value]="u.id">{{u.name}}</option>}</select></label>
<label>{{l('CSV or Excel (.xlsx)','ملف CSV أو Excel')}}<input type="file" accept=".csv,.xlsx" (change)="load($event)"></label>
<label>{{l('Or paste CSV','أو ألصق CSV')}}<textarea [(ngModel)]="csv" rows="5" placeholder="name,id,graduationYear,faculty,department"></textarea></label>
<button class="primary" (click)="saveCsv()">{{l('Import records','استيراد السجلات')}}</button>
<p>{{count}} {{l('records in selected university','سجل في الجامعة المختارة')}}</p>
<a class="secondary" href="assets/graduate-registry-sample.csv" download>{{l('Download sample CSV','تنزيل نموذج CSV')}}</a> <a class="secondary" href="assets/graduate-registry-sample.xlsx" download>Excel template</a>
} @else if(s.user()?.role==='candidate'){
<p class="badge">{{s.candidate().affiliation?.status??l('Not verified','غير موثق')}}</p>
<p>{{l('Register for an event using your physical university ID or match the graduate registry to receive a digital ticket. Identity is verified at the gate.','سجل في الفعالية بالكارنيه الأصلي أو طابق بيانات الخريجين للحصول على تذكرة رقمية. يتم التحقق من الهوية عند البوابة.')}}</p>
@if(s.candidate().affiliation?.source){<p>{{s.candidate().affiliation?.studentId}} · {{s.candidate().affiliation?.reason}}</p>}
<a class="primary" routerLink="/candidate/fairs">{{l('Career fairs','معارض التوظيف')}}</a>
} @else {<p>{{l('Graduate records and admissions are managed by platform staff.','تدير المنصة سجلات الخريجين وتصاريح الدخول.')}}</p>}
@if(message){<p class="success" role="status">{{message}}</p>} @if(error){<p class="error" role="alert">{{error}}</p>}
</section>`})
export class Verification{
 s=inject(DemoRepository);p=inject(Preferences);university='u1';csv='';error='';message='';
 get admin(){return this.s.user()?.role==='admin';}
 get count(){return (this.s.state().graduateRegistry??[]).filter(r=>r.universityId===this.university).length;}
 l(en:string,ar:string){return this.p.language()==='ar'?ar:en;}
 save(rows:string[][],university=this.university){this.s.importGraduates(university,toGraduateRecords(rows,university));this.error='';this.message='Records imported successfully.';this.csv='';}
 saveCsv(){try{this.save(csvRows(this.csv));}catch(e){this.error=(e as Error).message;this.message='';}}
 async load(event:Event){const input=event.target as HTMLInputElement,file=input.files?.[0],university=this.university;if(!file)return;try{if(file.size>5*1024*1024)throw Error('File exceeds 5 MB.');if(!/\.(csv|xlsx)$/i.test(file.name))throw Error('Use CSV or XLSX.');this.save(file.name.toLowerCase().endsWith('.xlsx')?await xlsxRows(await file.arrayBuffer()):csvRows(await file.text()),university);}catch(e){this.error=(e as Error).message;this.message='';}finally{input.value='';}}
}
