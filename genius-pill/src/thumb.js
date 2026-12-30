// node thumb.js out.png -> 1280x720 thumbnail drawn with the show's own puppets
const Z=require('./kit.js'),{getSet}=require('./sets.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const {who,glow,text,PR,ell,rays,Path2D,line,rect,FM,hash}=Z;const c=createCanvas(1920,1080),g=c.getContext('2d');
const half=(on)=>{g.save();const p=new Path2D();on?p.rect(728,0,1192,1080):p.rect(0,0,728,1080);g.clip(p);
 if(on){g.fillStyle='#4a2a8a';g.fillRect(0,0,1920,1080);rays(g,640,520,1,'#6a3fb8','#43247d');glow(g,900,420,1000,'#ffb52e',.55);
  for(let i=0;i<22;i++)text(g,FM[i%15],1010+hash(i)*860,90+(i*241%950),46+hash(i+3)*30,'rgba(255,217,104,.38)',{rot:(hash(i+9)-.5)*.5});}
 else{g.fillStyle='#6f7480';g.fillRect(0,0,1920,1080);rays(g,640,520,1,'#7b808c','#666b77')}
 who(g,1,'you',640,1560,3.35,{on:on?1:0,mood:on?'smug':'bored',noshadow:1,look:[on?.5:.1,0],pose:{r:[100,-56],l:[-30,130],el:-1}});
 if(!on){g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.fillRect(0,0,728,1080);g.globalCompositeOperation='source-over'}g.restore()};
half(0);half(1);
line(g,[[728,0],[728,1080]],'rgba(255,240,190,.9)',7);
const q=who(createCanvas(10,10).getContext('2d'),1,'you',640,1560,3.35,{pose:{r:[100,-56],l:[-30,130],el:-1}});
glow(g,q.r[0]+20,q.r[1]-60,330,'#ffe27a',.9);PR.pill(g,q.r[0]+10,q.r[1]-60,1.9,-.35,1);
text(g,'ONE PILL.',1400,170,250,'#ffe04a',{lw:48,maxw:960});text(g,'12 DAYS.',1450,905,190,'#fff6de',{lw:40,maxw:860});
const o=createCanvas(1280,720);o.getContext('2d').drawImage(c,0,0,1280,720);fs.writeFileSync(process.argv[2],o.toBuffer('image/png'));
