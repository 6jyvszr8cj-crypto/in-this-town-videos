// node thumb.js out.png  -> 1280x720 thumbnail drawn with the show's own puppets
const Z=require('./kit.js'),{getSet}=require('./sets.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const {who,flame,embers,glow,text,PR,at,smoke,INK}=Z;const c=createCanvas(1920,1080),g=c.getContext('2d');
const S=getSet('street','fire',{seed:61});for(const l of (S.layers||S)){const im=l.c||l.img||l.canvas||l;g.drawImage(im,-300,-170)}
glow(g,1300,520,900,'#ffb040',.55);for(let i=0;i<13;i++)flame(g,620+i*120,1100,280,560+((i*197)%260),1.3,i);embers(g,1.2,{n:60});

const p=who(g,1,'you',430,1330,2.5,{pose:{r:[96,-6],l:[-30,70]},mood:'shock',look:[.9,.05],noshadow:1});PR.bucket(g,p.r[0]+6,p.r[1]+176,2.1);Z.ell(g,p.r[0],p.r[1]-2,34,30,'#22a6b3',7);
text(g,'YOU HAVE',1310,150,150,'#fff6de',{lw:34});text(g,'6 DAYS',1310,345,270,'#ffe04a',{lw:46});
const o=createCanvas(1280,720);o.getContext('2d').drawImage(c,0,0,1280,720);fs.writeFileSync(process.argv[2],o.toBuffer('image/png'));
