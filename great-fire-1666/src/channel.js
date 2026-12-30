// node channel.js <dir> -> topic-neutral channel art built around the main character
const Z=require('./kit.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs'),D=process.argv[2]+'/';
const {who,glow,burst,K,TAU}=Z,Y=K.you;
function lit(g,W,H,draw,x0,x1,y0,y1,r){const c=createCanvas(W,H),q=c.getContext('2d');draw(q);
 q.globalCompositeOperation='source-atop';let l=q.createLinearGradient(x0,0,x1,0);l.addColorStop(0,'rgba(20,20,70,.26)');l.addColorStop(.5,'rgba(20,20,70,0)');l.addColorStop(1,'rgba(255,240,190,.2)');q.fillStyle=l;q.fillRect(0,0,W,H);
 l=q.createLinearGradient(0,y0,0,y1);l.addColorStop(0,'rgba(255,250,225,.16)');l.addColorStop(.5,'rgba(255,250,225,0)');l.addColorStop(1,'rgba(20,14,60,.2)');q.fillStyle=l;q.fillRect(0,0,W,H);
 const m=createCanvas(W,H),k=m.getContext('2d');k.drawImage(c,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#fff8e2';k.fillRect(0,0,W,H);
 g.save();g.shadowColor='rgba(80,30,10,.45)';g.shadowBlur=r*3;g.shadowOffsetY=r;for(let i=0;i<32;i++){const a=i/32*TAU;g.drawImage(m,Math.cos(a)*r,Math.sin(a)*r);if(!i)g.shadowColor='transparent'}g.restore();g.drawImage(c,0,0)}
function back(g,W,H,cx,cy,R){let q=g.createRadialGradient(cx,cy,0,cx,cy,R);q.addColorStop(0,'#ffd75e');q.addColorStop(.55,'#f9a53a');q.addColorStop(1,'#e2662c');g.fillStyle=q;g.fillRect(0,0,W,H);
 g.save();g.globalAlpha=.2;burst(g,cx,cy,0,R*1.6,28,.06,'#fff3c4','rgba(0,0,0,0)');g.restore();
 const s=R/34;for(let j=0;j*s*.87<H+s;j++)for(let i=0;i*s<W+s;i++){const x=i*s+(j%2)*s/2,y=j*s*.87,d=Math.hypot(x-cx,y-cy)/R,r=s*.36*Math.max(0,d-.42);if(r>.6){g.fillStyle='rgba(190,62,24,.42)';g.beginPath();g.arc(x,y,Math.min(r,s*.36),0,TAU);g.fill()}}}
{const N=2048,c=createCanvas(N,N),g=c.getContext('2d');back(g,N,N,1024,960,1500);
 const S=9.4,o={noshadow:1,pose:'down',mood:'smug',look:[.45,0]},b=who(createCanvas(8,8).getContext('2d'),1,'you',0,0,S,o);
 lit(g,N,N,h=>who(h,1,'you',1000-b.top[0],250-b.top[1],S,o),500,1500,250,2048,22);fs.writeFileSync(D+'profile_picture.png',c.toBuffer('image/png'));
 const p=createCanvas(900,420),h=p.getContext('2d');h.fillStyle='#fff';h.fillRect(0,0,900,420);for(const [x,r] of [[210,200],[540,90],[740,40]]){h.save();h.beginPath();h.arc(x,210,r,0,TAU);h.clip();h.drawImage(c,x-r,210-r,2*r,2*r);h.restore()}fs.writeFileSync('/tmp/av.png',p.toBuffer('image/png'))}
{const W=2560,H=1440,c=createCanvas(W,H),g=c.getContext('2d');back(g,W,H,1280,720,1500);
 g.fillStyle='rgba(150,46,20,.30)';g.fillRect(0,915,W,H-915);g.fillStyle='rgba(255,236,170,.35)';g.fillRect(0,915,W,6);
 const cast=[[640,.79,{pose:'think',mood:'sus',look:[.6,-.3]},{hat:'steeple',body:'doublet',c:'#5a3b6e',c2:'#3d2750',leg:'#d9cdb4'}],[850,.79,{pose:'cross',mood:'bored',look:[.6,0]},{hat:'helmet',body:'doublet',c:'#a3283a',c2:'#6d1a28',leg:'#473d36'}],[1065,.79,{pose:'hips',mood:'smug',look:[.5,0]},{hat:'baker',body:'doublet',c:'#8c5a3c',c2:'#6d4229',leg:'#5a4636',apron:'#efe2c4'}],[1495,.79,{dir:-1,pose:'offer',mood:'grin',look:[.5,0]},{hat:'plume',body:'doublet',c:'#2f6a4c',c2:'#d9ab3f',leg:'#e8d8b0',lace:1}],[1710,.79,{dir:-1,pose:'shrug',mood:'worry',look:[.5,0]},{hat:'nightcap',body:'gown',c:'#f1ead9',c2:'#d9cfb8'}],[1920,.79,{dir:-1,pose:'hips',mood:'grin',look:[.5,0]},{hat:'wide',body:'doublet',c:'#c9712e',c2:'#8a4a1c',leg:'#473d36'}]];
 lit(g,W,H,h=>{for(const [x,s,o,k] of cast)who(h,1,{...Y,hs:'short',...k},x,922,s,{noshadow:1,...o})},500,2060,508,931,5);
 lit(g,W,H,h=>who(h,1,'you',1280,922,.85,{noshadow:1,pose:'raise',mood:'grin',look:[.3,0]}),1180,1380,508,931,7);
 let q=g.createRadialGradient(1280,720,900,1280,720,1500);q.addColorStop(0,'rgba(90,20,30,0)');q.addColorStop(1,'rgba(90,20,30,.35)');g.fillStyle=q;g.fillRect(0,0,W,H);
 fs.writeFileSync(D+'channel_banner.jpg',c.toBuffer('image/jpeg',96));const p=createCanvas(1280,720),h=p.getContext('2d');h.drawImage(c,0,0,1280,720);h.strokeStyle='#0f0';h.strokeRect(253.5,254.25,773,211.5);fs.writeFileSync('/tmp/bn.png',p.toBuffer('image/png'));
 const z=createCanvas(1546,423);z.getContext('2d').drawImage(c,-507,-508);fs.writeFileSync('/tmp/safe.png',z.toBuffer('image/png'))}
