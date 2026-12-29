/* Nusa 1.4 feature previews for the bento. Each scene is drawn on a canvas in the app's own units (dp),
   with the sizes, colours and springs taken from the app. A scene draws only while it moves
   and starts and ends as the closed notch. It plays on hover (on touch screens: while in view); when the pointer
   leaves, the notch closes from wherever it was. A card with two features shows them in turn, one per round.
   Reduced motion shows one still frame. */
(() => {
"use strict";
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
let ctx=null,T=0,tm={},SP={},LK=1,cover=null;
const FPS=60,FF='"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},eo=(t,d,l)=>1-Math.pow(1-cl((t-d)/l),3),mix=(a,b,k)=>a+(b-a)*k;
const ip=(a,b)=>sm((T-a)/(b-a)),win=(a,b,i=.35,o=.3)=>sm((T-a)/i)*(1-sm((T-b)/o));
// springs, integrated once per scene and read back by time
function spring(dur,x0,ev){const N=Math.ceil(dur*FPS)+2,a=new Float32Array(N);let x=x0,v=0,k=300,d=25.6,tg=x0,e=0;
 for(let i=0;i<N;i++){a[i]=x;for(let j=0;j<8;j++){const t=(i+j/8)/FPS;while(e<ev.length&&t>=ev[e][0]){tg=ev[e][1];k=ev[e][2]||300;d=ev[e][3]||1.48*Math.sqrt(k);e++}v+=(-k*(x-tg)-d*v)/480;x+=v/480}}return a}
const BACK=new Set(['w','h','det','y','cap','o','k','nw','nh']);let CQ=0; // 0 = playing, 1 = closed again after the pointer left
const raw=n=>{const a=SP[n],f=T*FPS,i=Math.min(Math.floor(f),a.length-2);return mix(a[i],a[i+1],cl(f-i))},sp=n=>CQ>0&&BACK.has(n)?mix(raw(n),SP[n][0],CQ):raw(n),at=(n,t)=>SP[n][Math.min(Math.round(t*FPS),SP[n].length-1)];
const O=[150,19.6],Cc=[170,24.5];
// text
const F=(z,w=400)=>`${w} ${z}px ${FF}`,TW=new Map();
const tw=(s,z,w=400)=>{const k=w+"|"+z+"|"+s;let v=TW.get(k);if(v===undefined){ctx.font=F(z,w);v=ctx.measureText(s).width;TW.set(k,v)}return v};
function txt(s,x,y,z,w,c,a=1,al='left'){if(a<.004||!s)return;ctx.font=F(z,w);ctx.textAlign=al;ctx.textBaseline='alphabetic';ctx.fillStyle=rgba(c,a);ctx.fillText(s,x,y+z*1.079)}
const txc=(s,x,cy,z,w,c,a,al)=>txt(s,x,cy-z*.665,z,w,c,a,al);
const rgba=(c,a)=>`rgba(${Math.round(c[0]*255)},${Math.round(c[1]*255)},${Math.round(c[2]*255)},${a})`,WH=[1,1,1],YE=[1,.84,.04],BK=[.12,.10,0],GR=[.19,.82,.35],BLU=[.04,.52,1];
const WR=new Map();
function wrap(s,z,w,mw){const key=z+"|"+mw+"|"+s;let o=WR.get(key);if(o)return o;ctx.font=F(z,w);o=[];let l='';for(const p of s.split(' ')){const n=l?l+' '+p:p;if(ctx.measureText(n).width>mw&&l){o.push(l);l=p}else l=n}o.push(l);WR.set(key,o);return o}
function blurText(e,f){if(e<.002)return;ctx.save();if(e<.98)ctx.filter=`blur(${3.4*(1-e)*LK}px)`;ctx.translate(0,4*(1-e));ctx.globalAlpha*=e;f();ctx.restore()}
// shapes
function rp(x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,r))}
function fr(x,y,w,h,r,c,a){if(a<.003)return;rp(x,y,w,h,r);ctx.fillStyle=Array.isArray(c)?rgba(c,a):c;ctx.fill()}
function rim(x,y,w,h,r,a){if(a<.01)return;let g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,`rgba(255,255,255,${.07*a})`);g.addColorStop(.45,'rgba(255,255,255,0)');rp(x,y,w,h,r);ctx.fillStyle=g;ctx.fill();
 const cx=x+w/2,cy=y+h/2,d=(w+h)/4;g=ctx.createLinearGradient(cx-d,cy-d,cx+d,cy+d);[[0,.62],[.24,.16],[.5,.05],[.74,.07],[1,.30]].forEach(([p,v])=>g.addColorStop(p,`rgba(255,255,255,${v*.5*a})`));
 rp(x+.4,y+.4,w-.8,h-.8,r-.4);ctx.strokeStyle=g;ctx.lineWidth=.8;ctx.stroke()}
function line(p,c,a,lw){if(a<.004)return;ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.strokeStyle=rgba(c,a);ctx.lineWidth=lw;ctx.lineCap=ctx.lineJoin='round';ctx.stroke()}
function circ(x,y,r,c,a,lw){if(a<.004)return;ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,7);if(lw){ctx.strokeStyle=rgba(c,a);ctx.lineWidth=lw;ctx.stroke()}else{ctx.fillStyle=rgba(c,a);ctx.fill()}}
function ell(x,y,rx,ry,c,a){if(a<.004)return;ctx.beginPath();ctx.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,7);ctx.fillStyle=rgba(c,a);ctx.fill()}

