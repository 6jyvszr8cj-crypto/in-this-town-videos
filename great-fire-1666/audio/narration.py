"""Trim + pause-edit + master each TTS line, align script words to audio. In: <lines dir> Out: build/voice/*.wav, build/narration.json"""
import sys,re,os,json,glob,difflib,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
D=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));B=H+'/../build';SR=48000;os.makedirs(B+'/voice',exist_ok=True)
hp=butter(2,75,'high',fs=SR,output='sos')
def peak(f,g,q):
    A=10**(g/40);w=2*np.pi*f/SR;a=np.sin(w)/2/q;c=np.cos(w);return np.array([[1+a*A,-2*c,1-a*A,1+a/A,-2*c,1-a/A]])/(1+a/A)
nw=lambda s:re.sub('[^a-z0-9]','',s.lower().replace('peeps','pepys').replace('bludworth','bloodworth').replace('farrener','farriner'))
out={};sc=None;miss=[]
for r in open(H+'/../src/script.txt'):
    r=r.strip()
    if not r or r[0]=='#':continue
    if r[0]=='@':sc=r[1:];n=0;continue
    id=f'{sc}_{n:02d}';n+=1
    if not os.path.exists(f'{D}/{id}.json'):miss.append(id);continue
    body=re.sub(r'\s*\{p:[\d.]+\}\s*$','',r);parts=re.split(r'\s*\{p:([\d.]+)\}\s*',body);text=' '.join(parts[::2]);words=text.split()
    j=json.load(open(f'{D}/{id}.json'));ext=0;x,s0=sf.read(f'{D}/{id}.wav');x=resample_poly(x,SR,s0)
    W=j['words']
    # script words -> whisper times
    a=[nw(w) for w in words];b=[nw(w[0]) for w in W];tm=[None]*len(a)
    for op,i1,i2,k1,k2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
        if op=='equal':
            for i in range(i2-i1):tm[i1+i]=W[k1+i][1:]
        elif i2>i1:
            s=W[k1][1] if k1<len(W) and k2>k1 else (W[k1-1][2] if k1 else 0);e=W[k2-1][2] if k2>k1 else s+.05
            L=[len(w)+1 for w in a[i1:i2]];t=0
            for i,l in enumerate(L):tm[i1+i]=[s+(e-s)*t/sum(L),s+(e-s)*(t+l)/sum(L)];t+=l
    # trim
    h=480;en=np.sqrt(np.convolve(x**2,np.ones(h)/h,'same'));th=en.max()*.02;ix=np.where(en>th)[0];i0=max(0,ix[0]-int(.03*SR));i1=min(len(x),ix[-1]+int(.07*SR))
    # drop trailing junk (breath/noise) long after the last word
    lw=int((tm[-1][1]+.35)*SR)
    ext=0
    if i1>lw>i0:
        # word end times run early now and then: keep the tail while it is still speech (ext does not move the timeline)
        q=int(.03*SR);z=lw;last=lw
        while z<i1 and z-last<int(.12*SR):
            if np.sqrt((x[z:z+q]**2).mean())>.15*np.sqrt((x**2).mean()):last=z+q
            z+=q
        if last>lw:ext=min(i1,last+int(.06*SR))-lw
        i1=lw+ext
    # level each line, gentle compression, eq
    x=sosfilt(hp,x);x=sosfilt(peak(180,-1.5,.9),x);x=sosfilt(peak(3400,2.2,.8),x);x=sosfilt(peak(7200,-1.5,1.5),x)
    v=en[(en>en.max()*.1)];g=.105/np.sqrt((v**2).mean());x=x*g
    e2=np.sqrt(np.convolve(x**2,np.ones(1440)/1440,'same'))+1e-6;x*=np.minimum(1,(e2/.11)**(-.35))
    cuts=[];k=0
    for q in range(1,len(parts),2):
        k+=len(parts[q-1].split());c0,c1=tm[k-1][1],tm[k][0];a0=int(max(0,c0-.08)*SR);a1=int((max(c1,c0+.02)+.08)*SR);c=a0+int(np.argmin(en[a0:a1]));cuts.append((c,float(parts[q]),k))
    y=[];p=i0;sh=[0]*len(tm);add=0
    def fade(s):
        s=s.copy();m=min(len(s)//2,240);s[:m]*=np.linspace(0,1,m);s[-m:]*=np.linspace(1,0,m);return s
    for c,d,k in cuts:
        y+=[fade(x[p:c]),np.zeros(int(d*SR))];p=c;add+=d
        for i in range(k,len(tm)):sh[i]=add
    if ext:print(id,'tail +%.2fs'%(ext/SR))
    y.append(fade(x[p:i1]));y=np.concatenate(y)
    out[id]={'dur':round((len(y)-ext)/SR,3),'words':[[w,round(max(0,t[0]-i0/SR+s),3),round(t[1]-i0/SR+s,3)] for w,t,s in zip(words,tm,sh)]}
    sf.write(f'{B}/voice/{id}.wav',y.astype('float32'),SR)
json.dump(out,open(B+'/narration.json','w'));print(len(out),'lines, missing',len(miss),'speech s',round(sum(v['dur'] for v in out.values()),1))
