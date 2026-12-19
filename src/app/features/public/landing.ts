import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/ui';
import { Preferences, TranslatePipe } from '../../core/preferences';

type Chunk = { node: Text; cuts: number[]; count: number; range: Range };
type Line = { element: HTMLElement; chunks: Chunk[]; total: number; started: number | null; duration: number; delay: number; caret: boolean };

@Component({
  selector: 's2w-landing',
  imports: [RouterLink, Logo, TranslatePipe],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing implements AfterViewInit, OnDestroy {
  p = inject(Preferences);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private zone = inject(NgZone);
  menu = false;
  previewOpen = false;
  private lines = new Map<HTMLElement, Line>();
  private pending?: Highlight;
  private caret?: Highlight;
  private observer?: IntersectionObserver;
  private mutation?: MutationObserver;
  private media?: MediaQueryList;
  private frame = 0;
  private selector = 'nav a,.signin,.egypt,h1,h2,h3,p,.actions a,.benefits > span,figcaption button,small,.step > b,th,td,.paper,.link,.company-line > b,.passport-scene aside strong,.passport-scene aside span,footer span,footer a';
  l(english: string, arabic: string) { return this.p.language() === 'ar' ? arabic : english; }
  private supported() { return typeof CSS !== 'undefined' && !!CSS.highlights && typeof Highlight !== 'undefined' && typeof IntersectionObserver !== 'undefined'; }
  private start = () => {
    if (this.media?.matches || !this.supported() || this.pending) return;
    this.pending = new Highlight(); this.caret = new Highlight(); this.caret.priority = 1;
    CSS.highlights.set('s2w-type-pending', this.pending); CSS.highlights.set('s2w-type-caret', this.caret);
    this.observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        const line = this.lines.get(entry.target as HTMLElement);
        if (line && line.started === null) line.started = performance.now() + line.delay;
        this.observer?.unobserve(entry.target);
      }
      this.queue();
    }, { threshold: 0.05 });
    this.refresh();
    this.mutation = new MutationObserver(records => {
      const touched = new Set<HTMLElement>();
      for (const record of records) {
        const el = (record.target.nodeType === Node.ELEMENT_NODE ? record.target as Element : record.target.parentElement)?.closest<HTMLElement>(this.selector);
        if (el) touched.add(el);
      }
      for (const el of touched) this.remove(el);
      this.refresh();
    });
    this.mutation.observe(this.host.nativeElement,{subtree:true,childList:true,characterData:true});
  };
  private remove(element: HTMLElement) {
    const line = this.lines.get(element);
    if (line) for (const chunk of line.chunks) this.pending?.delete(chunk.range);
    this.lines.delete(element); this.observer?.unobserve(element);
    element.querySelectorAll('.typing-active').forEach(e=>e.classList.remove('typing-active'));
  }
  private refresh() {
    for (const el of this.lines.keys()) if (!el.isConnected) this.remove(el);
    for (const el of this.host.nativeElement.querySelectorAll<HTMLElement>(this.selector)) {
      if (this.lines.has(el) || el.querySelector(this.selector)) continue;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const chunks: Chunk[] = [];
      let text: Node | null;
      while ((text = walker.nextNode())) {
        if (!text.textContent?.trim() || text.parentElement?.closest('svg,s2w-logo')) continue;
        const node = text as Text;
        const units = typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter(this.p.language(),{granularity:'grapheme'}).segment(node.data), s=>s.segment) : Array.from(node.data);
        const cuts = [0];
        for (const unit of units) cuts.push(cuts[cuts.length-1]+unit.length);
        const range = document.createRange(); range.setStart(node,0); range.setEnd(node,node.length);
        chunks.push({node,cuts,count:units.length,range}); this.pending?.add(range);
      }
      const total = chunks.reduce((acc,c)=>acc+c.count,0);
      if (!total) continue;
      const heading = /^H[123]$/.test(el.tagName);
      const fast = !!el.closest('header, .actions, .benefits, figcaption, table');
      const duration = Math.min(heading ? 1450 : fast ? 500 : 1500,Math.max(180,total*(heading ? 42 : fast ? 18 : 24)));
      const delay = el.matches('h1') ? 100 : el.matches('.intro > p') ? 420 : 0;
      this.lines.set(el,{element:el,chunks,total,started:null,duration,delay,caret:heading});
      if(el.matches('h1')) el.querySelectorAll('em').forEach(e=>e.classList.add('typing-active'));
      this.observer?.observe(el);
    }
  }
  private queue() { if (!this.frame) this.frame=requestAnimationFrame(this.paint); }
  private paint = (now: number) => {
    this.frame=0; this.caret?.clear();
    let active=false;
    for (const line of this.lines.values()) {
      if (line.started === null) continue;
      const progress = Math.max(0,Math.min(1,(now-line.started)/line.duration));
      let shown=Math.floor(progress*line.total);
      let cursorPlaced=false;
      for (const chunk of line.chunks) {
        const n=Math.max(0,Math.min(chunk.count,shown)); shown-=chunk.count;
        if(n===chunk.count) this.pending?.delete(chunk.range);
        else {
          chunk.range.setStart(chunk.node,chunk.cuts[n]);
          if(line.caret && !cursorPlaced && progress>0 && n<chunk.count) {
            // The next grapheme is a keyboard-style block caret, without altering layout.
            const cursor=document.createRange();cursor.setStart(chunk.node,chunk.cuts[n]);cursor.setEnd(chunk.node,chunk.cuts[n+1]);this.caret?.add(cursor);
            cursorPlaced=true;
          }
        }
      }
      if(progress===1) { line.started=null; line.element.querySelectorAll('.typing-active').forEach(e=>e.classList.remove('typing-active')); }
      else active=true;
    }
    if(active) this.queue();
  };
  private focus = (event: FocusEvent) => {
    const focused=(event.target as HTMLElement).closest<HTMLElement>(this.selector);
    if(!focused) return;
    const line=this.lines.get(focused);
    if(line){ for(const c of line.chunks) this.pending?.delete(c.range);line.started=null;this.observer?.unobserve(focused); }
  };
  private stop = () => {
    if(this.frame) cancelAnimationFrame(this.frame);this.frame=0;
    this.observer?.disconnect();this.mutation?.disconnect();
    this.host.nativeElement.querySelectorAll('.typing-active').forEach(e=>e.classList.remove('typing-active'));
    this.lines.clear();this.pending?.clear();this.caret?.clear();
    if(this.pending){CSS.highlights.delete('s2w-type-pending');CSS.highlights.delete('s2w-type-caret');}
    this.pending=undefined;this.caret=undefined;
  };
  private motionChange = () => {if(this.media?.matches)this.stop();else this.start();};
  ngAfterViewInit() {
    this.zone.runOutsideAngular(()=>{
      this.media=window.matchMedia('(prefers-reduced-motion: reduce)');
      this.media.addEventListener('change',this.motionChange);
      this.host.nativeElement.addEventListener('focusin',this.focus);
      this.start();
    });
  }
  ngOnDestroy() {
    this.stop();this.media?.removeEventListener('change',this.motionChange);
    this.host.nativeElement.removeEventListener('focusin',this.focus);
  }
}
