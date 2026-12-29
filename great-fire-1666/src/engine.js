// Shot list, camera, transitions, HUD, compositing
const C=require('./core.js'),S=require('./sets.js');const {createCanvas,Path2D,INK,PI,TAU,clamp,lerp,ss,eo,back,noise,hash,mix,rect,rrect,ell,line,text,at}=C;
const W=1920,H=1080;const TL=require('./timeline.js')();const shots=[],sfx=[];
const nw=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function cue(sc,c){if(typeof c==='number')return sc.start+c;let m=String(c).match(/^(\d+|end)(?::([^+\-]+?))?(?:([+-][\d.]+))?$/);if(!m)throw Error('bad cue '+c);if(m[1]==='end')return sc.end+(+m[3]||0);const l=sc.lines[+m[1]];if(!l)throw Error(sc.id+' no line '+c);let t=l.start;if(m[2]==='end')t+=l.dur;else if(m[2]){let [q,n]=m[2].split('#');q=nw(q);n=+(n||1);let hit=l.words.filter(w=>nw(w[0]).startsWith(q))[n-1];if(!hit){let i=0,k=0,p=-1;const ws=l.text.split(' ');for(i=0;i<ws.length;i++)if(nw(ws[i]).startsWith(q)&&++k===n){p=i;break}if(p<0)throw Error(sc.id+' cue word not in text: '+c);const ch=ws.slice(0,p).join(' ').length;hit=[0,ch/l.text.length*l.dur]}t+=hit[1]}return t+(+m[3]||0)}
function scene(id,f){const sc=TL.find(s=>s.id===id);if(!sc)throw Error('no scene '+id);const s=(c,o,draw,over)=>{const T=cue(sc,c);const sh={sc,T,o,draw,over,id:id+'@'+c};shots.push(sh);for(const [q,n,v]of o.fx||[])sfx.push({t:cue(sc,typeof q==='number'?T-sc.start+q:q),n,v:v==null?1:v})};f(s)}
function finish(){shots.sort((a,b)=>a.T-b.T);shots.forEach((s,i)=>{s.end=i+1<shots.length?shots[i+1].T:TL.total;s.i=i});if(shots[0])shots[0].T=0}
function camAt(sh,t,c){const K=sh.o.cam||[[0,960,540,1]];let [,x,y,z]=K[0];let prev=[x,y,z],r=0;for(let i=1;i<K.length;i++){const q=K[i],a=typeof q[0]==='string'?c(q[0]):q[0],d=q[4]==null?.9:q[4];if(t<a)break;const k=d?((v)=>v*v*v*(v*(v*6-15)+10))(clamp((t-a)/d)):1;prev=[lerp(prev[0],q[1],k),lerp(prev[1],q[2],k),lerp(prev[2],q[3],k)]}
 const dr=sh.o.drift==null?.006:sh.o.drift;let shake=0;for(const q of sh.o.shake||[]){const a=typeof q[0]==='string'?c(q[0]):q[0],d=q[2]||.6;if(t>=a&&t<a+d)shake+=q[1]*(1-(t-a)/d)}
 const zz=prev[2]*(1+dr*Math.min(t,12)),hx=960/zz,hy=540/zz;return{x:clamp(prev[0]+Math.sin(t*.5)*3+noise(t*22,1)*shake,-298+hx,2218-hx),y:clamp(prev[1]+Math.cos(t*.43)*2+noise(t*24,2)*shake,-168+hy,1248-hy),z:zz}}
