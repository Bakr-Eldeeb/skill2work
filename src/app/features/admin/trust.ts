import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DemoRepository } from '../../core/store';
@Component({selector:'s2w-trust',imports:[FormsModule],template:`
<header class="page-header"><h1>Trust & security</h1><p>Human decisions, accountable access.</p></header>
<div class="notice">Prototype only: browser-local data is not secure storage. No live camera or AI service is connected.</div>
<section class="card spaced"><h2>Assessment integrity review</h2>
@for(r of pending;track r.id){<article class="entry-editor"><h3>{{s.candidate(r.candidateId).name}} · {{r.skill}}</h3><p>Score {{r.score}}% — flagged by simulated proctoring input, not a cheating verdict.</p><p class="muted">Evidence: demo flag only. Production adapter would attach the model screenshot, timestamp and reason here.</p><label>Human reviewer rationale<input [(ngModel)]="notes[r.id]"></label><div class="actions"><button class="primary" (click)="review(r.id,'Approved')">Clear flag & approve</button><button class="secondary" (click)="review(r.id,'Invalidated')">Invalidate attempt</button></div></article>}@empty{<p>No pending cases.</p>}
@if(error){<p class="error">{{error}}</p>}
</section>
<section class="card spaced"><h2>Production security plan</h2><ul><li>Server-side authorization and institution-scoped database queries.</li><li>Secure password hashing, MFA for privileged users and secure sessions.</li><li>TLS, encryption at rest, backups, retention and access policies.</li><li>Rate limiting, input validation, signed event-specific tokens and atomic single-use check-in.</li><li>Restricted proctor evidence, audit trails and incident response.</li></ul></section>
<section class="card spaced"><h2>Local audit trail</h2>@for(a of s.state().audit;track $index){<div class="list-row"><div><strong>{{a.action}}</strong><p class="muted">{{a.actor}} · {{a.date}}</p></div></div>}@empty{<p>No events recorded yet.</p>}</section>
`})
export class TrustAdmin{s=inject(DemoRepository);notes:Record<string,string>={};error='';get pending(){return this.s.state().results.filter(r=>r.review==='Pending');}review(id:string,v:'Approved'|'Invalidated'){try{this.s.reviewAssessment(id,v,this.notes[id]??'');this.error='';}catch(e){this.error=(e as Error).message;}}}
