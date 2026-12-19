import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { DemoRepository } from '../../core/store';
import { canAccessThread, canSend, visibleMessages, threadKey } from '../../core/messaging';
import { TranslatePipe } from '../../core/preferences';
import { PageHeader } from '../../shared/ui';

@Component({
  selector:'s2w-messages',
  imports:[FormsModule,DatePipe,RouterLink,TranslatePipe,PageHeader],
  templateUrl:'./messages.html',styleUrl:'./messages.css'
})
export class Messages {
  s=inject(DemoRepository);
  private router=inject(Router);
  private params=toSignal(inject(ActivatedRoute).queryParamMap);
  draft='';
  error='';
  search=signal('');
  availableCompanies=computed(()=>this.s.state().companies.filter(c=>c.status==='Approved'));
  openCompany(id:string){if(id)this.router.navigate([], {queryParams:{company:id}});}
  companySide=computed(()=>this.s.user()?.role==='company');
  messages=computed(()=>visibleMessages(this.s.state(),this.s.user()));
  threads=computed(()=>{
    const groups=new Map<string,{candidateId:string;companyId:string;name:string;last:string;date:string;unread:number}>();
    for(const m of this.messages()){
      const key=threadKey(m.candidateId,m.companyId);
      const name=this.companySide()?this.s.candidate(m.candidateId)?.name:this.s.company(m.companyId)?.name;
      const prev=groups.get(key);
      groups.set(key,{candidateId:m.candidateId,companyId:m.companyId,name:name??'',last:!prev||m.date>=prev.date?m.text:prev.last,date:!prev||m.date>=prev.date?m.date:prev.date,unread:(prev?.unread??0)+(m.sender!==this.s.user()?.role&&!m.readAt?1:0)});
    }
    const q=this.search().trim().toLowerCase();
    return [...groups.values()].filter(x=>!q||x.name.toLowerCase().includes(q)||x.last.toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
  });
  active=computed(()=>{
    const user=this.s.user(); if(!user)return null;
    const candidateId=this.companySide()?this.params()?.get('candidate')??'':user.entityId;
    const companyId=this.companySide()?user.entityId:this.params()?.get('company')??'';
    if(!candidateId||!companyId||!canAccessThread(this.s.state(),user,candidateId,companyId)) return null;
    return {candidateId,companyId,name:(this.companySide()?this.s.candidate(candidateId)?.name:this.s.company(companyId)?.name)??''};
  });
  history=computed(()=>{const a=this.active();return a?this.messages().filter(m=>m.candidateId===a.candidateId&&m.companyId===a.companyId).sort((x,y)=>x.date.localeCompare(y.date)):[]});
  allowed=computed(()=>{const a=this.active();return !!a&&canSend(this.s.state(),this.s.user(),a.candidateId,a.companyId)});
  constructor(){
    effect(()=>{const a=this.active();const history=this.history();if(a&&history.some(m=>m.sender!==this.s.user()?.role&&!m.readAt))untracked(()=>this.s.readMessages(a.candidateId,a.companyId));});
    effect(()=>{this.params();untracked(()=>{this.draft='';this.error='';});});
  }
  select(t:{candidateId:string;companyId:string}){this.router.navigate([], {queryParams:this.companySide()?{candidate:t.candidateId}:{company:t.companyId}});}
  send(){const a=this.active();if(!a)return;try{this.s.sendMessage(a.candidateId,a.companyId,this.draft);this.draft='';this.error='';}catch(e){this.error=(e as Error).message;}}
}
