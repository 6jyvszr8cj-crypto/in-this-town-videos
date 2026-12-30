// Core drawing kit: ink lines, hatching, puppet rig, fire, easing
const {createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas');const path=require('path');
for(const [f,n] of [['PatrickHand-Regular','Hand'],['IMFeENrm28P','Fell'],['IMFeENsc28P','FellSC']])GlobalFonts.registerFromPath(path.join(__dirname,'fonts',f+'.ttf'),n);
const INK='#1f1a24',PI=Math.PI,TAU=PI*2;
const rng=s=>{s=(s*2654435761)>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const noise=(x,s=0)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return (hash(i+s*57.3)*(1-u)+hash(i+1+s*57.3)*u)*2-1};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
const ss=(t,a,b)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const eo=(t,a,d=.4)=>1-Math.pow(1-clamp((t-a)/d),3);
const back=(t,a,d=.38)=>{const k=clamp((t-a)/d);if(k<=0)return 0;const c=2.0,x=k-1;return 1+(c+1)*x*x*x+c*x*x};
const mix=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(lerp(v,B[i],k)).toString(16).padStart(2,'0')).join('')};
// ---------- ink primitives
function pathOf(pts,j=0,r=null,close=true){const p=new Path2D();const n=pts.length;p.moveTo(pts[0][0],pts[0][1]);const m=close?n:n-1;for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%n];if(j&&r){const mx=(a[0]+b[0])/2+(r()-.5)*j,my=(a[1]+b[1])/2+(r()-.5)*j;p.quadraticCurveTo(mx,my,b[0],b[1])}else p.lineTo(b[0],b[1])}if(close)p.closePath();return p}
function shape(g,p,fill,lw=4,ink=INK){if(typeof p==='string')p=new Path2D(p);if(fill){g.fillStyle=fill;g.fill(p)}if(lw){g.lineWidth=lw;g.strokeStyle=ink;g.lineJoin='round';g.lineCap='round';g.stroke(p)}return p}
const poly=(g,pts,fill,lw=4,ink=INK,j=0,r=null)=>shape(g,pathOf(pts,j,r),fill,lw,ink);
const rect=(g,x,y,w,h,fill,lw=4,ink=INK,j=0,r=null)=>poly(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,lw,ink,j,r);
function rrect(g,x,y,w,h,rad,fill,lw=4,ink=INK){const p=new Path2D();p.roundRect(x,y,w,h,rad);return shape(g,p,fill,lw,ink)}
function ell(g,x,y,rx,ry,fill,lw=4,ink=INK,rot=0){const p=new Path2D();p.ellipse(x,y,Math.abs(rx),Math.abs(ry),rot,0,TAU);return shape(g,p,fill,lw,ink)}
function line(g,pts,col=INK,lw=4){g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
function limb(g,pts,w,col,o=4.5){// thick outlined stroke with soft joints
 const d=()=>{g.beginPath();g.moveTo(...pts[0]);if(pts.length===3)g.quadraticCurveTo(pts[1][0]*1.0,pts[1][1],...pts[2]);else for(const p of pts.slice(1))g.lineTo(...p);g.stroke()};
 g.lineCap='round';g.lineJoin='round';g.strokeStyle=INK;g.lineWidth=w+o*2;d();g.strokeStyle=col;g.lineWidth=w;d()}
function hatch(g,p,box,{a=.7,gap=9,col=INK,lw=1.6,al=.35,cross=false,seed=1}={}){const [x,y,w,h]=box,r=rng(seed);g.save();g.clip(p);g.globalAlpha*=al;g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.beginPath();
 for(const s of cross?[1,-1]:[1]){const L=w+h;for(let i=-L;i<L;i+=gap){const o=i+(r()-.5)*gap*.4,dx=Math.cos(a)*L*s,dy=Math.sin(a)*L;const cx=x+w/2+o*Math.cos(a+PI/2)*s,cy=y+h/2+o*Math.sin(a+PI/2);g.moveTo(cx-dx,cy-dy);g.lineTo(cx+dx,cy+dy)}}g.stroke();g.restore()}
function text(g,s,x,y,size,col=INK,{font='Hand',al='center',rot=0,lw=0,ink=INK,maxw}={}){g.save();g.translate(x,y);g.rotate(rot);g.font=`${size}px ${font}`;g.textAlign=al;g.textBaseline='middle';if(maxw){const w=g.measureText(s).width;if(w>maxw)g.scale(maxw/w,maxw/w)}if(lw){g.lineJoin='round';g.lineWidth=lw;g.strokeStyle=ink;g.strokeText(s,0,0)}g.fillStyle=col;g.fillText(s,0,0);g.restore()}
function glow(g,x,y,r,col,al=.5,mode='screen'){g.save();g.globalCompositeOperation=mode;g.globalAlpha*=al;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=mode==='screen'||mode==='lighter'?q:q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
const at=(g,x,y,s,rot,f)=>{g.save();g.translate(x,y);if(rot)g.rotate(rot);if(Array.isArray(s))g.scale(s[0],s[1]);else if(s!==1)g.scale(s,s);f(g);g.restore()};
// ---------- costumes
const CREAM='#f3e7d0';
const K={
 you:{skin:'#22a6b3',hair:'#0e5568',hs:'tuft',body:'hoodie',c:'#1c3d6e',c2:'#f6f1e4',leg:'#93c9e0',hand:'#22a6b3',hero:1},
 youApron:{skin:'#22a6b3',hair:'#0e5568',hs:'tuft',body:'hoodie',c:'#1c3d6e',c2:'#f6f1e4',leg:'#93c9e0',apron:'#efe2c4',hero:1},
 youNight:{skin:'#22a6b3',hair:'#0e5568',hs:'tuft',body:'hoodie',c:'#1c3d6e',c2:'#f6f1e4',leg:'#93c9e0',hero:1},
 maid:{skin:CREAM,hair:'#7b3a1e',hs:'bun',hat:'coif',body:'dress',c:'#d19a2e',c2:'#a8761c',apron:'#f6eeda',hatch:1,fem:1},
 thomas:{skin:CREAM,hair:'#4a3528',hs:'short',hat:'baker',body:'doublet',c:'#8c5a3c',c2:'#6d4229',leg:'#5a4636',apron:'#efe2c4',mo:'thick',hatch:1,fat:1.35},
 thomasJr:{skin:CREAM,hair:'#4a3528',hs:'short',hat:'baker',body:'doublet',c:'#a56a45',c2:'#6d4229',leg:'#5a4636',apron:'#efe2c4',mo:'thin',hatch:1},
 dagger:{skin:CREAM,hair:'#2e2a30',hs:'short',hat:'baker',body:'doublet',c:'#7a6a55',c2:'#5b4c3b',leg:'#473d36',apron:'#efe2c4',mo:'tiny',hatch:1,fat:.85},
 hanna:{skin:CREAM,hair:'#4a3528',hs:'bun',hat:'coif',body:'dress',c:'#8e4a4a',c2:'#6e3434',hatch:1,fem:1},
 king:{skin:CREAM,hair:'#191621',hs:'wig',hat:'plume',body:'doublet',c:'#8d2338',c2:'#d9ab3f',leg:'#e8d8b0',mo:'thin',sash:'#3c62a8',hatch:1,lace:1},
 mayor:{skin:CREAM,hair:'#9a8f86',hs:'wig',body:'robe',c:'#a3283a',c2:'#efe4cf',chain:1,hatch:1,fat:1.45,mo:'thick',hat:'wide'},
 mayorNight:{skin:CREAM,hair:'#9a8f86',hs:'short',hat:'nightcap',body:'gown',c:'#f1ead9',c2:'#d9cfb8',hatch:1,fat:1.45,mo:'thick'},
 pepys:{skin:CREAM,hair:'#6b3f24',hs:'wig',body:'doublet',c:'#6f5a86',c2:'#4d3d63',leg:'#d9cdb4',hatch:1,fat:1.1,lace:1},
 pepysNight:{skin:CREAM,hair:'#6b3f24',hs:'short',hat:'nightcap',body:'gown',c:'#e9e4d2',c2:'#cfc7af',hatch:1,fat:1.1},
 jane:{skin:CREAM,hair:'#b5793c',hs:'bun',hat:'coif',body:'dress',c:'#5c7f79',c2:'#42605b',apron:'#f6eeda',hatch:1,fem:1},
 hubert:{skin:CREAM,hair:'#3a2f2a',hs:'bob',body:'doublet',c:'#4e6a7c',c2:'#34495a',leg:'#7d7466',hatch:1,fat:.85,sad:1},
 judge:{skin:CREAM,hair:'#d9d2c4',hs:'wig',body:'robe',c:'#7a1f2d',c2:'#efe4cf',hatch:1,fat:1.2},
 soldier:{skin:CREAM,hair:'#3a2f2a',hs:'short',hat:'helmet',body:'doublet',c:'#a8433a',c2:'#d8b65a',leg:'#4b4a55',mo:'thick',hatch:1},
 captain:{skin:CREAM,hair:'#c9a25a',hs:'bob',hat:'wide',body:'doublet',c:'#33506b',c2:'#d8b65a',leg:'#4b4a55',mo:'beard',hatch:1},
};
const CW=['#6f7f8c','#8a6a4f','#7c5a6a','#5f7a6a','#a07a45','#5b5f7d','#94584a','#4f6a78'];
function rando(i){const r=rng(i*31+7),f=r()<.45,c=CW[Math.floor(r()*CW.length)];return{skin:CREAM,hair:['#4a3528','#2e2a30','#8a5a30','#b9a184','#6b3f24'][Math.floor(r()*5)],hs:f?'bun':['bob','short','bob','wig'][Math.floor(r()*4)],hat:f?['coif','coif','wide'][Math.floor(r()*3)]:['wide','steeple','wide','cap'][Math.floor(r()*4)],body:f?'dress':'doublet',c,c2:mix(c,'#1f1a24',.35),leg:['#5a4636','#4b4a55','#8f8168'][Math.floor(r()*3)],mo:f?null:[null,'thick','thin','beard'][Math.floor(r()*4)],apron:f&&r()<.5?'#efe4cc':null,hatch:1,fat:.85+r()*.45,fem:f,hatc:['#3b3338','#5a4636','#33404f'][Math.floor(r()*3)]}}
// ---------- poses: hand targets relative to own shoulder (forward = +x)
const P={down:{r:[14,140],l:[-16,140]},hips:{r:[40,112],l:[-44,112],er:1,el:-1},raise:{r:[52,-118],l:[-16,140],hr:'open'},cheer:{r:[62,-112],l:[-62,-112],hr:'open',hl:'open',el:-1},point:{r:[138,-26],l:[-16,140],hr:'point'},pointup:{r:[70,-120],l:[-44,112],el:-1,hr:'point'},hold:{r:[92,40],l:[66,56]},offer:{r:[128,30],l:[-16,140],hr:'open'},shrug:{r:[92,30],l:[-92,30],hr:'open',hl:'open',el:-1,sh:-10},think:{r:[44,-42],l:[52,66]},cross:{r:[36,62],l:[56,50]},face:{r:[36,-52],l:[20,-50],hr:'open',hl:'open'},carry:{r:[78,64],l:[52,70]},over:{r:[36,-146],l:[-6,-146],hr:'open',hl:'open',er:1},push:{r:[132,16],l:[116,28],hr:'open',hl:'open'},scared:{r:[58,-26],l:[40,-20],hr:'open',hl:'open'},behind:{r:[-24,104],l:[-40,104]},reach:{r:[140,10],l:[60,60],hr:'open'},lean:{r:[100,84],l:[74,88]},write:{r:[104,72],l:[60,80]},stir:{r:[96,54],l:[-44,112],el:-1}};
function pose(t,keys){// keys: [[time,'name'|obj],...]
 let a=keys[0][1],k=1,b=a;for(let i=1;i<keys.length;i++)if(t>=keys[i][0]){a=keys[i-1][1];b=keys[i][1];k=back(t,keys[i][0],.34)}
 const A=typeof a==='string'?P[a]:a,B=typeof b==='string'?P[b]:b;return{r:[lerp(A.r[0],B.r[0],k),lerp(A.r[1],B.r[1],k)],l:[lerp(A.l[0],B.l[0],k),lerp(A.l[1],B.l[1],k)],er:B.er,el:B.el,hr:B.hr,hl:B.hl,sh:lerp(A.sh||0,B.sh||0,k)}}
const M={// moods: lid (0 open), brow [angle,height], mouth
 flat:{lid:.28,brow:[0,0],m:'flat'},happy:{lid:.1,brow:[.1,-5],m:'smile'},smug:{lid:.42,brow:[.05,-4],m:'smirk'},worry:{lid:.05,brow:[-.35,-5],m:'wavy'},shock:{lid:-.15,brow:[-.1,-13],m:'o'},sad:{lid:.38,brow:[-.42,-2],m:'frown'},angry:{lid:.25,brow:[.45,5],m:'frown'},bored:{lid:.55,brow:[0,2],m:'flat'},grin:{lid:.05,brow:[.05,-8],m:'grin'},sleep:{lid:1,brow:[-.05,2],m:'flat'},sus:{lid:.5,brow:[.25,3],m:'flat'},soft:{lid:.22,brow:[-.18,-3],m:'smile'},grit:{lid:.15,brow:[.3,2],m:'grit'}};
function ik(S,H,L1,L2,out){let dx=H[0]-S[0],dy=H[1]-S[1],d=Math.hypot(dx,dy)||1;const mx=L1+L2-1;if(d>mx){H=[S[0]+dx/d*mx,S[1]+dy/d*mx];dx=H[0]-S[0];dy=H[1]-S[1];d=mx}const a=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),b=Math.atan2(dy,dx);const c=[1,-1].map(q=>[S[0]+Math.cos(b+a*q)*L1,S[1]+Math.sin(b+a*q)*L1]);
 // out: +1 elbow forward, -1 elbow backward, 0 elbow hangs down
 const sc=e=>out?e[0]*out+e[1]*.25:e[1];return[sc(c[0])>sc(c[1])?c[0]:c[1],H]}
function hand(g,x,y,ang,kind,col){g.save();g.translate(x,y);g.rotate(ang);const o=3.6;
 const f=(x2,y2,w)=>{line(g,[[2,0],[x2,y2]],INK,w+o*2)},f2=(x2,y2,w)=>line(g,[[2,0],[x2,y2]],col,w);
 if(kind==='open'){for(const q of [f,f2]){q(24,-10,7);q(28,-1,7);q(25,8,7);q(9,-18,7)}}
 else if(kind==='point'){for(const q of [f,f2]){q(34,-2,7);q(8,-16,6)}}
 else for(const q of [f,f2])q(10,-9,7);
 ell(g,4,0,14,13,col,3.6);if(kind!=='open')line(g,[[10,-3],[15,-1]],INK,2.2);
 if(kind==='open'){g.fillStyle=col;g.fillRect(6,-8,10,15)}g.restore()}
function head(g,k,o){const t=o.t||0,sd=o.seed||1,md=typeof o.mood==='object'?{...M.flat,...o.mood}:M[o.mood||(k.sad?'sad':'flat')];
 const sk=k.skin,look=o.look||[.5,0];
 // hair behind
 const H=k.hair,hs=k.hs;
 if(hs==='wig'){for(const [x,y,r] of [[-34,-34,26],[-44,-4,25],[-46,26,24],[-44,54,23],[-34,78,20],[22,-52,20],[-6,-56,26]])ell(g,x,y,r,r,H,4);const p=new Path2D('M-52 -20 L-20 -50 L10 -40 L-10 80 L-46 84Z');g.fillStyle=H;g.fill(p)}
 if(hs==='bob')shape(g,'M-40 -30 C-58 0 -54 40 -46 58 L-8 56 L0 -40Z',H,4);
 if(k.fem&&hs==='bun')ell(g,-40,-14,17,20,H,4);
 // ear
 ell(g,-36,6,9,13,sk,3.6);
 const hp=new Path2D('M-37 -26 C-38 -64 38 -66 39 -28 L39 18 C39 46 24 62 4 62 C-20 62 -36 46 -36 20 Z');shape(g,hp,sk,4.5);
 if(k.hatch){hatch(g,hp,[-40,-10,34,74],{a:1.0,gap:7,al:.28,lw:1.5,seed:sd});line(g,[[-14,38],[-8,46]],INK,1.8)}
 else{g.save();g.clip(hp);g.globalAlpha=.22;g.fillStyle='#04384a';g.beginPath();g.ellipse(-44,20,28,80,.1,0,TAU);g.fill();g.restore()}
 // eyes
 const bl=(()=>{const c=(t+sd*1.37)%(2.6+hash(sd)*1.6);return c<.13?1:0})();const lid=Math.max(md.lid,bl);
 for(const [ex,er] of [[4,13.5],[30,12.5]]){const ep=new Path2D();ep.ellipse(ex,-9,er,er+1.5,0,0,TAU);shape(g,ep,'#fffaf0',3.6);
  if(lid<.95){ell(g,ex+look[0]*6,-9+look[1]*7,4.8,5.4,INK,0);}
  if(lid>0){g.save();g.clip(ep);g.fillStyle=k.hero?mix(sk,'#0b4a5c',.22):mix(sk,'#b89a78',.35);g.fillRect(ex-16,-26,32,(er*2+4)*lid);g.restore();const ly=-9-er-1.5+(er*2+3)*lid;const hw=Math.sqrt(Math.max(0,1-Math.pow((ly+9)/(er+1.5),2)))*er;line(g,[[ex-hw,ly],[ex+hw,ly]],INK,3.4)}
  const by=-32+md.brow[1],sg=ex<15?-1:1;line(g,[[ex-11,by-md.brow[0]*12*sg*(-1)*-1],[ex+11,by+md.brow[0]*12*sg*(-1)*-1]].map((p,i)=>[p[0],by+(i?1:-1)*sg*(-md.brow[0])*10]),k.hero?mix(H,'#062b36',.4):INK,5)}
 // nose
 shape(g,'M20 0 C30 6 43 14 40 21 C37 27 24 26 19 22',sk,3.8);
 if(k.hatch)line(g,[[30,21],[35,18]],INK,1.6);
 // mouth
 let m=md.m;if(o.talk){const v=Math.abs(noise(t*9,sd));m=v>.55?'open':v>.22?'mid':'flat'}
 const mx=20,my=40;g.lineCap='round';
 if(m==='flat')line(g,[[mx-12,my],[mx+10,my-1]],INK,3.6);
 else if(m==='smile'){g.beginPath();g.moveTo(mx-15,my-4);g.quadraticCurveTo(mx,my+10,mx+13,my-5);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke()}
 else if(m==='smirk'){g.beginPath();g.moveTo(mx-12,my+2);g.quadraticCurveTo(mx+2,my+5,mx+14,my-7);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke()}
 else if(m==='frown'){g.beginPath();g.moveTo(mx-13,my+6);g.quadraticCurveTo(mx,my-7,mx+12,my+5);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke()}
 else if(m==='wavy'){g.beginPath();g.moveTo(mx-14,my+2);g.quadraticCurveTo(mx-7,my-6,mx,my);g.quadraticCurveTo(mx+6,my+6,mx+12,my-1);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke()}
 else if(m==='o')ell(g,mx,my+3,8,11,'#5a1f2a',3.6);
 else if(m==='open')ell(g,mx-1,my+2,12,10,'#5a1f2a',3.6);
 else if(m==='mid')ell(g,mx-1,my,11,5,'#5a1f2a',3.4);
 else if(m==='grin'||m==='grit'){const p=new Path2D(m==='grin'?'M4 34 Q20 40 36 32 Q32 54 18 52 Q6 50 4 34Z':'M5 35 L35 34 L34 47 L6 48Z');shape(g,p,'#fffaf0',3.4);line(g,[[6,42],[33,41]],INK,2);line(g,[[15,36],[15,49]],INK,2);line(g,[[25,36],[25,49]],INK,2)}
 // facial hair
 if(k.mo==='thick')shape(g,'M20 26 C8 24 -6 34 -6 40 C6 40 14 36 20 33 C26 36 36 38 44 36 C42 28 30 24 20 26Z',H,3);
 if(k.mo==='thin')shape(g,'M20 29 C12 27 2 30 -4 24 C2 35 14 35 20 32 C26 35 38 34 44 23 C38 29 28 27 20 29Z',H,2);
 if(k.mo==='tiny')rrect(g,14,27,13,6,3,H,2);
 if(k.mo==='beard')shape(g,'M-34 12 C-34 60 0 86 18 80 C38 72 42 40 39 26 C30 26 8 26 2 30 C-8 34 -22 26 -34 12Z M8 38 L30 37 L28 43 L10 44Z',H,3.6);
 // hair front
 if(hs==='tuft'){shape(g,'M-40 -18 C-46 -60 -24 -74 -8 -70 C-12 -84 -2 -94 10 -92 C2 -84 6 -76 14 -70 C34 -70 44 -50 41 -34 C26 -48 4 -48 -14 -46 C-24 -42 -30 -30 -32 -12Z',H,4.2);line(g,[[-20,-58],[-28,-40]],'#2a8296',2.4);line(g,[[4,-64],[20,-60]],'#2a8296',2.4)}
 if(hs==='short'||hs==='bob')shape(g,'M-41 -8 C-46 -66 -10 -72 6 -70 C34 -70 44 -48 40 -34 C24 -46 0 -46 -20 -44 C-28 -34 -32 -22 -34 -8Z',H,4);
 if(hs==='bun')shape(g,'M-41 0 C-48 -62 -12 -72 4 -70 C34 -70 44 -46 41 -30 C26 -40 14 -48 2 -50 C-14 -46 -28 -28 -34 2Z',H,4);
 if(hs==='wig'){for(const [x,y,r] of [[-26,-54,19],[-4,-62,19],[18,-58,17],[34,-44,12],[-40,-30,17]])ell(g,x,y,r,r*.9,H,3.6);g.fillStyle=H;g.beginPath();g.ellipse(0,-50,34,14,0,0,TAU);g.fill();for(const [x,y] of [[-44,2],[-44,30],[-36,58],[-20,-54],[6,-60]]){g.beginPath();g.arc(x,y,9,.5,4);g.strokeStyle=mix(H,'#ffffff',.25);g.lineWidth=2.2;g.stroke()}}
 // hats
 const hc=k.hatc||'#3b3338';
 if(k.hat==='wide'){shape(g,'M-30 -52 C-30 -98 32 -98 32 -50Z',hc,4.2);shape(g,'M-66 -44 C-40 -64 44 -64 72 -46 C40 -36 -34 -34 -66 -44Z',hc,4.2);line(g,[[-28,-60],[30,-59]],mix(hc,'#d8b65a',.6),6)}
 if(k.hat==='steeple'){shape(g,'M-26 -50 L-18 -124 L20 -124 L30 -50Z',hc,4.2);shape(g,'M-60 -44 C-40 -60 44 -60 66 -46 C40 -38 -34 -36 -60 -44Z',hc,4.2);rrect(g,-25,-66,53,11,2,'#8a6a4f',2.5);rect(g,0,-69,14,17,null,3,'#d8b65a')}
 if(k.hat==='cap')shape(g,'M-44 -34 C-50 -78 36 -86 42 -40 L48 -34 C20 -46 -20 -46 -44 -34Z',hc,4.2);
 if(k.hat==='plume'){shape(g,'M-32 -56 C-30 -98 32 -98 34 -54Z','#2a2030',4.2);shape(g,'M-72 -50 C-40 -72 44 -72 76 -52 C40 -40 -34 -40 -72 -50Z','#2a2030',4.2);const w=Math.sin(t*1.7)*4;shape(g,`M4 -72 C-20 -110 -70 -${112+w} -92 -80 C-70 -88 -40 -72 -10 -62Z`,'#f3ead2',4);line(g,[[-4,-70],[-40,-90],[-78,-86]],INK,1.8)}
 if(k.hat==='coif'){shape(g,'M-42 14 C-56 -30 -44 -78 0 -78 C34 -78 44 -56 41 -40 C24 -54 0 -52 -14 -44 C-24 -30 -26 -8 -30 14Z','#f8f1df',4.2);line(g,[[-36,-20],[-22,-52],[0,-62]],INK,1.8);line(g,[[-30,-44],[-20,-66]],INK,1.4)}
 if(k.hat==='baker'){shape(g,'M-42 -40 C-70 -62 -52 -92 -14 -84 C14 -92 62 -80 42 -40Z','#f5ecd6',4.2);shape(g,'M-41 -34 L-40 -48 L41 -50 L41 -36 C20 -44 -20 -42 -41 -34Z','#f5ecd6',3.6);line(g,[[-18,-52],[-26,-68]],INK,1.8);line(g,[[12,-54],[20,-70]],INK,1.8)}
 if(k.hat==='nightcap'){const w=Math.sin(t*2+sd)*5;shape(g,`M-42 -30 C-44 -80 20 -104 34 -92 C-10 -84 -60 -60 ${-72+w} -14 C-60 -10 -50 -20 -42 -30Z`,'#dfe5e6',4);shape(g,'M-42 -28 C-40 -74 40 -86 42 -38 C20 -46 -20 -42 -42 -28Z','#dfe5e6',4);ell(g,-72+w,-10,10,10,'#a3283a',3.6)}
 if(k.hat==='helmet'){shape(g,'M-40 -40 C-40 -92 38 -92 40 -42Z','#8e98a3',4.2);shape(g,'M-60 -34 C-30 -54 40 -56 64 -44 C40 -36 -20 -34 -60 -34Z','#a9b3bd',4.2);line(g,[[-2,-82],[0,-48]],'#dfe5ea',3)}
}
function person(g,o){const k=o.k,s=o.s||1,t=o.t||0,dir=o.dir||1,sd=o.seed||1,fat=k.fat||1;const p=o.pose&&o.pose.r?o.pose:P[o.pose||'down'];
 g.save();g.translate(o.x,o.y);if(!o.noshadow){g.save();g.globalAlpha=.22;g.fillStyle='#140f1c';g.beginPath();g.ellipse(6*s,2,72*s*fat,11*s,0,0,TAU);g.fill();g.restore()}
 g.scale(dir*s,s);if(o.rot)g.rotate(o.rot);if(o.sq)g.scale(1+o.sq*.5,1-o.sq);
 const wk=o.walk!=null?o.walk:null,br=Math.sin(t*2.1+sd)*1.6;let bob=wk!=null?-Math.abs(Math.sin(wk))*9:0;
 const sit=o.sit,hy=(sit?-78:-165)+bob+(o.crouch||0),lean=(o.lean||0)+(wk!=null?.05:0),kneel=o.crouch||0;
 const sh=[Math.sin(lean)*140,hy-Math.cos(lean)*138+br+(p.sh||0)];
 const lc=k.leg||'#4b4a55',W=17*fat;
 const fem=k.body==='dress'||k.body==='robe'||k.body==='gown';
 // legs
 let fr=[16,0],fl=[-14,0];if(wk!=null){fr=[Math.sin(wk)*46+4,-Math.max(0,Math.cos(wk))*22];fl=[-Math.sin(wk)*46+4,-Math.max(0,-Math.cos(wk))*22]}
 const shoe=(x,y,c)=>shape(g,`M${x-13} ${y} L${x-13} ${y-13} C${x} ${y-18} ${x+20} ${y-14} ${x+27} ${y-3} L${x+27} ${y}Z`,c,3.8);
 const leg=(hx,f)=>{if(k.hero){if(sit){limb(g,[[hx,hy+4],[70,hy+2],[f[0]+66,-8]],30,lc)}else{limb(g,[[hx,hy],[(hx+f[0])/2+(wk!=null?8:0)+(kneel?26:0),hy/2],[f[0],f[1]-14]],31,lc)}shoe(f[0]+(sit?66:0),f[1],'#fdf8ec')}
  else{const kn=sit?[66,hy+2]:[(hx+f[0])/2+(wk!=null?8:0)+(kneel?24:0),hy/2+f[1]/2+8],ff=[f[0]+(sit?64:0),f[1]];limb(g,[kn,[ff[0],ff[1]-12]],15,'#e9dfc8');line(g,[[ff[0]-3,ff[1]-40],[ff[0]-3,ff[1]-20]],INK,1.5);limb(g,[[hx,hy],kn],27,lc);shoe(ff[0],ff[1],'#2f2830');rect(g,ff[0]+4,ff[1]-13,9,7,null,2,'#d8b65a')}};
 // back arm
 const aw=k.hero?25:23,ac=k.c,AL=74,armS=[sh[0]-26*Math.min(fat,1.2),sh[1]+16],armR=[sh[0]+22*Math.min(fat,1.2),sh[1]+16];
 const swing=wk!=null&&!(o.pose)?Math.sin(wk)*46:0;
 const lH=[armS[0]+p.l[0]-swing,armS[1]+p.l[1]+(p===P.down?br:0)-Math.abs(swing)*.2],rH=[armR[0]+p.r[0]+swing,armR[1]+p.r[1]-Math.abs(swing)*.2];
 const arm=(S,H,b,hk)=>{const [E,H2]=ik(S,H,AL,AL,b);const E2=[E[0]*1.0+(E[0]-(S[0]+H2[0])/2)*.5,E[1]+(E[1]-(S[1]+H2[1])/2)*.5];const a=Math.atan2(H2[1]-E[1],H2[0]-E[0]);const w=[H2[0]-Math.cos(a)*9,H2[1]-Math.sin(a)*9];
  hand(g,H2[0]+Math.cos(a)*3,H2[1]+Math.sin(a)*3,a,hk,k.skin);limb(g,[S,E2,w],aw,ac);if(k.lace)ell(g,w[0],w[1],14,14,'#f6eeda',3.4);
  if(k.hatch){g.save();g.globalAlpha=.4;const n=4;for(let i=0;i<n;i++){const q=.2+i*.09,x=lerp(S[0],E[0],q+.3),y=lerp(S[1],E[1],q+.3);line(g,[[x-6,y+7],[x+1,y+10]],INK,1.6)}g.restore()}return H2};
 const front=()=>arm(armR,rH,p.r[1]<-60&&p.r[0]>30?1:(p.er||0),p.hr);
 const LH=arm(armS,lH,p.l[1]<-60?-1:(p.el||(p.l[0]<0&&p.l[1]>90?-1:0)),p.hl);
 if(!fem){leg(-14*fat,fl);leg(13*fat,fr)}
 // torso
 const Tp=(q)=>{const m=new Path2D(q);return m};
 g.save();g.translate(0,hy);const lx=sh[0],ly=sh[1]-hy;let tp;const f=fat,sway=Math.sin(t*1.5+sd)*2+(wk!=null?Math.sin(wk)*8:0);
 if(k.body==='hoodie'){tp=Tp(`M${lx-36} ${ly+8} C${lx-40} ${ly-8} ${lx+34} ${ly-10} ${lx+34} ${ly+8} L33 18 Q0 28 -36 18Z`);shape(g,tp,k.c,4.5);
  shape(g,`M${lx-4} ${ly} L${lx+22} ${ly-1} L20 21 L0 23Z`,k.c2,3.6);line(g,[[lx-4,ly+4],[-2,22]],INK,3);g.save();g.clip(tp);g.globalAlpha=.25;g.fillStyle='#071a35';g.fillRect(-60,-160,34,200);g.restore();
  line(g,[[lx+2,ly+10],[lx-1,ly+38]],'#f6f1e4',3);line(g,[[lx+18,ly+10],[lx+19,ly+34]],'#8a8577',2.4);
  shape(g,`M${lx-34} ${ly+6} C${lx-42} ${ly-22} ${lx-8} ${ly-20} ${lx+6} ${ly+2} C${lx-6} ${ly+10} ${lx-24} ${ly+14} ${lx-34} ${ly+6}Z`,mix(k.c,'#ffffff',.08),4);line(g,[[-28,-22],[-10,-18]],INK,2.4)}
 else if(k.body==='doublet'){const flr=36*f;tp=Tp(`M${lx-34*f} ${ly+10} C${lx-36*f} ${ly-8} ${lx+32*f} ${ly-8} ${lx+32*f} ${ly+10} C${lx+36*f} ${ly+60} ${26*f+2} -40 ${flr+sway*.5} 54 Q0 64 ${-flr-6+sway*.5} 54 C-30 -40 ${lx-40*f} ${ly+60} ${lx-34*f} ${ly+10}Z`);shape(g,tp,k.c,4.5);hatch(g,tp,[-60*f,ly,56*f,190],{a:1.5,gap:8,al:.3,seed:sd});
  line(g,[[lx+10,ly+8],[8,54]],INK,3);for(let i=0;i<6;i++)ell(g,lerp(lx+17,15,i/5),lerp(ly+22,40,i/5),3.2,3.2,k.c2==='#d9ab3f'?k.c2:'#d8b65a',1.8);
  if(k.sash){const q=Tp(`M${lx-34} ${ly+6} L${lx-14} ${ly} L36 -6 L34 16Z`);shape(g,q,k.sash,3.4)}
  shape(g,`M${lx-22} ${ly+4} L${lx-24} ${ly+26} L${lx+6} ${ly+18} L${lx+30} ${ly+28} L${lx+28} ${ly+3}Z`,'#f8f1df',3.4)}
 else if(k.body==='dress'){const fl2=-hy-6;tp=Tp(`M${lx-30} ${ly+10} C${lx-30} ${ly-8} ${lx+28} ${ly-8} ${lx+28} ${ly+10} L26 -34 C60 10 ${72+sway} ${fl2*.6} ${74+sway} ${fl2} Q0 ${fl2+12} ${-74+sway} ${fl2} C${-72+sway} ${fl2*.6} -60 10 -28 -34Z`);
  if(!sit){shoe(-10,-hy,'#2f2830');shoe(22,-hy,'#2f2830')}shape(g,tp,k.c,4.5);hatch(g,tp,[-80,-20,66,fl2+30],{a:1.45,gap:9,al:.32,seed:sd});line(g,[[-28,-34],[26,-34]],INK,3);
  for(const q of [-30,40])line(g,[[q*.6,-10],[q+sway,fl2-10]],mix(k.c,INK,.5),2.4);
  shape(g,`M${lx-20} ${ly+4} L${lx-26} ${ly+30} L${lx+2} ${ly+20} L${lx+28} ${ly+30} L${lx+24} ${ly+3}Z`,'#f8f1df',3.4)}
 else{const fl2=-hy-4,gw=k.body==='gown'?52*f:62*f;if(k.body==='gown'||1){shoe(-12*f,-hy,k.body==='gown'?k.skin:'#2f2830');shoe(16*f,-hy,k.body==='gown'?k.skin:'#2f2830')}
  tp=Tp(`M${lx-34*f} ${ly+10} C${lx-36*f} ${ly-8} ${lx+32*f} ${ly-8} ${lx+32*f} ${ly+10} C${lx+44*f} ${ly+70} ${gw*.8} 20 ${gw+sway} ${fl2-16} Q0 ${fl2-4} ${-gw+sway} ${fl2-16} C${-gw*.8} 20 ${lx-46*f} ${ly+70} ${lx-34*f} ${ly+10}Z`);shape(g,tp,k.c,4.5);hatch(g,tp,[-gw-8,ly,gw*.9,fl2-ly],{a:1.5,gap:9,al:.28,seed:sd});
  if(k.body==='robe'){shape(g,`M${lx-6} ${ly+6} L${lx+20} ${ly+4} L${26*f} ${fl2-15} L4 ${fl2-13}Z`,k.c2,3.4)}else line(g,[[lx+10,ly+10],[8,-20]],INK,2.6);
  if(k.chain){g.beginPath();g.moveTo(lx-26*f,ly+8);g.quadraticCurveTo(lx+4,ly+100,lx+28*f,ly+6);g.strokeStyle=INK;g.lineWidth=11;g.stroke();g.strokeStyle='#e0b13e';g.lineWidth=6;g.stroke();ell(g,lx+3,ly+56,11,12,'#e0b13e',3.4)}
  shape(g,`M${lx-20} ${ly+4} L${lx-20} ${ly+24} L${lx+4} ${ly+16} L${lx+26} ${ly+24} L${lx+24} ${ly+3}Z`,'#f8f1df',3.4)}
 if(k.apron){const b=k.body==='dress'?-hy-34:46;const ap=Tp(`M${lx-16} ${ly+34} L${lx+24} ${ly+34} L${26*Math.min(f,1.2)} -30 L${k.body==='dress'?46+sway:34*f} ${b} Q4 ${b+10} ${k.body==='dress'?-26+sway:-22*f} ${b} L-22 -30Z`);shape(g,ap,k.apron,3.8);hatch(g,ap,[-34,-30,26,b+40],{a:1.4,gap:8,al:.16,seed:sd+3});line(g,[[-22,-30],[26*Math.min(f,1.2),-31]],INK,3)}
 g.restore();
 if(sit&&!fem){leg(-14*fat,fl);leg(13*fat,fr)}
 // neck + head
 const nt=o.tilt||0,hb=[sh[0]+4+Math.sin(lean)*18,sh[1]-8];limb(g,[hb,[hb[0]+2,hb[1]-24]],24,k.skin,4);
 const hx=hb[0]+4+Math.sin(lean)*20,hY=hb[1]-70+(o.hy||0)+Math.sin(t*2.1+sd+.6)*1.2;
 g.save();g.translate(hx,hY+50);g.rotate(nt+Math.sin(t*1.1+sd*2)*.018);g.translate(0,-50);if(o.hs)g.scale(o.hs,o.hs);head(g,k,o);g.restore();
 const RH=front();
 g.restore();
 const w=([a,b])=>{let x=a,y=b;if(o.rot){const c=Math.cos(o.rot),n=Math.sin(o.rot);[x,y]=[x*c-y*n,x*n+y*c]}return[o.x+x*s*dir,o.y+y*s]};
 return{r:w(RH),l:w(LH),head:w([hx,hY]),top:w([hx,hY-90]),sh:w(sh)}}
// ---------- fire & smoke
function flame(g,x,y,w,h,t,sd=1,al=1){g.save();g.globalAlpha*=al;const N=Math.max(3,Math.min(9,Math.round(w/h*4.2+1.6)));const cols=[['#8f1f1c',1],['#e2501f',.86],['#f59a23',.6],['#ffe08a',.33]];
 cols.forEach(([c,k],li)=>{const p=new Path2D(),W=w*(.62+k*.38),H=h*k,x0=x-W/2,st=W/N;p.moveTo(x0,y);
  let vx=x0-W*.03,vy=y-H*.16;p.quadraticCurveTo(x0-W*.05,y-H*.05,vx,vy);
  for(let i=0;i<N;i++){const u=(i+.5)/N,env=.42+.58*Math.sin(PI*u),tt=t*2.6+i*2.7;const ph=H*env*(.78+.3*noise(tt,sd+i)),px=x0+st*(i+.5)+st*.55*noise(tt*.8,sd+i+20),py=y-ph;
   const nx=i===N-1?x0+W*1.03:x0+st*(i+1),ny=i===N-1?y-H*.16:y-ph*(.42+.14*noise(tt*.9,sd+i+40));
   const bx=st*.42*noise(tt*.6,sd+i+60);p.bezierCurveTo(vx-st*.12,vy-(vy-py)*.5,px-st*.36+bx,py+(vy-py)*.38,px,py);p.bezierCurveTo(px+st*.05+bx,py+(ny-py)*.42,nx+st*.1,ny-(ny-py)*.42,nx,ny);vx=nx;vy=ny}
  p.quadraticCurveTo(x0+W*1.05,y-H*.05,x0+W,y);p.closePath();g.fillStyle=c;g.fill(p);if(li===0){g.lineWidth=Math.min(5,w*.03+2);g.strokeStyle=INK;g.lineJoin='round';g.stroke(p)}});g.restore()}
function embers(g,t,{n=40,x=0,y=1080,w=1920,h=1000,vx=60,sd=1,sz=1}={}){for(let i=0;i<n;i++){const a=hash(i+sd*91),b=hash(i*3.7+sd),L=2.2+b*3,u=((t+a*L*7)%L)/L,X=x+hash(i*9.1+sd)*w+vx*u*L+Math.sin(t*3+i)*14,Y=y-u*h*(.5+b*.6);g.globalAlpha=Math.sin(PI*u);g.fillStyle=i%3?'#ffb43a':'#ffe9a8';g.beginPath();g.arc(X,Y,(1.6+b*3.4)*sz,0,TAU);g.fill()}g.globalAlpha=1}
function smoke(g,x,y,t,{n=11,h=420,w=60,drift=90,col='#4b4250',sd=1,al=1,rate=.2}={}){const L=[];for(let i=0;i<n;i++){const u=(t*rate+i/n+hash(sd)*.7)%1;const env=Math.min(1,u*6)*(u>.72?1-(u-.72)/.28:1);const r=w*(.35+u*1.15)*env;L.push([x+drift*u*u+Math.sin(u*5+i+sd)*w*.35,y-h*u,r,i])}g.save();g.globalAlpha*=al;
 g.fillStyle=mix(col,INK,.7);for(const [X,Y,r] of L){g.beginPath();g.arc(X,Y,r+3,0,TAU);g.fill()}g.fillStyle=col;for(const [X,Y,r] of L){g.beginPath();g.arc(X,Y,r,0,TAU);g.fill()}
 g.fillStyle=mix(col,'#ffffff',.14);for(const [X,Y,r] of L){g.beginPath();g.arc(X-r*.18,Y-r*.2,r*.62,0,TAU);g.fill()}g.strokeStyle=mix(col,INK,.45);g.lineWidth=2;for(const [X,Y,r,i] of L){g.beginPath();g.arc(X,Y,r*.6,.4+i,2.2+i);g.stroke()}g.restore()}
function puff(g,x,y,t,s=1,col='#efe3c8'){if(t<0||t>.7)return;const k=t/.7,e=eo(t,0,.7),B=[];for(let i=0;i<13;i++){const a=i/13*TAU+hash(i)*.6,d=(26+(70+44*hash(i+5))*e)*s,r=(20+24*hash(i+9))*s*(1-k*k*.95);B.push([x+Math.cos(a)*d,y+Math.sin(a)*d*.62-20*s*e,r])}g.save();g.globalAlpha=1-k*k*k;for(const [f,q] of [[INK,3.5],[col,0]]){g.fillStyle=f;for(const [a,b,r] of B)if(r>1){g.beginPath();g.arc(a,b,r+q,0,TAU);g.fill()}}g.restore()}
function burst(g,x,y,r1,r2,n,rot,c1,c2){g.save();g.translate(x,y);g.rotate(rot);for(let i=0;i<n*2;i++){g.fillStyle=i%2?c1:c2;g.beginPath();g.moveTo(0,0);g.arc(0,0,r2,i*PI/n,(i+1)*PI/n);g.fill()}g.restore()}
module.exports={createCanvas,Path2D,INK,PI,TAU,CREAM,rng,hash,noise,clamp,lerp,ss,eo,back,mix,pathOf,shape,poly,rect,rrect,ell,line,limb,hatch,text,glow,at,K,P,M,pose,person,head,hand,rando,flame,embers,smoke,puff,burst};
