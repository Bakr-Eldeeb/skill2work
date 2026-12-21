import jsQR from 'jsqr';
import { Component, Input, ViewChild, ElementRef, ChangeDetectorRef, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Fair } from '../../core/models';
import { previewEntry } from '../../core/fair-access';
import { DemoRepository } from '../../core/store';
import { Preferences } from '../../core/preferences';
import { ProfileMedia } from '../../shared/profile-media';

@Component({
 selector:'s2w-staff-scanner',
 imports:[FormsModule,ProfileMedia],
 templateUrl:'./staff-scanner.html',
 styleUrl:'./staff-scanner.css'
})
export class StaffScanner implements OnDestroy {
 @Input({required:true}) fair!:Fair;
 @ViewChild('camera') video?:ElementRef<HTMLVideoElement>;
 s=inject(DemoRepository); p=inject(Preferences); cdr=inject(ChangeDetectorRef);
 mode:'digital'|'physical'='digital';
 payload=''; error=''; success=''; scanning=false; manual=false;
 result?:ReturnType<typeof previewEntry>;
 private stream?:MediaStream; private frame=0; private generation=0;
 l(en:string,ar:string){return this.p.language()==='ar'?ar:en;}
 async start(){
  this.reset(); this.mode='digital';this.scanning=true;this.cdr.detectChanges();
  const version=++this.generation;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Use the QR image option.');
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(version!==this.generation){stream.getTracks().forEach(t=>t.stop());return;}
   this.stream=stream;
   const video=this.video?.nativeElement;if(!video)throw Error('Camera unavailable.');
   video.srcObject=stream;await video.play();
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
   if(!ctx)throw Error('QR scanner unavailable.');
   let previous=0;
   const scan=(time:number)=>{
    if(version!==this.generation)return;
    if(time-previous>110&&video.readyState>=2&&video.videoWidth){
     previous=time;const scale=Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
     canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
     ctx.drawImage(video,0,0,canvas.width,canvas.height);
     const image=ctx.getImageData(0,0,canvas.width,canvas.height);
     const code=jsQR(image.data,image.width,image.height,{inversionAttempts:'dontInvert'});
     if(code){this.inspect(code.data);this.cdr.detectChanges();return;}
    }
    this.frame=requestAnimationFrame(scan);
   };
   this.frame=requestAnimationFrame(scan);
  }catch{
   if(version!==this.generation)return;
   this.stop();this.error=this.l('Camera unavailable. Allow camera access or use a QR image.','الكاميرا غير متاحة. اسمح باستخدامها أو اختر صورة الكود.');this.manual=true;this.cdr.detectChanges();
  }
 }
 stop(){this.generation++;cancelAnimationFrame(this.frame);this.stream?.getTracks().forEach(t=>t.stop());this.stream=undefined;this.scanning=false;}
 reset(){this.stop();this.result=undefined;this.error='';this.success='';this.payload='';this.manual=false;}
 inspect(code:string){
  this.stop();this.error='';this.success='';this.result=undefined;this.payload=code.trim();
  try{this.result=previewEntry(this.s.state(),this.s.user(),this.fair.id,this.mode,this.payload);}
  catch(e){this.error=(e as Error).message;}
 }
 valid(){
  if(!this.result)return;
  const name=this.result.registration.officialName??this.result.candidate.name;
  try{this.s.checkIn(this.fair.id,this.mode,this.payload,name,true);this.result=undefined;this.payload='';this.success=this.l('Entry recorded.','تم تسجيل الدخول.');this.error='';}
  catch(e){this.result=undefined;this.error=(e as Error).message;}
 }
 async scanImage(e:Event){
  const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;
  this.stop();this.result=undefined;this.error='';this.success='';
  try{
   if(file.size>15*1024*1024)throw Error('Image exceeds 15 MB.');
   const bitmap=await createImageBitmap(file);
   try{const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image scanning unavailable.');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);const qr=jsQR(pixels.data,pixels.width,pixels.height);if(!qr)throw Error('No QR code found.');this.mode='digital';this.inspect(qr.data);}
   finally{bitmap.close();}
  }catch(e){this.error=(e as Error).message;}
  finally{input.value='';this.cdr.markForCheck();}
 }
 physical(){this.reset();this.mode='physical';this.manual=true;}
 ngOnDestroy(){this.stop();}
}