function clipR(x,y,w,h){ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()}
function eyes(cx,cy,K,a,shut=0,smile=0,look=0){for(const d of[-1,1]){const ex=cx+d*11*K+look*1.6,ry=6.2*K*(1-.9*shut),rx=4.2*K,hx=rx*2.4,hy=ry*1.9+2;
 ctx.save();ctx.translate(ex,cy);ctx.scale(hx,hy);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(140,217,255,${.55*a})`);g.addColorStop(.6,`rgba(89,166,255,${.15*a})`);g.addColorStop(1,'rgba(77,140,255,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 ell(ex,cy,rx,ry,WH,a*(1-smile));if(smile>.01){ctx.save();ctx.translate(ex,cy);const k=(.8+.2*smile)*K;ctx.scale(k,k);ctx.beginPath();ctx.moveTo(-4.6,2);ctx.quadraticCurveTo(0,-5,4.6,2);ctx.lineCap='round';ctx.lineWidth=2.4;ctx.strokeStyle=rgba(WH,a*smile);ctx.stroke();ctx.restore()}}}
function bloom(p){const e=sm;if(p<.12)return[1,8,1];if(p<.55){const q=(p-.12)/.43;return[1-e(q),8+50*e(q),1-.82*Math.sin(Math.PI*Math.min(q/.75,1))]}if(p<.66)return[0,58,1];const q=(p-.66)/.34,o=1-Math.pow(1-q,3);return[o,58-50*o,1]}
function petals(cx,cy,k,a,ph,spin,m=1,b2){const[bc,tq,sx]=bloom(ph),me=sm(m),b=bc*me,r=.9+3.5*b,sy=.78+.22*b;for(let i=0;i<6;i++){ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);ctx.rotate(spin+i*Math.PI/3);ctx.translate(0,-r);ctx.rotate(tq*Math.PI/180*me);ctx.scale(Math.max(sx,.08),sy);ell(0,0,1.65,2.9,WH,a*m*(.55+.09*i));ctx.restore()}}
function mark(cx,cy,k,spin,time,live,a){for(let i=0;i<6;i++){let w=.5+.5*Math.sin(time*4.2-i*Math.PI/3);w=w*w*(3-2*w)*live+.55*(1-live);const p=.62+.55*w;ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);ctx.rotate(spin+i*Math.PI/3);ell(0,-4.4-.6*w,1.5*p,2.7*p,WH,a*(.3+.7*w));ctx.restore()}}

// notch body and the light at its base
function bodyPath(b){const{x,y,w,h,det}=b,op=cl((h-30)/110),rb=mix(Math.min((14+18*op),h/2,w/2),Math.min(h/2,24,w/2),b.cap),rt=rb*cl((det-.3)/.7),e=Math.min((10+12*op)*(1-cl(det/.35)),Math.max(0,h-rb));
 ctx.beginPath();if(e>.05){ctx.moveTo(x-e,y);ctx.lineTo(x+w+e,y);ctx.arc(x+w+e,y+e,e,-Math.PI/2,Math.PI,true);ctx.lineTo(x+w,y+h-rb);ctx.arc(x+w-rb,y+h-rb,rb,0,Math.PI/2);ctx.lineTo(x+rb,y+h);ctx.arc(x+rb,y+h-rb,rb,Math.PI/2,Math.PI);ctx.lineTo(x,y+e);ctx.arc(x-e,y+e,e,0,-Math.PI/2,true);ctx.closePath()}
 else ctx.roundRect(x,y,w,h,[rt,rt,rb,rb])}

const OFF=document.createElement('canvas');
function wave(b,a,gl,time){if(a<.01)return;const{x,y,w,h}=b,band=Math.min(36+34*gl,h),gh=band+6,q=LK*.5,cw=Math.max(2,Math.ceil(w*q)),ch=Math.max(2,Math.ceil(gh*q));
 if(OFF.width<cw||OFF.height<ch){OFF.width=Math.max(OFF.width,cw);OFF.height=Math.max(OFF.height,ch)}
 const o=OFF.getContext('2d');o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.globalAlpha=1;o.clearRect(0,0,cw,ch);o.setTransform(cw/w,0,0,ch/gh,0,0);
 const k=.3+.7*gl,br=.5-.5*Math.cos(2*Math.PI*time/(gl>.5?1.4:2.8)),bb=(.62+.28*br+.2*gl)*k,fl=w*.35*Math.sin(time*(.9+.8*gl));
 let g=o.createLinearGradient(-w*.5+fl,0,w*1.5+fl,0);g.addColorStop(0,'rgb(26,184,255)');g.addColorStop(.5,'rgb(46,92,255)');g.addColorStop(1,'rgb(122,74,255)');o.globalAlpha=Math.min(1,.85*bb);o.fillStyle=g;o.fillRect(0,0,w,gh);
 for(const[ph,op]of[[0,.34],[2.6,.24]]){o.save();o.globalAlpha=op*(.6+.4*bb)*k;o.translate(w*(.5+.42*Math.sin(time*(.7+.6*gl)+ph)),gh);o.scale(w*.3,gh*.9);g=o.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(158,133,255,1)');g.addColorStop(.5,'rgba(92,107,255,.45)');g.addColorStop(1,'rgba(77,92,255,0)');o.fillStyle=g;o.fillRect(-4,-1.2,8,1.2);o.restore()}
 o.globalAlpha=1;o.globalCompositeOperation='destination-in';g=o.createLinearGradient(0,gh,0,gh-band);[[0,1],[.3,.72],[.62,.28],[.85,.07],[1,0]].forEach(([p,v])=>g.addColorStop(p,`rgba(0,0,0,${v})`));o.fillStyle=g;o.fillRect(0,0,w,gh);
 ctx.save();bodyPath(b);ctx.clip();ctx.globalAlpha=a;ctx.drawImage(OFF,0,0,cw,ch,x,y+h-gh,w,gh);ctx.restore()}
// buttons, caret, eyes
function gbtn(cx,cy,r,a,f=.06){circ(cx,cy,r,WH,a*f);rim(cx-r,cy-r,2*r,2*r,r,a)}
function pill(x0,x1,cy,hh,s,z,a,f=.13,w=600,c=WH){fr(x0,cy-hh,x1-x0,2*hh,hh,WH,f*a);rim(x0,cy-hh,x1-x0,2*hh,hh,a);txc(s,(x0+x1)/2,cy,z,w,c,a,'center')}
function askRight(a){gbtn(430,24,14,a);circ(429.2,23.2,4.8,WH,.62*a,1.6);line([[432.7,26.7],[435.7,29.7]],WH,.62*a,1.6);gbtn(396,24,14,a);txc('文A',396,24,11.5,600,WH,.65*a,'center')}
const pulse=()=>{let k=.5+.5*Math.cos(T*2*Math.PI/1.15);return k*k*(3-2*k)};
function caret(x,cy,a,on){fr(x,cy-8.5,1.8,17,.9,WH,a*(on?1:pulse()))}
function askEyes(a,think,smile){const m=think;eyes(26,24,.85*(1-.35*m),a*(1-m),sp('blink'),smile*(1-m),0);if(m>.01){const p=((T-SP.thk)/2.5+.6)%1;petals(26,24,(.72+.58*m),a,p,(T-SP.thk)*2.4,m)}}

function reveal(ls,x,y,z,lh,t0,a){const n=ls.join(' ').length;let c=0;const p=(T-t0)/.7*(n*1.5);ls.forEach((l,i)=>{ctx.font=F(z);ctx.textAlign='left';if(p>c+l.length+n*.5){txt(l,x,y+i*lh,z,400,WH,.94*a);c+=l.length+1;return}
 let cx=x;for(const ch of l+' '){const d=p-c;if(d>0){const q=cl(d/(n*.5)),col=q<1?[mix(.45,1,q),mix(.42,1,q*q),1]:WH;ctx.fillStyle=rgba(col,a*.94*Math.min(1,q*2.4));ctx.fillText(ch,cx,y+i*lh+z*1.079)}cx+=ctx.measureText(ch).width;c++}})}
function foot(h,s,btns,a){txc(s,26,h-20,10.5,400,WH,.45*a);let r=442;btns.forEach(([l,w])=>{pill(r-w,r,h-20,11,l,11,a);r-=w+7})}

// closed notch: battery ring, clock, music waves
function idle(a,cy=15){a=Math.max(a,sm(CQ*1.9-.9));if(a<.01)return;circ(-55,cy,7.5,GR,.28*a,2.8);ctx.beginPath();ctx.arc(-55,cy,7.5,-Math.PI/2,-Math.PI/2+Math.PI*2*.72);ctx.strokeStyle=rgba([.19,.78,.35],a);ctx.lineWidth=2.8;ctx.lineCap='round';ctx.stroke();txc('16:40',0,cy,16,700,WH,a,'center');waves(56,cy,a)}
function waves(cx,cy,a){[.55,.78,1,.78,.55].forEach((p,i)=>{const l=.5+.5*(.6*Math.sin(CLK*5.2+i*1.3)+.4*Math.sin(CLK*8.1+i*2.1)),h=2+(14*p*(.3+.7*l)-2);fr(cx-8.6+i*3.8,cy-h/2,2,h,1,WH,a)})}
let CLK=0;
let ttl,NL,SUMT,TQ,SELT,SELA,LY,LYT,lineT=i=>tm.l0+i*.95;
// ---- Notch Notes window ----
function drawNote(b,a){ctx.save();clipR(0,0,b.w,b.h);const h=b.h,cy=24;
 fr(24,16,14,16,3,YE,a);fr(33.5,16,4.5,4.5,1.2,[.78,.62,0],a);[[-1,7],[2.2,7],[5.2,4]].forEach(([y,w])=>line([[27.5,cy+y],[27.5+w,cy+y]],BK,a,1.3));
 const nt=Math.floor(cl((T-tm.title)*24,0,ttl.length)),ts=ttl.slice(0,nt),inT=T<tm.l0-.12;if(nt)txc(ts,44,cy,15,600,WH,a);else txc('Title',44,cy,15,600,WH,.32*a);if(inT)fr(45+tw(ts,15,600),15,1.6,18,.8,YE,a);
 [0,1,2].forEach(k=>{const x=424-30*k;fr(x-12,12,24,24,12,WH,.07*a);rim(x-12,12,24,24,12,a);if(k==0){const c=.85*a;line([[x-5,cy-3.6],[x+5,cy-3.6]],WH,c,1.2);line([[x-1.7,cy-5.4],[x+1.7,cy-5.4]],WH,c,1.2);line([[x-3.8,cy-3.6],[x-3.1,cy+5],[x+3.1,cy+5],[x+3.8,cy-3.6]],WH,c,1.2)}
  if(k==1){const c=.55*a;fr(x-2.2,cy-5,4.4,5.6,1,WH,c);line([[x-3.6,cy+.8],[x+3.6,cy+.8]],WH,c,1.3);line([[x,cy+.8],[x,cy+5.2]],WH,c,1.2)}if(k==2)circ(x,cy,5,YE,a)});
 const ry=sp('res');if(ry>1){const hh=ry-8,busy=T<tm.res,ka=a*cl(hh/40),x=18,w=424,sk=1-sm((T-tm.res)/.5);fr(x,48,w,hh,12,[.30,.22,.95],(.14+.08*sk)*ka);
  const gl=ka*(.25+.75*sk),ph=(T*.55)%1,gx=x-w*.6+ph*w*2.2,g=ctx.createLinearGradient(gx-w*.45,48,gx+w*.45,48+hh);[[0,115,64,255,0],[.35,143,64,255,.38],[.55,199,89,255,.30],[.75,51,115,255,.26],[1,51,115,255,0]].forEach(([p,r,q,bb,v])=>g.addColorStop(p,`rgba(${r},${q},${bb},${v*gl})`));fr(x,48,w,hh,12,g,1);rim(x,48,w,hh,12,ka);
  mark(36,68,.78,(T-tm.sum)*(busy?2.6:2.6)*1+0,T,sk,ka);txc(busy?'Summarizing…':'Summary',50,68,9.5,400,WH,(busy?.55+.35*Math.abs(Math.sin(T*3.2)):.62)*ka);
  if(!busy){const rv=sm((T-tm.res)/.55),cw=tw('Copy',10.5,600)+20,c1=411,c0=c1-cw,bw=tw('Add to note',10.5,600)+18,b1=c0-6,b0=b1-bw;circ(428,68,9,WH,.08*ka);line([[425.3,65.3],[430.7,70.7]],WH,.75*ka,1.3);line([[430.7,65.3],[425.3,70.7]],WH,.75*ka,1.3);
   fr(b0,58,bw,20,10,YE,ka*rv);txc('Add to note',(b0+b1)/2,68,10.5,600,BK,ka*rv,'center');fr(c0,58,cw,20,10,WH,.1*ka*rv);txc('Copy',(c0+c1)/2,68,10.5,600,WH,ka*rv,'center');
   ctx.save();clipR(x,90,w,(hh-56+6)*Math.min(1,rv*1.3));wrap(SUMT,12.5,400,392).forEach((l,i)=>txt(l,34,90+i*16.7+(1-rv)*6,12.5,400,WH,.92*ka*rv));ctx.restore()}}
 ctx.save();clipR(0,46+ry,b.w,Math.max(0,h-94-ry));const y0=48+ry;if(T<tm.l0)txt('Start typing here…',24,y0,12.5,400,WH,.3*a);
 NL.forEach((l,i)=>{const n=Math.floor(cl((T-lineT(i))*34,0,l.length));if(T<lineT(i)-.05)return;const y=y0+i*21.7;circ(32,y+9.5,2.6,YE,a*sm((T-lineT(i)+.05)/.15));const s=l.slice(0,n);txt(s,46,y,12.5,400,WH,a);const last=i==2||T<lineT(i+1)-.05;if(last&&!inT&&T<tm.ai&&(n<l.length||pulse()>.4))fr(46+tw(s,12.5),y+1,1.6,15,.8,YE,a)});ctx.restore();
 // kaki
 const fy=h-24,ak=sm(sp('bar')),an=a*(1-ak);fr(20,fy-12,24,24,12,WH,.07*an);rim(20,fy-12,24,24,12,an);txc('Aa',32,fy,11.5,600,WH,.9*an,'center');const mt=T<tm.l0?'New note':'Edited 16:40';txc(mt,50,fy,9.5,400,WH,.42*an);if(T>tm.l0+3)txc(' · Saved',50+tw(mt,9.5),fy,9.5,400,GR,an);
 const dw=tw('Done',11.5,600)+24,d0=436-dw;fr(d0,fy-12,dw,24,12,YE,an);txc('Done',(d0+436)/2,fy,11.5,600,BK,an,'center');
 const aw=26+tw('Ask Nusa',11.5,600)+12,a1=d0-8,a0=a1-aw;if(an>.01){fr(a0,fy-12,aw,24,12,[.09,.08,.13],an);const g=ctx.createLinearGradient(a0,fy-12,a1,fy+12);g.addColorStop(0,'rgb(168,107,255)');g.addColorStop(.55,'rgb(115,107,255)');g.addColorStop(1,'rgb(64,158,255)');ctx.save();ctx.globalAlpha*=.3*an;fr(a0,fy-12,aw,24,12,g,1);ctx.restore();ctx.save();ctx.globalAlpha*=.85*an;rp(a0+.5,fy-11.5,aw-1,23,11.5);ctx.strokeStyle=g;ctx.lineWidth=1;ctx.stroke();ctx.restore();mark(a0+15,fy,.92,0,0,0,an);txc('Ask Nusa',a0+26,fy,11.5,600,WH,an)}
 NOTEBTN=[(a0+a1)/2,fy];
 if(ak>.01){let x=20;['Summarize','Fix writing','Make checklist','Translate','x'].forEach((t,i)=>{const w=i==4?24:tw(t,11,600)+18,tx=i==4?424:x+w/2,k=sm(cl(ak*1.5-.1*(4-i))),cx=mix((a0+a1)/2,tx,k),ww=mix(aw,w,k),ba=a*sm(ak*1.6);fr(cx-ww/2,fy-12,ww,24,12,WH,.09*ba);rim(cx-ww/2,fy-12,ww,24,12,ba);const ca=ba*sm((ak-.35)/.65);if(i==0&&T>tm.sum&&T<tm.res)fr(cx-ww/2,fy-12,ww,24,12,[.55,.35,1],.3*ca);if(i==4){line([[cx-3.4,fy-3.4],[cx+3.4,fy+3.4]],WH,.85*ca,1.4);line([[cx-3.4,fy+3.4],[cx+3.4,fy-3.4]],WH,.85*ca,1.4)}else txc(t,cx,fy,11,600,WH,ca*(T>tm.sum&&T<tm.res&&i?.45:1),'center');if(i==0)SUMBTN=[tx,fy];x+=w+5})}
 ctx.restore()}
let NOTEBTN=[0,0],SUMBTN=[0,0],ADDBTN=[0,0],CHIP=[0,0];
// ---- Ask Nusa: a sentence becomes a task ----
function drawAsk(b,a){ctx.save();clipR(0,0,b.w,b.h);SP.thk=tm.enter;const th=sp('thk1'),n=Math.floor(cl((T-tm.type)*32,0,TQ.length));askEyes(a,th,sp('smile1'));askRight(a);
 if(T<tm.enter){if(n){const s=TQ.slice(0,n);txc(s,50,24,14,400,WH,a);caret(51+tw(s,14),24,a,1)}else{glow(50,a);caret(50,24,a);txc('Ask Nusa anything',58,24,14,400,WH,.42*a)}}
 else if(T<tm.card)txc('Nusa is thinking…',50,24,14,400,WH,a*(.35+.2*(.5+.5*Math.sin(T*2.4))));else{caret(50,24,a);txc('Ask Nusa anything',58,24,14,400,WH,.42*a)}
 if(T>tm.enter){const q=a*sm((T-tm.enter)/.25);fr(20,50,420,.5,0,WH,.1*q);const bw=tw(TQ,13.5)+22,x=440-bw;fr(x,60,bw,30,14,WH,.14*q);rim(x,60,bw,30,14,q);txt(TQ,x+11,66,13.5,400,WH,q)}
 if(T>tm.card){const t=T-tm.card,g=cl(sp('green')),y=100,l=20,r=440,hh=62.6,e=eo(t,0,.45),oy=6*(1-e),mc=[mix(1,.19,g),mix(1,.82,g),mix(1,.35,g)];fr(l,y+oy,420,hh,14,mc,a*e*mix(.06,.12,g));rp(l+.25,y+oy+.25,419.5,hh-.5,14);ctx.strokeStyle=rgba(mc,a*e*mix(.08,.32,g));ctx.lineWidth=.45;ctx.stroke();rim(l,y+oy,420,hh,14,a*e);
  const ty=y+9,ccy=ty+oy+9.5;circ(39,ccy,6.2,[.04,.52,1],a*e*(1-g),1.6);const po=sp('pop');if(po>.01){circ(39,ccy,7*Math.min(po,1.15),GR,a*g);const cp=cl((g-.3)/.7),P=[[35.6,ccy+.2],[38,ccy+2.6],[42.6,ccy-2.4]];if(cp>0){const l1=3.39,l2=6.79,d=cp*(l1+l2),k1=Math.min(1,d/l1),pts=[P[0],[mix(P[0][0],P[1][0],k1),mix(P[0][1],P[1][1],k1)]];if(d>l1){const k=Math.min(1,(d-l1)/l2);pts.push([mix(P[1][0],P[2][0],k),mix(P[1][1],P[2][1],k)])}line(pts,[0,0,0],a*g,1.7)}}
  blurText(eo(t,.1,.45),()=>txt('Review the app design',54,ty,14,600,WH,a));let cx=52;['Tomorrow','10:00','Remind'].forEach((s,j)=>{const w=tw(s,11.5)+18,ec=eo(t,.2+.08*j,.4);fr(cx,ty+22.6+4*(1-ec),w,22,11,WH,a*.09*ec*ec);const X=cx;blurText(ec,()=>txc(s,X+9,ty+33.6,11.5,400,WH,.9*a));cx+=w+6});
  const eb=eo(t,.26,.4),bw=Math.max(52,tw('Undo',11,600)+24),x1=430,my=y+oy+hh/2;fr(x1-bw,my-12,bw,24,12,WH,a*eb*(1-g));txc('Add',x1-bw/2,my,11,600,[0,0,0],a*eb*(1-g),'center');fr(x1-bw,my-12,bw,24,12,WH,.13*a*eb*g);rim(x1-bw,my-12,bw,24,12,a*eb*g);txc('Undo',x1-bw/2,my,11,600,WH,a*eb*g,'center');ADDBTN=[x1-bw/2,my];
  foot(b.h,T<tm.add?'Gemini · Enter to add':'Added to To-do',T<tm.add?[['New chat',66]]:[['New chat',66],['Open To-do',tw('Open To-do',11,600)+24]],a*eo(t,.2,.4))}
 ctx.restore()}
function glow(x,a){const g=ctx.createRadialGradient(0,0,0,0,0,1);[[0,.34],[.38,.14],[.66,.04],[.82,0]].forEach(([p,v])=>g.addColorStop(p,`rgba(255,255,255,${v})`));ctx.save();ctx.globalAlpha*=a*(.55+.45*pulse());ctx.translate(x,24);ctx.scale(167,20);ctx.fillStyle=g;ctx.fillRect(0,-1,1,2);ctx.restore()}

// ---- Selected text ----
function drawSel(b,a){ctx.save();clipR(0,0,b.w,b.h);SP.thk=tm.chip;const th=sp('thk2'),t=T-tm.sopen,used=T>tm.chip;askEyes(a,th,sp('smile2'));askRight(a);if(used&&T<tm.ans)txc('Summarizing…',50,24,14,400,WH,a*(.35+.2*(.5+.5*Math.sin(T*2.4))));else{caret(50,24,a);txc('Ask about this text',58,24,14,400,WH,.42*a)}
 fr(20,50,420,.5,0,WH,.1*a);const y=60;blurText(eo(t,.1,.4),()=>txt('Selected text · 17 words',22,y,10.5,600,WH,.5*a));const by=y+22,ls=wrap(SELT,12.5,400,386),bh=ls.length*16.6+18,e=eo(t,.15,.45),oy=6*(1-e);fr(20,by+oy,420,bh,12,WH,a*e*.06);rim(20,by+oy,420,bh,12,a*e);fr(29,by+oy+9,2.5,bh-18,1.25,[.55,.47,1],.9*a*e);ls.forEach((l,i)=>txt(l,40,by+oy+9+i*16.6,12.5,400,WH,.8*a*e*e));
 if(used&&T<tm.ans){const p=((T-tm.chip)/1.3)%1;ctx.save();rp(20,by,420,bh,12);ctx.clip();ctx.translate(20-.3*420+p*1.6*420,by+bh/2);ctx.scale(92,bh*.9);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(158,133,255,.55)');g.addColorStop(.5,'rgba(92,107,255,.25)');g.addColorStop(1,'rgba(77,92,255,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 const ch=cl(sp('chips')),A=["Answer","Summarize","Fix writing","Translate","Reply","Explain"];if(ch>.003){let Z=11,nat;for(const[z,p]of[[12,22],[11.5,20],[11,18],[11,14]]){Z=z;nat=A.map(s=>tw(s,z,600)+p);if(nat.reduce((p,q)=>p+q)+30<=420)break}const ex=(420-30-nat.reduce((p,q)=>p+q))/6;let x=20;const cy0=by+bh+10;A.forEach((s,i)=>{const w=nat[i]+ex,ec=eo(t,.24+.045*i,.42),ca=a*ec*ch*ch,yy=cy0+7*(1-ec)-8*(1-ch);fr(x,yy,w,28,14,i==1?[.04,.52,1]:WH,ca*(i==1?.92:.09));rim(x,yy,w,28,14,ca);if(i==1&&used)fr(x,yy,w,28,14,WH,a*.3*(1-cl((T-tm.chip)/.4))**2);txc(s,x+w/2,yy+14,Z,600,WH,ca*(i==1?1:.92),'center');if(i==1)CHIP=[x+w/2,cy0+14];x+=w+6})}
 if(T>tm.ans){reveal(wrap(SELA,13.5,400,408),26,by+bh+12,13.5,18,tm.ans,a);foot(b.h,'Gemini',[['New chat',66],['Copy',52],['Try again',tw('Try again',11,600)+24]],a*eo(T,tm.ans+.6,.4))}
 ctx.restore()}

// ---- Lyrics: pill, open notch, floating card ----
function art(x,y,z,r,a){ctx.save();ctx.globalAlpha*=a;rp(x,y,z,z,r);ctx.clip();ctx.imageSmoothingQuality='high';ctx.drawImage(cover,x,y,z,z);ctx.restore();ctx.save();ctx.globalAlpha*=a;rp(x+.3,y+.3,z-.6,z-.6,r-.3);ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=.6;ctx.stroke();ctx.restore()}

function drawCard(b,a){const h=b.h;ctx.save();clipR(0,0,b.w,b.h);const g=ctx.createLinearGradient(0,99*h/236,0,h);[[0,0],[.35,.1],[.7,.26],[1,.42]].forEach(([p,v])=>g.addColorStop(p,`rgba(58,112,240,${v*a})`));ctx.fillStyle=g;ctx.fillRect(0,0,b.w,h);
 const o=(b.w-380)/2;ctx.translate(o,0);fr(172,7,36,4,2,WH,.28*a);const q1=a;txc('Paper Sky',82,35,15,600,WH,q1);txc('Lunar Coast',82,54,10.5,400,WH,.55*q1);
 circ(309,44,15,WH,.13*a);ctx.save();ctx.translate(307.4,44);ctx.scale(.95,.95);ctx.beginPath();[[-6.6,-2.4],[-3.4,-2.4],[.8,-6.2],[.8,6.2],[-3.4,2.4],[-6.6,2.4]].forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';ctx.fillStyle=ctx.strokeStyle=rgba(WH,.92*a);ctx.fill();for(const r of[4.4,8.2]){ctx.beginPath();ctx.arc(2.2,0,r,-.85,.85);ctx.lineWidth=1.6;ctx.lineCap='round';ctx.stroke()}ctx.restore();
 circ(347,44,15,WH,.13*a);line([[342.8,39.6],[351.2,39.6]],WH,.92*a,1.7);line([[342.6,48],[347,43.8],[351.4,48]],WH,.92*a,1.7);
 ctx.save();clipR(12,80,356,148);const cur=sp('lyr');LY.forEach((s,i)=>{const z=16,step=30.3,lag=0,off=(i-cur)*step*1.15,cy=108+off,near=cl(1-Math.abs(off)/34),k=1.15*(.93+.07*near),ed=cl(Math.min((cy-80)/18,(228-cy)/18));ctx.save();ctx.translate(18,cy);ctx.scale(k,k);txc(s,0,0,z,700,WH,a*(.3+.7*near)*ed*sm((a-.05*Math.abs(i-cur))/.8));ctx.restore()});ctx.restore();ctx.restore()}

function keycaps(keys,cy,t0,a){a*=1-sm(CQ*3);const ka=a*sm((T-t0+.15)/.2)*(1-sm((T-t0-.75)/.2));if(ka<.01)return;const ws=keys.map(k=>Math.max(40,tw(k,14,600)+26));let x=-(ws.reduce((p,q)=>p+q)+8*(keys.length-1))/2;keys.forEach((k,i)=>{const w=ws[i],dn=T>=t0+.1*i&&T<t0+.6,p=dn?.93:1;ctx.save();ctx.translate(x+w/2,cy);ctx.scale(p,p);fr(-w/2,-17,w,38,9,[0,0,0],.25*ka);const c=dn?.24:.15;fr(-w/2,-19,w,38,9,[c,c,c+.01],.96*ka);rp(-w/2,-19,w,38,9);ctx.strokeStyle=rgba(WH,.14*ka);ctx.lineWidth=1;ctx.stroke();txc(k,0,0,14,600,WH,ka,'center');ctx.restore();x+=w+8})}
function cursor(x,y,a,p){a*=1-sm(CQ*3);if(a<.01)return;const k=1.15*(1-.12*p);ctx.save();ctx.globalAlpha*=a;ctx.translate(x,y);ctx.scale(k,k);ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;ctx.beginPath();[[0,0],[0,16],[4.2,12.2],[7,18.5],[9.6,17.4],[6.9,11.2],[12.5,11]].forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.shadowColor='transparent';ctx.lineWidth=1.2;ctx.strokeStyle='#000';ctx.stroke();ctx.restore()}

// ---- open notch in lyrics mode (520 x 172 dp) ----
const BUB=new Path2D('M-5-7.5H5A3.5 3.5 0 0 1 8.5-4V1A3.5 3.5 0 0 1 5 4.5H-1L-5.2 8.6-4.4 4.5H-5A3.5 3.5 0 0 1-8.5 1V-4A3.5 3.5 0 0 1-5-7.5Z');
const skip=(x,y,d,a)=>{for(const o of[-.3,12]){ctx.save();ctx.translate(x+d*o,y);ctx.scale(d,1);ctx.beginPath();ctx.moveTo(-10.3,-4.6);ctx.lineTo(-10.3,4.6);ctx.lineTo(-2,0);ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=3.4;ctx.fillStyle=ctx.strokeStyle=rgba(WH,1);ctx.globalAlpha*=a;ctx.fill();ctx.stroke();ctx.restore()}};
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function lyrLight(b,a,hf){const g=ctx.createLinearGradient(0,b.h*(1-hf),0,b.h);[[0,0],[.38,.1],[.7,.42],[1,.92]].forEach(([p,v])=>g.addColorStop(p,`rgba(33,65,140,${v*a})`));ctx.fillStyle=g;ctx.fillRect(0,0,b.w,b.h)}
function drawPlay(b,a){ctx.save();clipR(0,0,b.w,b.h);lyrLight(b,a,.62);txt('Paper Sky',100,54-17*.665,17,600,WH,a);txt('Lunar Coast',100,71-10.5*.665,10.5,400,WH,.34*a);
 const el=74+CLK%1000*0+T,du=214,k=el/du;fr(66,104.25,124,5.5,2.75,WH,.3*a);fr(66,104.25,124*k,5.5,2.75,WH,a);txc(mmss(el),25,107,13,400,WH,.58*a);txc('-'+mmss(du-el),236,107,13,400,WH,.58*a,'right');
 ctx.save();ctx.translate(53,138);ctx.fillStyle=rgba(WH,a);ctx.fill(BUB);for(const q of[-2.6,2.4]){circ(q,-1.6,1.5,[0,0,0],1);line([[q+1.3,-1.2],[q+.2,1.4]],[0,0,0],1,1.2)}ctx.restore();
 skip(87,138,-1,a);skip(175,138,1,a);fr(131-8.6,126.2,7.2,23.6,2.3,WH,a);fr(131+1.4,126.2,7.2,23.6,2.3,WH,a);line([[252,46],[252,148]],WH,.12*a,1);
 // icon: lift the lyrics out of the notch
 const hv=win(tm.hov,tm.lc,.2,.1);ctx.save();ctx.translate(488,27);ctx.scale(1+.08*hv,1+.08*hv);const ia=a*(.72+.28*hv);rp(-7,-6.2,14,12.4,2.4);ctx.strokeStyle=rgba(WH,ia);ctx.lineWidth=1.5;ctx.stroke();line([[-1.8,-3.4],[1.8,-3.4]],WH,ia,1.4);line([[-3.8,.2],[3.8,.2]],WH,ia,1.5);line([[-3.8,3.2],[1.4,3.2]],WH,ia,1.5);ctx.restore();
 ctx.save();clipR(258,40,244,120);const cur=sp('lyr');LY.forEach((s,i)=>{const off=(i-cur)*30,cy=96+off,near=cl(1-Math.abs(off)/30),k=.93+.07*near,ed=cl(Math.min((cy-40)/18,(160-cy)/18));if(ed<=0)return;ctx.save();ctx.translate(264,cy);ctx.scale(k,k);txc(s,0,0,16,700,WH,a*(.28+.72*near)*ed);ctx.restore()});ctx.restore();ctx.restore()}
function lyIdx(){let c=0;LYT.forEach((t,i)=>{if(T>=t)c=i});return c}
function drawPill(b,a){const c=CQ>0?0:lyIdx(),q=c?sm((T-LYT[c])/.4):1;ctx.save();clipR(0,0,b.w,b.h);lyrLight(b,.7*a,.9);const mid=b.w/2+10;if(q<1)txc(LY[c-1],mid,17-9*q,12.5,600,WH,a*(1-q),'center');txc(LY[c],mid,17+9*(1-q),12.5,600,WH,a*q,'center');ctx.restore()}

// ---- scene helpers ----
function fillBody(b){bodyPath(b);ctx.fillStyle='#000';ctx.fill()}
const LAY=document.createElement('canvas');
// content of the notch: sharpens from a soft blur while it appears, clipped to the notch
function lay(b,a,f,W0,te,keep){if(CQ>0&&!keep)a*=1-sm(CQ*2.4);if(a<.01)return;if(CQ>0&&!keep&&!(te&&T>te))te=T;let h=b.h,kk=1,wa=W0||(te===T&&CQ>0?raw('w'):b.w);if(te&&T>=te&&(CQ>0||T>te)){h=Math.max(h,at('h',te));const w0=at('w',te);kk=Math.min(1,b.w/w0)}
 const go=()=>{ctx.translate(b.x+b.w/2,b.y+(te&&T>=te?0:(1-a)*-5));ctx.scale(kk,kk);ctx.translate(-wa/2,0);f({x:0,y:0,w:wa,h},a)};
 ctx.save();bodyPath(b);ctx.clip();const bl=(1-a)*6*LK;
 if(bl<.6){go();ctx.restore();return}
 const main=ctx,cv=main.canvas;if(LAY.width!==cv.width||LAY.height!==cv.height){LAY.width=cv.width;LAY.height=cv.height}
 const lx=LAY.getContext('2d');lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,LAY.width,LAY.height);lx.setTransform(main.getTransform());ctx=lx;ctx.save();go();ctx.restore();ctx=main;
 ctx.setTransform(1,0,0,1,0,0);ctx.filter=`blur(${bl}px)`;ctx.drawImage(LAY,0,0);ctx.restore()}
let CURP=[];
function curPos(b){const P=CURP.map(([t,x,y,k])=>{const o=k&&{N:NOTEBTN,S:SUMBTN,A:ADDBTN,C:CHIP}[k];return o?[t,b.x+o[0]-2,b.y+o[1]]:[t,x,y]});let i=0;while(i<P.length-2&&T>P[i+1][0])i++;const k=sm((T-P[i][0])/Math.max(.01,P[i+1][0]-P[i][0]));return[mix(P[i][1],P[i+1][1],k),mix(P[i][2],P[i+1][2],k)]}
const press=(...t)=>t.reduce((p,q)=>Math.max(p,win(q-.09,q+.03,.07,.12)),0);
const blinks=t=>t.flatMap(q=>[[q,1,900,60],[q+.13,0,900,60]]);

// ---- Ask Nusa: a question and its answer ----
const AQ='Plan a weekend in Bandung',AA=['Saturday: coffee and a slow walk along Braga Street.','Sunday: sunrise at the volcano crater, then the hot springs.','Back by evening, with time for one last batagor.'];
// every sentence is swept by the colour wave in 0.7 s, like the app
function sentences(ss,x,y,z,lh,mw,t0,a){const ls=wrap(ss.join(' '),z,400,mw),E=[];let c=0;for(const q of ss){E.push([c,c+q.length+1]);c+=q.length+1}let n=0;
 ls.forEach((l,i)=>{ctx.font=F(z);ctx.textAlign='left';ctx.textBaseline='alphabetic';const k1=E.findIndex(e=>n+l.length<=e[1]);if(T>t0+k1*.82+1.1){txt(l,x,y+i*lh,z,400,WH,.94*a);n+=l.length+1;return}
  let cx=x;for(const ch of l+' '){const k=E.findIndex(e=>n<e[1]),e=E[Math.max(0,k)],len=e[1]-e[0],d=(T-t0-k*.82)/.7*len*1.5-(n-e[0]);if(d>0){const q=cl(d/(len*.5));ctx.fillStyle=rgba(q<1?[mix(.45,1,q),mix(.42,1,q*q),1]:WH,a*.94*Math.min(1,q*2.4));ctx.fillText(ch,cx,y+i*lh+z*1.079)}cx+=ctx.measureText(ch).width;n++}})}
function drawChat(b,a){ctx.save();clipR(0,0,b.w,b.h);SP.thk=tm.enter;const n=Math.floor(cl((T-tm.type)*24,0,AQ.length));askEyes(a,sp('thk1'),sp('smile1'));askRight(a);
 if(T<tm.enter&&n){const q=AQ.slice(0,n);txc(q,50,24,14,400,WH,a);caret(51+tw(q,14),24,a,1)}else if(T>=tm.enter&&T<tm.ans)txc('Nusa is thinking…',50,24,14,400,WH,a*(.35+.2*(.5+.5*Math.sin(T*2.4))));else{if(T<tm.enter)glow(50,a);caret(50,24,a);txc('Ask Nusa anything',58,24,14,400,WH,.42*a)}
 if(T>tm.enter){const q=a*sm((T-tm.enter)/.25);fr(20,50,420,.5,0,WH,.1*q);const bw=tw(AQ,13.5)+22,x=440-bw;fr(x,60,bw,30,14,WH,.14*q);rim(x,60,bw,30,14,q);txt(AQ,x+11,66,13.5,400,WH,q)}
 if(T>tm.ans){sentences(AA,26,100,13.5,18,408,tm.ans,a);foot(b.h,'Gemini · Enter to ask a follow-up',[['New chat',66],['Copy',52]],a*eo(T,tm.ans+2.2,.4))}ctx.restore()}
// ---- Smart OCR: the text inside a picture ----
const OT=['Launch night. Friday, 7 PM · Studio 12'];
function drawOcr(b,a){ctx.save();clipR(0,0,b.w,b.h);askEyes(a,0,sp('smile1'));askRight(a);txc('Copied from your screen',50,24,14,400,WH,.42*a);fr(20,50,420,.5,0,WH,.1*a);sentences(OT,26,60,13.5,18,408,tm.ans,a);
 foot(b.h,'Smart OCR · Copied to clipboard',[['Close',tw('Close',11,600)+24],['Copy',52],['Save as note',tw('Save as note',11,600)+24]],a*eo(T,tm.ans+.6,.4));ctx.restore()}
function snip(y){const o=win(tm.snip,tm.ans-.35,.3,.3)*(1-CQ);if(o<.01)return;const x0=-203,y0=y+136,w=402,h=84,e=sm((T-tm.d0)/(tm.d1-tm.d0)),W=T<tm.d0?0:w*e,H=T<tm.d0?0:h*e,fl=win(tm.d1+.05,tm.d1+.12,.05,.3);
 ctx.save();ctx.globalAlpha*=o;ctx.beginPath();ctx.rect(-600,30,1200,600);if(W>1)ctx.rect(x0,y0,W,H);ctx.fillStyle='rgba(10,10,18,.5)';ctx.fill('evenodd');if(W>1){if(fl>.01){ctx.fillStyle=`rgba(255,255,255,${.28*fl})`;ctx.fillRect(x0,y0,W,H)}ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.strokeRect(x0,y0,W,H)}
 const m=sm((T-tm.snip)/(tm.d0-tm.snip-.1)),cx=T<tm.d0?mix(150,x0,m):x0+W,cy=T<tm.d0?mix(y+40,y0,m):y0+H;for(const[c,l]of[['rgba(0,0,0,.35)',3.6],['#fff',1.6]]){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.lineCap='round';ctx.beginPath();for(const[p,q,u,v]of[[0,-9,0,-2.5],[0,2.5,0,9],[-9,0,-2.5,0],[2.5,0,9,0]]){ctx.moveTo(cx+p,cy+q);ctx.lineTo(cx+u,cy+v)}ctx.stroke()}ctx.restore()}

const scenes={
 // a question, a short think, and the answer flows in
 chat:{w:560,h:360,dur:10.2,still:8,init(){this.tm={key:.35,open:.9,type:1.3,enter:2.7,ans:3.9,shut:8.9}},
  sp(){const d=this.dur,h=100+wrap(AA.join(' '),13.5,400,408).length*18+48;SP.w=spring(d,150,[[tm.open,460,...O],[tm.shut,150,...Cc]]);SP.h=spring(d,30,[[tm.open,48,...O],[tm.enter,98,...O],[tm.ans,h,...O],[tm.shut,30,...Cc]]);SP.det=spring(d,0,[[tm.open,1,120,15.5],[tm.shut,0,130,22]]);
   SP.thk1=spring(d,0,[[tm.enter,1,260,27],[tm.ans,0,260,27]]);SP.smile1=spring(d,0,[[tm.ans+2.4,1,240,26]]);SP.blink=spring(d,0,blinks([2.1,5.2]));SP.gl=spring(d,0,[[tm.enter,1,90,19],[tm.ans+.6,0,90,19]])},
  draw(){const b=stdBody();askWave(b);lay(b,win(tm.open+.05,tm.shut,.42,.22),drawChat,460,tm.shut);idle(idleA());keycaps(['Ctrl','Alt','Space'],110,tm.key,1)}},
 // Windows snip over a picture: Nusa reads the text and copies it
 ocr:{w:560,h:360,dur:8.4,still:5,init(){this.tm={snip:.3,d0:1.15,d1:2.0,open:2.35,ans:2.75,shut:7.0}},
  sp(){const d=this.dur;SP.w=spring(d,150,[[tm.open,460,...O],[tm.shut,150,...Cc]]);SP.h=spring(d,30,[[tm.open,48,...O],[tm.ans,60+18+48,...O],[tm.shut,30,...Cc]]);SP.det=spring(d,0,[[tm.open,1,120,15.5],[tm.shut,0,130,22]]);SP.smile1=spring(d,0,[[tm.ans+.8,1,240,26]]);SP.blink=spring(d,0,blinks([3.3]));SP.gl=spring(d,0,[[tm.open,.8,90,19],[tm.ans+.6,0,90,19]])},
  draw(){const u=sm((T-tm.open)/.5)*(1-sm((T-tm.shut)/.5))*(1-CQ);doc(66+u*46,u,0);snip(66);const b=stdBody();askWave(b);lay(b,win(tm.open+.05,tm.shut,.42,.22),drawOcr,460,tm.shut);idle(idleA())}},
 // Ctrl+Alt+N opens a note, three ideas are typed, Ask Nusa sums them up
 notes:{w:1000,h:440,dur:14.6,still:11,init(){this.tm={key:.7,open:1.35,title:1.75,l0:2.55,ai:6.0,sum:7.0,res:8.2,shut:13.2};},
  sp(){const nh=n=>Math.max(150,48+n*21.7-5+60),q=42+wrap(SUMT,12.5,400,392).length*16.7+22,d=this.dur;
   SP.w=spring(d,150,[[tm.open,460,...O],[tm.shut,150,...Cc]]);SP.h=spring(d,30,[[tm.open,150,...O],[lineT(2)-.05,nh(3),...O],[tm.sum,nh(3)+48,...O],[tm.res,nh(3)+q,...O],[tm.shut,30,...Cc]]);
   SP.det=spring(d,0,[[tm.open,1,120,15.5],[tm.shut,0,130,22]]);SP.res=spring(d,0,[[tm.sum,48,...O],[tm.res,q,...O]]);SP.bar=spring(d,0,[[tm.ai,1,120,20]])},
  cur:[[5.0,190,300],[5.9,0,0,'N'],[6.25,0,0,'N'],[6.9,0,0,'S'],[7.4,0,0,'S'],[8.6,235,250],[13,250,270]],
  draw(){const b=stdBody();if(b.det>.6){ctx.save();rim(b.x,b.y,b.w,b.h,24,.9*win(tm.open,tm.shut)*(1-CQ));ctx.restore()}lay(b,win(tm.open+.05,tm.shut,.42,.22),drawNote,460,tm.shut);idle(idleA());keycaps(['Ctrl','Alt','N'],110,tm.key,1);const a=win(5.1,9.0);if(a>.01){const c=curPos(b);cursor(c[0],c[1],a,press(tm.ai,tm.sum))}}},
 // one sentence becomes a task with a reminder
 task:{w:560,h:360,dur:10.6,still:7,init(){this.tm={key:.6,open:1.2,type:1.6,enter:3.45,card:4.5,add:5.8,shut:9.1}},
  sp(){const d=this.dur;SP.w=spring(d,150,[[tm.open,460,...O],[tm.shut,150,...Cc]]);SP.h=spring(d,30,[[tm.open,48,...O],[tm.enter,98,...O],[tm.card,60+30+10+62.6+48,...O],[tm.shut,30,...Cc]]);SP.det=spring(d,0,[[tm.open,1,120,15.5],[tm.shut,0,130,22]]);
   SP.thk1=spring(d,0,[[tm.enter,1,260,27],[tm.card,0,260,27]]);SP.smile1=spring(d,0,[[tm.add,1,240,26],[tm.add+1.6,0,240,26]]);SP.blink=spring(d,0,blinks([2.4,8.1]));SP.green=spring(d,0,[[tm.add,1,170,21]]);SP.pop=spring(d,0,[[tm.add,1,300,15]]);
   SP.gl=spring(d,0,[[tm.enter,1,90,19],[tm.card,0,90,19],[tm.add,.8,90,19],[tm.add+.6,0,90,19]])},
  cur:[[4.6,150,255],[5.65,0,0,'A'],[6.1,0,0,'A'],[7.2,205,235]],
  draw(){const b=stdBody();askWave(b);lay(b,win(tm.open+.05,tm.shut,.42,.22),drawAsk,460,tm.shut);idle(idleA());keycaps(['Ctrl','Alt','Space'],110,tm.key,1);const a=win(4.7,7.2);if(a>.01){const c=curPos(b);cursor(c[0],c[1],a,press(tm.add))}}},
 // select text in any app, Ctrl+Alt+S, one click sums it up
 sel:{w:560,h:360,dur:12.2,still:8,init(){this.tm={sel0:.9,sel1:1.7,key:2.1,sopen:2.8,chip:4.4,ans:5.6,shut:10.4}},
  sp(){const d=this.dur,qh=wrap(SELT,12.5,400,386).length*16.6+18,s0=80+qh+10+36,sA=80+qh+10+wrap(SELA,13.5,400,408).length*18+48;
   SP.w=spring(d,150,[[tm.sopen,460,...O],[tm.shut,150,...Cc]]);SP.h=spring(d,30,[[tm.sopen,s0,...O],[tm.chip+.1,s0-38,...O],[tm.ans,sA,...O],[tm.shut,30,...Cc]]);SP.det=spring(d,0,[[tm.sopen,1,120,15.5],[tm.shut,0,130,22]]);
   SP.thk2=spring(d,0,[[tm.chip,1,260,27],[tm.ans,0,260,27]]);SP.smile2=spring(d,0,[[tm.ans+.8,1,240,26]]);SP.blink=spring(d,0,blinks([3.8,9.2]));SP.chips=spring(d,1,[[tm.chip+.1,0,220,28]]);SP.gl=spring(d,0,[[tm.chip,1,90,19],[tm.ans+.6,0,90,19]])},
  cur:[[.2,60,250],[.85,-191,161],[1.7,0,0],[2.7,90,200],[3.4,120,262],[4.3,0,0,'C'],[4.7,0,0,'C'],[5.8,205,262]],
  draw(){const u=sm((T-tm.sopen+.05)/.5)*(1-sm((T-tm.shut)/.5))*(1-CQ),y=66;doc(y+u*46,u);const b=stdBody(tm.sopen);askWave(b,tm.sopen);lay(b,win(tm.sopen+.04,tm.shut,.42,.22),drawSel,460,tm.shut);idle(idleA(tm.sopen));keycaps(['Ctrl','Alt','S'],246,tm.key,1);
   const a=win(.25,5.6);if(a>.01){const P=this.cur;P[2][1]=-191+wrapW(SELT,1);P[2][2]=y+116;P[1][2]=y+95;const c=curPos(b);cursor(c[0],c[1],a,press(tm.chip))}}},
 // lyrics leave the notch and float on the screen, then go back
 float:{w:600,h:380,dur:16.2,still:8,init(){this.tm={open:1.3,hov:2.7,lc:3.3,back:12.6,end:13.3};LYT=[0,2.2,4.6,6.8,9.0,11.2,14.4]},
  sp(){const d=this.dur;SP.w=spring(d,300,[[tm.open,520,300,25.6],[tm.lc,380,110,17],[tm.back,300,130,21]]);SP.h=spring(d,34,[[tm.open,172,300,25.6],[tm.lc,236,110,17],[tm.back,34,130,21]]);SP.y=spring(d,0,[[tm.lc,42,85,15],[tm.back,0,130,21]]);SP.cap=spring(d,0,[[tm.lc,1,110,17],[tm.back,0,130,21]]);
   SP.o=spring(d,0,[[tm.open,1,300,25.6]]);SP.k=spring(d,0,[[tm.lc,1,110,19],[tm.back,0,130,22]]);SP.nw=spring(d,90,[[tm.lc+1,150,230,19],[tm.back-.25,90,300,34]]);SP.nh=spring(d,0,[[tm.lc+1,30,230,19],[tm.back-.25,0,300,34]]);SP.lyr=spring(d,0,LYT.slice(1).map((t,i)=>[t,i+1,120,18]))},
  cur:[[.4,120,210],[1.25,30,20],[1.9,60,60],[2.65,228,31],[3.5,228,31],[4.6,240,250],[11.4,215,230],[12.5,157,88],[12.9,157,88],[13.9,190,220]],
  draw(){const nh=sp('nh');if(nh>1){const w=sp('nw');fillBody({x:-w/2,y:0,w,h:nh,det:0,cap:0});const a=sm((nh-20)/9);if(a>.01){ctx.save();clipR(-w/2,0,w,nh);idle(a,nh-15);ctx.restore()}}
   const w=sp('w'),h=sp('h'),cap=cl(sp('cap')),b={x:-w/2,y:sp('y'),w,h,det:cap,cap};fillBody(b);if(cap>.6)rim(b.x,b.y,w,h,24,.9*(cap-.6)/.4);
   const lateIn=T<tm.back?1-sm((T-tm.open)/.22):sm((T-tm.back-.32)/.4);
   lay(b,Math.max(lateIn,sm(CQ*2-1)),drawPill,0,0,1);lay(b,win(tm.open+.08,tm.lc,.4,.22),drawPlay,520);lay(b,win(tm.lc+.12,tm.back,.5,.24),drawCard);
   // the cover flies from the pill to the player to the card, and back
   const o=cl(sp('o'),0,1.05),k=cl(sp('k'),0,1.03);let x=mix(6,22,o),y=mix(6,24,o),z=mix(22,62,o),r=mix(6,13,o);const c18=18+(w-380)/2;
   if(T<tm.back){x=mix(x,c18,k);y=mix(y,18,k);z=mix(z,52,k);r=mix(r,10.9,k)}else{x=mix(6,c18,k);y=mix(6,18,k);z=mix(22,52,k);r=mix(6,10.9,k)}
   ctx.save();bodyPath(b);ctx.clip();art(b.x+x,b.y+y,z,r,1);ctx.restore();
   const a=win(.5,4.2)+win(11.5,13.7);if(a>.01){const c=curPos(b);cursor(c[0],c[1],cl(a),press(tm.lc,tm.back))}}},
};
const wrapW=(s,i)=>tw(wrap(s,14,400,376)[i]||'',14);
function stdBody(to=tm.open){const w=Math.max(0,sp('w')),h=Math.max(0,sp('h')),det=cl(sp('det'),0,1.05),b={x:-w/2,y:10*det,w,h,det,cap:cl((det-.2)/.6)};fillBody(b);return b}
const idleA=(to=tm.open)=>T<to+.14?1-sm((T-to)/.14):sm((T-tm.shut-.15)/.35);
function askWave(b,to=tm.open){wave(b,win(to,tm.shut,.4,.25)*(1-CQ),cl(sp('gl')),CLK);if(b.det>.6){ctx.save();rim(b.x,b.y,b.w,b.h,24,.9*win(to,tm.shut)*(1-CQ));ctx.restore()}}
// the document behind Selected text; while the notch is open a pre-blurred copy fades in (one blur, once)
let DOC=null;
function docArt(on){const ls=wrap(SELT,14,400,376);fr(0,0,430,232,12,[.985,.987,.995],1);line([[0,32],[430,32]],[0,0,0],.07,.6);txc('Project notes',16,16,11,600,[.2,.22,.3],.8);const c=[.3,.32,.4];line([[372,16],[380,16]],c,.7,1);ctx.strokeStyle=rgba(c,.7);ctx.lineWidth=1;ctx.strokeRect(392,12,8,8);line([[411,12],[419,20]],c,.7,1);line([[419,12],[411,20]],c,.7,1);
 txt('Homepage redesign',24,50,19,700,[.08,.09,.14],1);ls.forEach((l,i)=>{const w=tw(l,14),q=on(i,w);if(q>0)fr(23,86+i*21,q+2,20,2,BLU,.28*(1-CQ));txt(l,24,86+i*21,14,400,[.16,.18,.26],1)});{const g=ctx.createLinearGradient(24,142,406,218);g.addColorStop(0,'#1f4fd8');g.addColorStop(1,'#7b5cff');rp(24,142,382,72,8);ctx.fillStyle=g;ctx.fill();txc('Launch night',42,166,17,700,WH,1);txc('Friday, 7 PM · Studio 12',42,192,13,400,WH,.9)}}
function doc(y,u,sel=1){const s=sel&&T<tm.shut+.6?1:0,cx=sel?cl((T-tm.sel0)/(tm.sel1-tm.sel0)):0,e=sm(cx);
 const on=(i,w)=>!s||T<tm.sel0?0:T>tm.sel1?w:i==0?cl(e*2)*w:cl(e*2-1)*w;
 ctx.save();ctx.translate(-215,y);if(u<.999){ctx.save();ctx.shadowColor='rgba(8,20,80,.28)';ctx.shadowBlur=30*LK;ctx.shadowOffsetY=12*LK;fr(0,0,430,232,12,WH,1);ctx.restore();docArt(on)}
 if(u>.001){if(!DOC||DOC.k!==LK||DOC.s!==sel){const main=ctx,q=LK,cv=document.createElement('canvas'),bv=document.createElement('canvas');cv.width=bv.width=Math.ceil(470*q);cv.height=bv.height=Math.ceil(272*q);ctx=cv.getContext('2d');ctx.setTransform(q,0,0,q,20*q,20*q);docArt((i,w)=>sel?w:0);const o=bv.getContext('2d');o.filter=`blur(${2.4*q}px)`;o.drawImage(cv,0,0);ctx=main;DOC={c:bv,k:q,s:sel}}
  ctx.globalAlpha=u;ctx.drawImage(DOC.c,-20,-20,470,272)}ctx.restore()}

ttl='Launch plan';NL=['Feature tour for new users','20-second demo for Instagram','Email Pro users about Notes AI'];SUMT='Launch with a feature tour for new users, share a short Instagram demo, and tell Pro users about Notes AI.';
TQ='Remind me to review the app design tomorrow at 10';SELT='The client wants the homepage redesign by Friday, and engineering needs the final assets by Thursday noon.';SELA='Homepage redesign due Friday; final assets needed by Thursday noon.';
LY=['We fold the city lights','into paper birds tonight','and send them through the sky','every wing a little song','that finds its way to you','until the morning light','We fold the city lights'];

// ---- player ----
const demos=[],live=new Set();let raf=0,last=0;
const cur=d=>d.list[d.part];
function show(d){const S=cur(d),c=d.cv,r=c.getBoundingClientRect(),q=Math.min(3,Math.max(1,r.width/S.w*(devicePixelRatio||1))),w=Math.round(S.w*q),h=Math.round(S.h*q);if(!r.width)return;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 ctx=d.cx;tm=S.tm;LYT=S.lyt;T=d.t;CLK=d.clk;LK=q;CURP=S.cur||[];CQ=d.off<0?0:sm(d.off/.46);if(!S.SP){SP={};S.sp();S.SP=SP}SP=S.SP;
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.filter='none';ctx.clearRect(0,0,w,h);ctx.setTransform(q,0,0,q,w/2,0);S.draw()}
const mark2=d=>d.rows.forEach((e,i)=>{e.classList.toggle('on',d.on&&i===d.part);e.classList.toggle('off',d.on&&i!==d.part)});
function tick(d,dt){d.clk+=dt;
 if(d.off>=0){d.off+=dt;if(d.off>=.46){d.off=-1;d.t=0;d.part=0;if(!d.on){show(d);return false}mark2(d)}show(d);return true}
 d.t+=dt;if(d.t>=cur(d).dur-.04){d.t=0;d.part=(d.part+1)%d.list.length;mark2(d)}show(d);return true}
const loop=now=>{raf=0;const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;for(const d of[...live])if(!tick(d,dt))live.delete(d);if(live.size&&!document.hidden)raf=requestAnimationFrame(loop);else last=0};
const kick=()=>{if(!raf&&live.size&&!document.hidden)raf=requestAnimationFrame(loop)};
const play=d=>{if(d.on)return;d.on=true;if(d.off<0)mark2(d);live.add(d);kick()};
const stop=d=>{if(!d.on)return;d.on=false;mark2(d);if(d.off<0)d.off=0;live.add(d);kick()};
document.querySelectorAll('canvas[data-n14]').forEach(cv=>{const list=cv.dataset.n14.split(' ').map(k=>scenes[k]);list.forEach(S=>{S.init();S.lyt=LYT});const S=list[0];cv.style.width=S.w+'px';cv.style.height=S.h+'px';cv.style.marginLeft=-S.w/2+'px';
 const card=cv.closest('.card');demos.push({cv,list,card,rows:[...card.querySelectorAll('.feat li')],cx:cv.getContext('2d'),part:0,t:0,clk:0,off:-1,on:false})});
if(!demos.length)return;
cover=new Image();cover.src=document.querySelector('canvas[data-n14]').dataset.cover;
const all=()=>demos.forEach(d=>{if(!live.has(d)){if(reduce)d.t=cur(d).still;show(d)}});
Promise.all([cover.decode().catch(()=>0),document.fonts?document.fonts.ready:0]).then(()=>{TW.clear();WR.clear();all();if(reduce)return;
 const hover=matchMedia('(hover: hover)').matches;
 demos.forEach(d=>{if(hover){d.card.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')play(d)});d.card.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')stop(d)})}
  else if('IntersectionObserver'in window)new IntersectionObserver(es=>es.forEach(e=>e.intersectionRatio>=.6?play(d):e.intersectionRatio<.3&&stop(d)),{threshold:[0,.3,.6]}).observe(d.cv.closest('.fit'))});
 document.addEventListener('visibilitychange',kick)});
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(all,150)});
})();
