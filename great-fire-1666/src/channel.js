// node channel.js <dir> -> profile_picture.png (2048x2048) + channel_banner.png (2560x1440, content inside YouTube's safe area)
const Z=require('./kit.js'),{getSet}=require('./sets.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs'),D=process.argv[2]+'/';
const {who,flame,embers,glow,text,PR,smoke,burst,rng,house,pauls,steeple,TAU}=Z;
// character on its own layer, then painted light: cool shade on one side, warm fire rim on the other
function lit(g,W,H,draw,{warm=[1,1],r=14,shade=.26,rim='#ffb45a'}={}){const c=createCanvas(W,H),q=c.getContext('2d');draw(q);
 q.globalCompositeOperation='source-atop';let l=q.createLinearGradient(warm[2],0,warm[3],0);l.addColorStop(0,`rgba(24,16,58,${shade})`);l.addColorStop(.5,'rgba(24,16,58,0)');l.addColorStop(1,'rgba(255,170,70,.30)');q.fillStyle=l;q.fillRect(0,0,W,H);
 l=q.createLinearGradient(0,warm[4],0,warm[5]);l.addColorStop(0,'rgba(255,235,190,.16)');l.addColorStop(.45,'rgba(255,200,120,0)');l.addColorStop(1,'rgba(255,110,30,.34)');q.fillStyle=l;q.fillRect(0,0,W,H);
 // rim = silhouette minus silhouette shifted away from the light
 const m=createCanvas(W,H),k=m.getContext('2d');k.drawImage(c,0,0);k.globalCompositeOperation='destination-out';k.drawImage(c,-r,-r*.35);k.globalCompositeOperation='source-in';k.fillStyle=rim;k.fillRect(0,0,W,H);
 g.save();g.shadowColor='rgba(255,140,40,.55)';g.shadowBlur=r*3;g.drawImage(c,0,0);g.restore();g.save();g.globalAlpha=.85;g.drawImage(m,0,0);g.restore()}
