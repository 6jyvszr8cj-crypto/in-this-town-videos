// node avatar.js out.png -> 1024x1024 channel avatar, safe inside a circular crop
const Z=require('./kit.js');const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const {who,flame,burst,glow}=Z;const c=createCanvas(1024,1024),g=c.getContext('2d');
g.fillStyle='#e8622a';g.fillRect(0,0,1024,1024);burst(g,512,470,0,1100,20,.08,'#f08a35','#e2551f');glow(g,512,430,520,'#ffe08a',.6);
for(let i=0;i<9;i++)flame(g,i*128,1070,260,300+((i*173)%150),1.4,i);

g.save();const S=4.7;const q=who(createCanvas(10,10).getContext('2d'),1,'you',0,0,S,{noshadow:1,pose:'down',mood:'smug',look:[.5,0]});
who(g,1,'you',512-q.top[0]-20,130-q.top[1],S,{noshadow:1,pose:'down',mood:'smug',look:[.5,0]});g.restore();
fs.writeFileSync(process.argv[2],c.toBuffer('image/png'));
const d=createCanvas(700,360),h=d.getContext('2d');h.fillStyle='#fff';h.fillRect(0,0,700,360);for(const [x,r] of [[180,160],[430,60],[560,24]]){h.save();h.beginPath();h.arc(x,180,r,0,7);h.clip();h.drawImage(c,x-r,180-r,2*r,2*r);h.restore()}fs.writeFileSync('/tmp/av.png',d.toBuffer('image/png'));
