import sys,re,os,json,random,warnings; warnings.filterwarnings("ignore")
import torch,numpy as np,soundfile as sf
torch.set_num_threads(2)
W,N=int(sys.argv[1]),int(sys.argv[2])
src="/home/user/in-this-town-videos/genius-pill/src/script.txt"
L=[];sc=None
for r in open(src):
    r=r.strip()
    if not r or r[0]=='#': continue
    if r[0]=='@': sc=r[1:];n=0;continue
    L.append((f"{sc}_{n:02d}",re.sub(r'\s*\{[^}]*\}','',r))); n+=1
def spoken(s):
    for a,b in [('1998','nineteen ninety-eight'),('2011','twenty eleven'),('2023','twenty twenty-three'),('apartment 3B','apartment three B'),('apartment 3E','apartment three E'),('Erdős','Airdish'),('Sidis','Sighdis')]: s=s.replace(a,b)
    return s
norm=lambda s:re.sub(r'[^a-z0-9 ]','',s.lower().replace('-',' ')).split()
def wer(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]/max(1,len(a))
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
m=ChatterboxTTS.from_pretrained("cpu"); w=WhisperModel("base.en",device="cpu",compute_type="int8",cpu_threads=2)
m.prepare_conditionals("pr_am_michael.wav",exaggeration=0.5)
os.makedirs("lines3",exist_ok=True)
for i,(id,t) in enumerate(L):
    if i%N!=W or os.path.exists(f"lines3/{id}.wav"): continue
    best=None
    for k in range(3):
        torch.manual_seed(1000+i*7+k); random.seed(i+k)
        a=m.generate(spoken(t),exaggeration=0.5,cfg_weight=0.5,temperature=0.7).squeeze().numpy()
        x=torch.nn.functional.interpolate(torch.tensor(a)[None,None],scale_factor=16000/m.sr,mode='linear')[0,0].numpy()
        ws=[z for s in w.transcribe(x,word_timestamps=True,condition_on_previous_text=False)[0] for z in s.words]
        h=" ".join(z.word.strip() for z in ws); e=wer(norm(spoken(t)),norm(h)); rate=len(t)/(len(a)/m.sr)
        sco=e+(0.3 if not 11<rate<21.5 else 0)
        if best is None or sco<best[0]: best=(sco,a,[[z.word.strip(),round(z.start,2),round(z.end,2)] for z in ws],h,rate)
        if sco<=0.12: break
    sf.write(f"lines3/{id}.wav",best[1],m.sr); json.dump({"id":id,"text":t,"wer":best[0],"heard":best[3],"words":best[2],"rate":best[4]},open(f"lines3/{id}.json","w"))
    print(id,round(best[0],2),round(best[4],1),k+1,"|",best[3],flush=True)
