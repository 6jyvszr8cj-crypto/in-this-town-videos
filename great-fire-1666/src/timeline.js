// script.txt + measured narration -> absolute timeline
const fs=require('fs'),path=require('path');
const GX=+(process.env.GAP||.09);
module.exports=()=>{const nf=path.join(__dirname,'../build/narration.json');const N=fs.existsSync(nf)?JSON.parse(fs.readFileSync(nf)):{};
 const S=[];let cur;for(const r of fs.readFileSync(path.join(__dirname,'script.txt'),'utf8').split('\n')){const q=r.trim();if(!q||q[0]==='#')continue;if(q[0]==='@'){cur={id:q.slice(1),lines:[]};S.push(cur);continue}
  // {p:x} inside a line = internal pause, handled when narration is assembled; at the end = gap after the line
  const m=q.match(/\{p:([\d.]+)\}\s*$/),id=`${cur.id}_${String(cur.lines.length).padStart(2,'0')}`,text=q.replace(/\s*\{[^}]*\}/g,'');const n=N[id];
  const dur=n?n.dur:text.length/16.5;let words=n?n.words:null;if(!words){let c=0;words=text.split(' ').map(w=>{const a=c/text.length*dur;c+=w.length+1;return[w,a,c/text.length*dur]})}
  cur.lines.push({id,text,dur,words,gap:(m?+m[1]:.26)+GX})}
 let t=.35;for(const s of S){s.start=t;for(const l of s.lines){l.start=t;t+=l.dur+l.gap}s.end=t;t+=.15}S.total=t+.6;return S};