// paper grain + vignette
const post=(()=>{const L=[];for(let k=0;k<3;k++){const c=createCanvas(W,H),g=c.getContext('2d'),d=g.createImageData(W,H),r=C.rng(k+5);for(let i=0;i<W*H;i++){const v=r(),f=r();d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v<.5?20:255;d.data[i*4+3]=f<.35?13:f>.985?26:5}g.putImageData(d,0,0);L.push(c)}const c=createCanvas(W,H),g=c.getContext('2d');const q=g.createRadialGradient(960,520,520,960,540,1180);q.addColorStop(0,'rgba(20,10,30,0)');q.addColorStop(1,'rgba(20,10,30,.42)');g.fillStyle=q;g.fillRect(0,0,W,H);const r=C.rng(77);g.strokeStyle='rgba(60,40,30,.05)';for(let i=0;i<260;i++){g.lineWidth=1;g.beginPath();const x=r()*W,y=r()*H;g.moveTo(x,y);g.lineTo(x+20+r()*60,y+(r()-.5)*10);g.stroke()}return{L,v:c}})();
function hud(g,h,t,ch){const p=eo(ch,0,.5),sw=Math.sin(t*1.8)*.012+Math.exp(-ch*2.5)*Math.sin(ch*11)*.07;g.save();g.translate(250,-14);g.rotate(sw);const y=lerp(-150,0,1);line(g,[[-120,-20],[-120,52]],INK,7);line(g,[[120,-20],[120,52]],INK,7);line(g,[[-120,-20],[-120,52]],'#8e98a3',3);line(g,[[120,-20],[120,52]],'#8e98a3',3);
 const q=new Path2D('M-176 48 L176 48 L190 62 L190 146 L176 160 L-176 160 L-190 146 L-190 62Z');C.shape(g,q,'#7a4a2c',5);C.hatch(g,q,[-190,48,380,112],{a:.04,gap:9,al:.35,lw:2});rrect(g,-172,84,344,62,5,h.dark?'#2a1d28':'#f7ebcd',4);text(g,h.l,0,67,30,'#ffdf9a',{font:'Hand'});text(g,String(h.v),0,117,h.size||48,h.col||'#a3232a',{font:'Hand',maxw:326});rrect(g,-112,166,224,38,4,'#1f1a24',0);text(g,h.s||'',0,186,28,'#f7ebcd',{maxw:206});g.restore()}
let hudSt={v:null,T:0};
function drawShot(g,sh,T){const t=Math.max(0,T-sh.T),c=q=>cue(sh.sc,q)-sh.T;c.d=sh.end-sh.T;c.T=T;const o=sh.o,cm=camAt(sh,t,c);g.save();g.fillStyle='#111';g.fillRect(0,0,W,H);
 const set=o.set?S.getSet(...(typeof o.set==='string'?[o.set]:o.set)):[];const layer=(p,f)=>{const x=960+(cm.x-960)*p,y=540+(cm.y-540)*p,z=1+(cm.z-1)*(.35+.65*p);g.save();g.translate(960,540);g.scale(z,z);g.translate(-x,-y);f(g);g.restore()};
 set.forEach((l,i)=>{layer(l.par,g=>g.drawImage(l.c,-300,-170,2520,1420));if(o.mid&&i===set.length-2)layer(.6,g=>o.mid(g,t,c))});
 if(sh.draw)layer(1,g=>sh.draw(g,t,c));if(o.tint){g.save();g.globalCompositeOperation='multiply';g.fillStyle=o.tint;g.fillRect(0,0,W,H);g.restore()}
 if(o.lights)layer(1,g=>o.lights(g,t,c));if(sh.over)sh.over(g,t,c);g.restore();
 if(o.out==='iris'){const k=clamp((sh.end-T)/.42);if(k<1){g.save();const p=new Path2D();p.rect(0,0,W,H);p.arc(o.ox||960,o.oy||540,Math.max(.1,1150*k*k),0,TAU,true);g.fillStyle='#15101c';g.fill(p,'evenodd');g.restore()}}
 if(o.out==='fade'){g.fillStyle=`rgba(17,12,24,${1-clamp((sh.end-T)/.9)})`;g.fillRect(0,0,W,H)}}
