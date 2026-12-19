import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DemoRepository } from '../../core/store';
import { Preferences } from '../../core/preferences';
@Component({selector:'s2w-verification',imports:[FormsModule],template:`
<section class="card trust-panel">
  <h1>{{l('University verification','التحقق الجامعي')}}</h1>
  @if(candidate){
    <p>{{l('Your university controls eligibility for its career fairs.','جامعتك هي التي تحدد أهليتك لحضور معارض التوظيف.')}}</p>
    <p class="badge">{{s.candidate().affiliation?.status ?? l('Not verified','غير موثق')}}</p>
    @if(s.candidate().affiliation?.status !== 'Verified'){
      <form (ngSubmit)="request()"><label>{{l('Student ID','رقم الطالب')}}<input name="id" [(ngModel)]="student" required></label><label>{{l('University email','البريد الجامعي')}}<input name="email" [(ngModel)]="email" type="email" required></label><button class="primary">{{l('Request verification','طلب التحقق')}}</button></form>
      <small>{{l('Demo: university staff manually confirm against their records. No email is sent.','نسخة تجريبية: الجامعة تراجع سجلاتها يدوياً. لا يتم إرسال بريد.')}}</small>
    } @else {<p>{{s.candidate().affiliation?.studentId}} · {{l('Eligible for campus events','مؤهل للفعاليات الجامعية')}}</p>}
    <p>{{s.candidate().affiliation?.reason}}</p>
  } @else {
    <p>{{l('Review only students affiliated with your institution. Verify the ID against your official records before approving.','راجع طلاب جامعتك فقط وتحقق من الرقم من السجل الرسمي قبل الموافقة.')}}</p>
    <details class="spaced"><summary>{{l('Import university registry','استيراد سجل الجامعة')}}</summary><label>{{l('Paste CSV (studentId,email)','ألصق السجل بصيغة CSV')}}<textarea [(ngModel)]='csv' rows='5' placeholder='studentId,email'></textarea></label><button class='secondary' (click)='importRegistry()'>{{l('Save registry','حفظ السجل')}}</button><p>{{registryCount}} {{l('records in this university','سجل في هذه الجامعة')}}</p></details>
    @for(c of rows;track c.id){<article class="entry-editor"><div class="row"><h3>{{c.name}}</h3><span class="badge">{{c.affiliation?.status}}</span></div><p>{{c.affiliation?.studentId}} · {{c.affiliation?.email}}</p><p>{{matched(c.affiliation?.studentId,c.affiliation?.email) ? l("Registry match","مطابق للسجل") : l("Manual verification required","يتطلب مراجعة يدوية")}}</p><label>{{l('Review reason / registry evidence','سبب القرار / دليل السجل')}}<input [(ngModel)]="reasons[c.id]" placeholder="Matched official registry"></label><div class="actions"><button class="secondary" (click)="review(c.id,'Verified')">{{l('Verify','توثيق')}}</button><button class="quiet" (click)="review(c.id,'Rejected')">{{l('Reject','رفض')}}</button><button class="quiet" (click)="review(c.id,'Revoked')">{{l('Revoke','إلغاء التوثيق')}}</button></div></article>}
  }
  @if(error){<p class="error" role="alert">{{error}}</p>}
</section>`})
export class Verification {
 s=inject(DemoRepository); p=inject(Preferences); csv=''; student=''; email=''; error=''; reasons:Record<string,string>={};
 l(en:string,ar:string){return this.p.language()==='ar'?ar:en;}
 get registryCount(){return (this.s.state().studentRegistry??[]).filter(r=>r.universityId===this.s.user()?.entityId).length;}
 matched(id?:string,email?:string){return (this.s.state().studentRegistry??[]).some(r=>r.universityId===this.s.user()?.entityId&&r.studentId===id&&r.email===email?.toLowerCase());}
 importRegistry(){try{this.s.importRegistry(this.csv);this.error='';this.csv='';}catch(e){this.error=(e as Error).message;}}
 get candidate(){return this.s.user()?.role==='candidate';}
 get rows(){return this.s.state().candidates.filter(c=>c.universityId===this.s.user()?.entityId&&c.affiliation).sort((a,b)=>Number(b.affiliation?.status==='Pending')-Number(a.affiliation?.status==='Pending'));}
 request(){try{this.s.requestAffiliation(this.student,this.email);this.error='';}catch(e){this.error=(e as Error).message;}}
 review(id:string,status:'Verified'|'Rejected'|'Revoked'){try{this.s.reviewAffiliation(id,status,this.reasons[id]??'');this.error='';}catch(e){this.error=(e as Error).message;}}
}
