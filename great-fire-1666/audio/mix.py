"""Voice + ducked music + SFX + ambience -> build/mix.wav (-15 LUFS, <= -1.2 dBTP)"""
import json,os,numpy as np,soundfile as sf,pyloudnorm as pyln
from scipy.signal import resample_poly,butter,sosfilt
from scipy.ndimage import maximum_filter1d,uniform_filter1d
H=os.path.dirname(os.path.abspath(__file__));B=H+'/../build';SR=48000
J=json.load(open(B+'/sfx.json'));TOT=J['total'];n=int(round(TOT*SR));LN={l['id']:l for s in J['scenes'] for l in s['lines']};ids=list(LN)
V=np.zeros(n)
for i,l in LN.items():
    x,_=sf.read(f'{B}/voice/{i}.wav');k=int(l['start']*SR);m=min(len(x),n-k);V[k:k+m]+=x[:m]
def db(v):return 10**(v/20)
FX=np.zeros((n,2));C={}
def load(q):
    if q not in C:C[q]=sf.read(f'{B}/sfx/{q}.wav')[0]
    return C[q]
r=np.random.default_rng(7);quiet={'drone':.8,'murmur':.6,'windlow':.7,'crowd':.75,'step':.55,'ding':.55,'pop':.6,'write':.5,'coin':.7}
last={}
for s in sorted(J['sfx'],key=lambda s:s['t']):
    x=load(s['n']);t=s['t'];k=int(t*SR)
    if k<0 or k>=n:continue
    p=r.uniform(-.25,.25);rep=.8 if t-last.get(s['n'],-99)<.5 else 1;last[s['n']]=t
    # slight pitch variation so repeats never sound identical
    if s['n'] not in('fanfare','warm','angel','bell','bellslow','clock1','piano'):
        q=int(r.integers(96,105));x=resample_poly(x,100,q)
    m=min(len(x),n-k);g=s['v']*quiet.get(s['n'],1)*rep*.62
    FX[k:k+m,0]+=x[:m]*g*np.sqrt((1-p)/2)*1.41;FX[k:k+m,1]+=x[:m]*g*np.sqrt((1+p)/2)*1.41
def bed(q,a,z,g,fi=.8,fo=.8):
    a=max(0,int((LN[a]['start']-.2)*SR));e=ids.index(z)+1;z=int((LN[ids[e]]['start']-.2)*SR) if e<len(ids) else n
    x=load(q);f=int(.5*SR);out=np.zeros((z-a+len(x),2));w=np.ones(len(x));w[:f]=np.sin(np.linspace(0,np.pi/2,f));w[-f:]=np.cos(np.linspace(0,np.pi/2,f));p=0
    for c,o in((0,0),(1,len(x)//3)):
        y=np.roll(x,o)*w;p=0
        while p<z-a:out[p:p+len(x),c]+=y;p+=len(x)-f
    out=out[:z-a];k=min(int(fi*SR),len(out)//2);out[:k]*=np.linspace(0,1,k)[:,None];k=min(int(fo*SR),len(out)//2);out[-k:]*=np.linspace(1,0,k)[:,None];FX[a:z]+=out*g
bed('firebed','window_00','window_03',.16);bed('firebed','window_06','window_11',.14);bed('firebed','mayor_00','mayor_04',.09);bed('firebed','thames_00','thames_04',.22,.8,.15)
bed('firebed','thames_06','thames_07',.08);bed('firebed','order_02','order_05',.14);bed('firebed','monday_00','monday_01',.18);bed('firebed','monday_06','monday_06',.2);bed('firebed','pauls_04','pauls_05',.32);bed('firebed','pauls_06','pauls_08',.07)
bed('firebed','tower_05','tower_07',.2,.8,.25);bed('firebed','tower_08','tower_09',.08);bed('wind','saturday_01','saturday_02',.10);bed('wind','tower_07','tower_07',.22,.3,.1);bed('windlow','count_00','count_03',.08);bed('birds','end_00','end_03',.05);bed('murmur','monday_03','monday_05',.05)
M,_=sf.read(B+'/music.wav');M=np.pad(M,((0,max(0,n-len(M))),(0,0)))[:n]
e=np.sqrt(uniform_filter1d(V**2,int(.05*SR)));act=(maximum_filter1d(e[::48],250)>.012).astype(float);act=uniform_filter1d(act,260);duck=np.interp(np.arange(n),np.arange(len(act))*48,act)
M*=(db(-3.5)*(1-duck)+db(-14.5)*duck)[:,None]
# carve a little room for speech
lo=sosfilt(butter(1,[1500,4500],'bandpass',fs=SR,output='sos'),M,axis=0);M-=lo*.35*duck[:,None]
FX*=(1-.32*duck)[:,None]
mt=pyln.Meter(SR);v=pyln.Meter(SR).integrated_loudness(V);V*=db(-16-v)
X=M+FX+V[:,None];g=db(-15-mt.integrated_loudness(X));X*=g
def lim(X,c):
    pk=np.abs(X).max(1);w=int(.004*SR);q=np.minimum(1,c/np.maximum(maximum_filter1d(pk,2*w+1),1e-9));q=-maximum_filter1d(-q,int(.03*SR));q=uniform_filter1d(q,2*w);return X*q[:,None]
X=lim(X,db(-1.8));sf.write(B+'/mix.wav',X.astype('float32'),SR,subtype='PCM_24')
sp=duck>.95;L=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
print('LUFS',round(mt.integrated_loudness(X),2),'peak dB',round(20*np.log10(np.abs(X).max()),2),'during speech: voice',round(L(V[sp]*g),1),'music',round(L(M[sp]*g),1),'fx',round(L(FX[sp]*g),1))