const tmp=createCanvas(W,H),tg=tmp.getContext('2d');
const TD={iris:.5,burn:.75,whip:.34,smoke:.6,fade:.7,page:.45};
let hc={i:-1};
function hudFor(sh,T){const h=sh.o.hud;if(!h)return null;const c=q=>cue(sh.sc,q)-sh.T;return typeof h==='function'?h(T-sh.T,c):h}
function frame(g,T){let i=shots.findIndex((s,k)=>T>=s.T&&T<s.end);if(i<0)i=shots.length-1;const sh=shots[i],tr=sh.o.tr,d=TD[tr],t=T-sh.T;
 if(tr&&d&&t<d&&(i>0||tr==='iris'||tr==='fade')){const k=t/d;if(tr==='iris'){drawShot(g,sh,T);const p=new Path2D();p.rect(0,0,W,H);p.arc(sh.o.ix||960,sh.o.iy||540,Math.max(.1,1150*k*k),0,TAU,true);g.fillStyle='#15101c';g.fill(p,'evenodd');}
  else if(tr==='fade'){drawShot(g,sh,T);g.fillStyle=`rgba(17,12,24,${1-k})`;g.fillRect(0,0,W,H)}
  else{const pv=shots[i-1];if(tr==='whip'){const e=k*k*(3-2*k),s=sh.o.dir||1;drawShot(tg,pv,Math.min(T,pv.end+t));g.drawImage(tmp,-W*e*s,0);drawShot(tg,sh,T);g.drawImage(tmp,W*(1-e)*s,0);g.globalAlpha=.35*Math.sin(PI*k);for(let q=0;q<26;q++){g.fillStyle=q%2?'#fff3d6':'#2a2030';g.fillRect(hash(q)*W-400,hash(q+40)*H,900,3+hash(q+9)*7)}g.globalAlpha=1}
   else if(tr==='page'){drawShot(tg,sh,T);drawShot(g,pv,pv.end+t);const e=1-Math.pow(1-k,3);g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=40;g.drawImage(tmp,0,H*(1-e));g.restore();line(g,[[0,H*(1-e)],[W,H*(1-e)]],INK,8)}
   else{drawShot(g,pv,pv.end+t);drawShot(tg,sh,T);const e=k*k*1.05;
    if(tr==='burn'){const p=new Path2D(),n=70,ox=sh.o.ix||960,oy=sh.o.iy||620;for(let q=0;q<=n;q++){const a=q/n*TAU,R=1250*e*(1+.2*noise(q*.9,i)+.12*noise(q*2.3,i+3))+2;const X=ox+Math.cos(a)*R,Y=oy+Math.sin(a)*R;q&&q<n?p.lineTo(X,Y):q?p.closePath():p.moveTo(X,Y)}g.lineJoin='round';g.strokeStyle='#1a0f14';g.lineWidth=64;g.stroke(p);g.strokeStyle='#e2501f';g.lineWidth=36;g.stroke(p);g.strokeStyle='#ffcf5a';g.lineWidth=15;g.stroke(p);g.save();g.clip(p);g.drawImage(tmp,0,0);g.restore()}
    else if(tr==='smoke'){if(k>.5)g.drawImage(tmp,0,0);const r=Math.sin(PI*k);for(const [f,a] of [['#2a2230',12],['#8b7f86',0],['#a89ca0',-46]])for(let q=0;q<26;q++){const X=hash(q)*W,Y=hash(q+50)*H,R=430*r*(.6+hash(q+7)*.6)+a;if(R>0){g.fillStyle=f;g.beginPath();g.arc(X-(a<0?20:0),Y-(a<0?24:0),R,0,TAU);g.fill()}}}}}}
 else drawShot(g,sh,T);
 // HUD persists between shots; swings when its value changes
 const h=hudFor(sh,T);if(h){let ch=9;for(let q=1;q<=24;q++){const T2=T-q/30;const s2=shots.find(s=>T2>=s.T&&T2<s.end);const h2=s2&&hudFor(s2,T2);if(!h2||h2.v!==h.v&&!h.live){ch=q/30;break}}hud(g,h,T,ch)}
 g.drawImage(post.v,0,0);g.drawImage(post.L[Math.floor(T*8)%3],0,0)}
module.exports={C,S,TL,shots,sfx,scene,finish,frame,W,H,cue};
