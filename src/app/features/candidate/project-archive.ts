import { Component, Input, ElementRef, ViewChild, inject, OnChanges } from '@angular/core';
import { PortfolioProject } from '../../core/models';
import { safeUrl } from '../../core/profile-tools';
import { Preferences, TranslatePipe } from '../../core/preferences';
import { ProfileMedia } from '../../shared/profile-media';
@Component({
 selector:'s2w-project-archive',imports:[TranslatePipe,ProfileMedia],
 templateUrl:'./project-archive.html',styleUrl:'./project-archive.css'
})
export class ProjectArchive implements OnChanges {
 @Input() projects:PortfolioProject[]=[];
 @ViewChild('detail') detail?:ElementRef<HTMLDialogElement>;
 p=inject(Preferences);
 index=0; ngOnChanges(){this.index=Math.floor(this.projects.length/2);} opened:PortfolioProject|null=null;private pointerX:number|null=null; private swipeUntil=0;
 get current(){return this.projects[Math.min(this.index,Math.max(0,this.projects.length-1))];}
 get currentIndex(){return Math.min(this.index,Math.max(0,this.projects.length-1));}
 get shelf(){return this.projects.map((project,i)=>({project,i,offset:i-this.currentIndex})).filter(x=>Math.abs(x.offset)<=4);}
 move(delta:number){if(this.projects.length)this.index=(this.currentIndex+delta+this.projects.length)%this.projects.length;}
 activate(i:number, project:PortfolioProject){if(performance.now()<this.swipeUntil)return;if(i===this.currentIndex)this.open(project);else this.select(i);}
 select(i:number){if(i>=0&&i<this.projects.length)this.index=i;}
 open(project:PortfolioProject){this.opened=project;this.detail?.nativeElement.showModal();}
 close(){this.detail?.nativeElement.close();this.opened=null;}
 handleKey(e:KeyboardEvent){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=e.key==='ArrowRight'?1:-1;this.move(this.p.language()==='ar'?-next:next);}}
 touchStart(e:PointerEvent){if(e.pointerType==='touch')this.pointerX=e.clientX;}
 cancelTouch(){this.pointerX=null;}
 touchEnd(e:PointerEvent){if(this.pointerX===null)return;const dx=e.clientX-this.pointerX;this.pointerX=null;if(Math.abs(dx)>45){this.swipeUntil=performance.now()+350;this.move((dx<0?1:-1)*(this.p.language()==='ar'?-1:1));}}
 links(project:PortfolioProject){return [{label:'GitHub',value:project.github},{label:'Live website',value:project.website},{label:'Design case study',value:project.caseStudy},{label:'Video demonstration',value:project.video}].filter(l=>safeUrl(l.value));}
 safeUrl=safeUrl;
}
