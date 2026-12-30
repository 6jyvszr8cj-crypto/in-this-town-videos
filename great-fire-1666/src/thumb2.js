// node thumb2.js out.png -> second thumbnail: smug hero, tiny bucket, city burning behind his back
const Z=require('./kit.js'),{getSet}=require('./sets.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const {who,flame,embers,glow,text,PR,smoke,ell}=Z;const c=createCanvas(1920,1080),g=c.getContext('2d');
g.save();g.translate(960,540);g.scale(1.45,1.45);g.translate(-1010,-470);
for(const l of getSet('river','fire',{px:1010}))g.drawImage(l.c,-300,-170,2520,1420);
for(let i=0;i<5;i++)smoke(g,480+i*260,430,1.4+i,{sd:i,h:420,w:90,drift:-160,col:'#3a2030'});
for(let i=0;i<14;i++)flame(g,330+i*105,690,200,260+((i*137)%200),1.1,i);g.restore();
glow(g,1250,620,1000,'#ffb040',.45);for(let i=0;i<10;i++)flame(g,760+i*135,1110,300,430+((i*211)%240),2.3,i+30);embers(g,1.6,{n:70});
glow(g,470,560,620,'#ffe9a0',.35);
const p=who(g,1,'you',500,1420,2.85,{dir:-1,pose:{r:[100,-10],l:[-34,78]},mood:'smug',look:[.2,0],noshadow:1});
PR.bucket(g,p.r[0],p.r[1]+180,2.1);ell(g,p.r[0],p.r[1]-2,38,34,'#22a6b3',7);
text(g,'LONDON, 1666',1330,140,128,'#fff6de',{lw:34});text(g,'EASY.',1330,360,330,'#ffe04a',{lw:52});
const o=createCanvas(1280,720);o.getContext('2d').drawImage(c,0,0,1280,720);fs.writeFileSync(process.argv[2],o.toBuffer('image/png'));