function grain(g,W,H,a){const c=createCanvas(512,512),q=c.getContext('2d'),d=q.createImageData(512,512),r=rng(4);for(let i=0;i<512*512;i++){const v=r()<.5?0:255;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=r()*a}q.putImageData(d,0,0);for(let x=0;x<W;x+=512)for(let y=0;y<H;y+=512)g.drawImage(c,x,y)}
function vig(g,W,H,a){const q=g.createRadialGradient(W/2,H*.48,Math.min(W,H)*.42,W/2,H/2,Math.hypot(W,H)*.56);q.addColorStop(0,'rgba(20,8,30,0)');q.addColorStop(1,`rgba(20,8,30,${a})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
{ // ---------- avatar
 const N=2048,c=createCanvas(N,N),g=c.getContext('2d');let q=g.createLinearGradient(0,0,0,N);q.addColorStop(0,'#3a1a4c');q.addColorStop(.45,'#a83a3c');q.addColorStop(.8,'#f58a35');q.addColorStop(1,'#ffc65a');g.fillStyle=q;g.fillRect(0,0,N,N);
 glow(g,1024,1050,1150,'#ffd27a',.75);
 g.save();g.globalAlpha=.16;burst(g,1024,980,0,1700,24,.06,'#ffe9a8','rgba(0,0,0,0)');g.restore();
 g.save();g.scale(2,2);for(const [x,s] of [[120,1],[910,3]])smoke(g,x,640,1.5,{sd:s,h:620,w:120,drift:x<500?-90:90,col:'#4a2744'});g.restore();
 const sk=createCanvas(N,N),k=sk.getContext('2d');k.save();k.translate(0,1560);k.scale(2.3,2.3);for(let i=0;i<9;i++){const w=96+((i*37)%30);house(k,-30+i*104,0,w,{seed:40+i,fl:2+(i%2),fh:78,j:6,t:'fire',shop:false})}k.restore();k.globalCompositeOperation='source-atop';k.fillStyle='rgba(70,20,50,.55)';k.fillRect(0,0,N,N);g.drawImage(sk,0,0);
 g.save();g.scale(2,2);for(let i=0;i<10;i++)flame(g,i*118-20,1060,250,430+((i*173)%190),1.4,i);g.restore();
 const S=9.6,t0=createCanvas(8,8).getContext('2d'),o={noshadow:1,pose:'down',mood:'smug',look:[.45,0]};const b=who(t0,1,'you',0,0,S,o);
 lit(g,N,N,h=>who(h,1,'you',1024-b.top[0]-20,215-b.top[1],S,o),{warm:[1,1,560,1500,250,2048],r:20});
 g.save();g.scale(2,2);for(let i=0;i<7;i++)flame(g,20+i*165,1150,230,190+((i*97)%90),2.2,i+20);g.translate(0,0);void 0;g.restore();
 vig(g,N,N,.38);grain(g,N,N,7);fs.writeFileSync(D+'profile_picture.png',c.toBuffer('image/png'));
 const p=createCanvas(900,420),h=p.getContext('2d');h.fillStyle='#fff';h.fillRect(0,0,900,420);for(const [x,r] of [[210,200],[540,90],[740,40]]){h.save();h.beginPath();h.arc(x,210,r,0,TAU);h.clip();h.drawImage(c,x-r,210-r,2*r,2*r);h.restore()}fs.writeFileSync('/tmp/av.png',p.toBuffer('image/png'))}
{ // ---------- banner
 const W=2560,H=1440,c=createCanvas(W,H),g=c.getContext('2d');g.fillStyle='#2a1230';g.fillRect(0,0,W,H);
 g.save();g.imageSmoothingQuality='high';for(const l of getSet('street','fire',{seed:61}))g.drawImage(l.c,-295,-440,3150,1775);g.restore();
 let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(40,14,60,.55)');q.addColorStop(.45,'rgba(60,16,50,.25)');q.addColorStop(1,'rgba(60,16,30,.1)');g.fillStyle=q;g.fillRect(0,0,W,H);
 for(const [x,s] of [[190,1],[470,2],[2090,3],[2370,4]])smoke(g,x,560,1.5,{sd:s,h:620,w:120,drift:x<1280?-150:150,col:'#3a2034'});
 for(let i=0;i<4;i++){flame(g,60+i*120,880,230,420+((i*131)%200),1.2,i);flame(g,W-60-i*120,880,230,420+((i*157)%200),1.7,i+9)}
 glow(g,1280,700,1000,'#ffb850',.5);
 g.save();g.beginPath();g.ellipse(1280,700,520,250,0,0,TAU);g.fillStyle='rgba(30,10,34,.45)';g.filter='blur(70px)';g.fill();g.restore();
 const cast=h=>{who(h,1,'king',1905,922,.83,{dir:-1,pose:'shrug',mood:'bored'});who(h,1,'thomas',1755,926,.82,{dir:-1,pose:'cross',mood:'sus'});who(h,1,'maid',815,926,.85,{pose:'cross',mood:'bored',look:[.6,0]});const p=who(h,1,'you',650,926,.88,{pose:{r:[84,10],l:[-30,70]},mood:'smug',look:[.5,0]});};
 lit(g,W,H,cast,{warm:[1,1,300,2300,508,931],r:5,shade:.15});
 text(g,'WHAT WOULD',1285,632,132,'#fff6de',{lw:30});text(g,'YOU DO?',1285,798,210,'#ffe04a',{lw:42});
 PR.pigeon(g,1030,928,1,{t:1});
 for(let i=0;i<20;i++)flame(g,i*140-20,1470,260,250+((i*173)%170),2.4,i+40);embers(g,1.4,{n:90});g.save();g.translate(1200,200);embers(g,2.2,{n:90});g.restore();
 vig(g,W,H,.5);grain(g,W,H,6);fs.writeFileSync(D+'channel_banner.jpg',c.toBuffer('image/jpeg',95));
 const p=createCanvas(1280,720),h=p.getContext('2d');h.drawImage(c,0,0,1280,720);h.strokeStyle='#0f0';h.lineWidth=2;h.strokeRect(253.5,254.25,773,211.5);fs.writeFileSync('/tmp/bn.png',p.toBuffer('image/png'))}
