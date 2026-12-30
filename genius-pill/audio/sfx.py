"""All sound effects, synthesised from scratch (numpy/scipy) or played on FluidR3 GM (MIT). Writes build/sfx/*.wav"""
import numpy as np, soundfile as sf, os, subprocess, mido, sys
from scipy.signal import butter, sosfilt, lfilter
SR=48000; OUT=os.path.join(os.path.dirname(__file__),'../build/sfx'); os.makedirs(OUT,exist_ok=True)
R=np.random.default_rng(1666)
T=lambda d:np.arange(int(d*SR))/SR
N=lambda d:R.standard_normal(int(d*SR))
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,min(hi,23000)],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def env(d,a=.005,r=None,p=1):
    t=T(d); r=r or d-a; return np.clip(t/a,0,1)*np.clip((d-t)/r,0,1)**p
ex=lambda d,k:np.exp(-T(d)*k)
def swp(d,f0,f1,k=1): u=(T(d)/d)**k; return np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**u)/SR)
def put(L,parts):
    o=np.zeros(int(L*SR))
    for t,x,g in parts:
        i=int(t*SR); n=min(len(x),len(o)-i)
        if n>0:o[i:i+n]+=x[:n]*g
    return o
def rev(x,t=1.2,wet=.25):
    h=N(t)*ex(t,6/t); h=lp(h,5000); h/=np.sqrt((h**2).sum()); y=np.convolve(np.pad(x,(0,len(h))),h)[:len(x)+len(h)] if len(x)*len(h)<2e9 else x
    from scipy.signal import fftconvolve
    y=fftconvolve(np.pad(x,(0,len(h))),h)[:len(x)+len(h)]; return np.pad(x,(0,len(h)))+wet*y
def filt_sweep(x,f0,f1,q=.5,shape=None):
    n=len(x);o=np.zeros(n);b=1024;w=np.hanning(b*2);p=np.pad(x,(b,b*2))
    for i in range(0,n+b,b):
        u=min(1,i/n);u=shape(u) if shape else u;f=f0*(f1/f0)**u
        s=np.fft.rfft(p[i:i+2*b]*w);fr=np.fft.rfftfreq(2*b,1/SR)+1;s*=np.exp(-(np.log(fr/f)/q)**2)
        y=np.fft.irfft(s);a=max(0,i-b);c=y[(b-i if i<b else 0):];m=min(len(c),n-a)
        if m>0:o[a:a+m]+=c[:m]
    return o
def midi(name,notes,prog,L,drum=False,vol=100):
    m=mido.MidiFile(ticks_per_beat=480);t=mido.MidiTrack();m.tracks.append(t);ch=9 if drum else 0
    t.append(mido.MetaMessage('set_tempo',tempo=500000));ev=[(0,0,mido.Message('program_change',channel=ch,program=prog)),(0,0,mido.Message('control_change',channel=ch,control=7,value=vol))]
    for s,d,p,v in notes: ev+= [(s,2,mido.Message('note_on',channel=ch,note=p,velocity=v)),(s+d,1,mido.Message('note_off',channel=ch,note=p,velocity=0))]
    ev.sort(key=lambda e:(e[0],e[1]));l=0
    for s,_,g in ev: k=int(s*960);g.time=k-l;l=k;t.append(g)
    f=f'/tmp/_{name}.mid';m.save(f);w=f'/tmp/_{name}.wav'
    subprocess.run(['fluidsynth','-ni','-q','-g','1.0','-r',str(SR),'-F',w,'/usr/share/sounds/sf2/FluidR3_GM.sf2',f],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x,_=sf.read(w);x=x.mean(1);x=np.pad(x,(0,max(0,int(L*SR)-len(x))))[:int(L*SR)];x[-2400:]*=np.linspace(1,0,2400);return x
S={}
thump=lambda f=80,d=.35,k=14:(swp(d,f*2,f*.6,.5)*ex(d,k)+lp(N(d),900)*ex(d,40)*.8)
S['thud']=thump()
S['stamp']=put(.5,[(0,thump(95,.4,18),1),(0,hp(lp(N(.08),4000),400)*ex(.08,60),1.2)])
wood=lambda f,d=.16:(np.sin(2*np.pi*f*T(d))+.5*np.sin(2*np.pi*f*2.76*T(d)))*ex(d,38)+bp(N(d),600,3000)*ex(d,90)*.7
S['knock']=put(.8,[(0,wood(230),1),(.17,wood(235),.85),(.34,wood(228),.95)])
S['hammer']=put(1.5,[(i*.36,wood(420,.12),.9) for i in range(4)])
S['step']=put(1.5,[(i*.3,lp(N(.09),1400-i%2*300)*ex(.09,45),1) for i in range(5)])
S['door']=put(1.3,[(0,filt_sweep(N(.4),300,700,.25)*env(.4,.1),.7),(.4,thump(70,.6,9),1.2),(.42,wood(140,.25),.8)])
S['slam']=put(.9,[(0,thump(75,.7,8),1.3),(0,bp(N(.2),200,2500)*ex(.2,25),1.1)])
S['pop']=swp(.09,280,900,.6)*env(.09,.004)
S['whoosh']=filt_sweep(N(.6),350,2600,.55,lambda u:np.sin(np.pi*u))*np.sin(np.pi*T(.6)/.6)**2
S['page']=filt_sweep(N(.42),1500,5200,.6)*np.sin(np.pi*T(.42)/.42)**1.5*(1+.6*np.sin(T(.42)*160))
S['cloth']=filt_sweep(N(.5),900,2400,.7)*np.sin(np.pi*T(.5)/.5)**2
S['book']=put(.5,[(0,lp(N(.2),1300)*ex(.2,28),1),(0,thump(110,.25,24),.8)])
def crackle(d,rate,lo=1200,hi=7000):
    o=np.zeros(int(d*SR))
    for _ in range(int(d*rate)):
        i=R.integers(0,len(o)-600);n=R.integers(60,500);o[i:i+n]+=R.standard_normal(n)*np.exp(-np.arange(n)/n*5)*R.random()**3*2.4
    return bp(o,lo,hi)
def roar(d): x=lp(N(d),420)*1.6+bp(N(d),300,1400)*.35; m=lp(N(d),5); m/=np.abs(m).max(); return x*(.7+.3*m)
S['fireup']=put(2.2,[(0,filt_sweep(N(1.),180,900,.7)*np.sin(np.pi*T(1.)/1.)**1.2,1.6),(.25,roar(1.9)*env(1.9,.2,1.5),.7),(.1,crackle(2.,45)*env(2.,.1,1.4),.9)])
S['firebed']=roar(12)*.55+crackle(12,26)*.8
S['sizzle']=hp(N(1.6),2800)*ex(1.6,2.4)*np.clip(T(1.6)/.02,0,1)*(1+.4*np.sin(T(1.6)*90*np.exp(-T(1.6))))
S['snuff']=put(.9,[(0,filt_sweep(N(.35),2500,500,.6)*env(.35,.03),1),(.22,hp(N(.6),3500)*ex(.6,7),.35)])
def drops(d,n):
    return put(d,[(R.random()*(d-.1),swp(.07,500+R.random()*700,1100+R.random()*900,.7)*env(.07,.004),.25+.4*R.random()) for _ in range(n)])
S['splash']=put(1.6,[(0,filt_sweep(N(.9),2400,700,.8)*ex(.9,5),1.2),(.05,drops(1.4,26),.8)])
S['water']=filt_sweep(N(3),700,900,.6)*(.5+.5*np.sin(T(3)*2.1)**2)*env(3,.6,1)*.8+drops(3,18)*.3
S['splat']=put(.5,[(0,lp(N(.2),900)*ex(.2,20),1),(.02,swp(.18,320,90)*env(.18),.7)])
S['wind']=filt_sweep(N(3.2),380,620,.35,lambda u:.5+.5*np.sin(u*9))*np.sin(np.pi*T(3.2)/3.2)**1.1
S['windlow']=filt_sweep(N(4.5),220,320,.4,lambda u:.5+.5*np.sin(u*8))*np.sin(np.pi*T(4.5)/4.5)
S['windstop']=filt_sweep(N(1.6),900,140,.4)*(1-T(1.6)/1.6)**1.5
S['lava']=lp(N(2.6),500)*(.6+.4*np.sin(T(2.6)*13)*np.sin(T(2.6)*5))*env(2.6,.4,1.2)+drops(2.6,14)[:int(2.6*SR)]*.15
def expl(d=3.2): return np.tanh(3*(lp(N(d),240)*ex(d,2.4)*2.4+lp(N(d),1400)*ex(d,7)*1.3+swp(d,95,26,.35)*ex(d,3)*1.2+put(d,[(.5+R.random()*1.8,thump(90+R.random()*90,.2,25),.12*R.random()) for _ in range(16)])))
S['explosion']=expl()
S['collapse']=np.tanh(1.6*put(2.4,[(0,lp(N(2.4),700)*ex(2.4,2.2),1.2)]+[(R.random()*1.3,wood(120+R.random()*260,.2),.8*R.random()) for _ in range(26)]))
S['crack']=put(.5,[(0,hp(N(.05),900)*ex(.05,60),1.3),(.05,wood(300,.2),.8)])
S['fuse']=hp(N(3.),3000)*(.7+.3*np.sign(np.sin(T(3.)*190)))*env(3.,.05,.2)*.7+crackle(3.,40)*.5
S['roll']=lp(N(1.8),260)*(.5+.5*np.sin(T(1.8)*26)**2)*env(1.8,.2,.4)*2
S['cart']=put(2.4,[(0,lp(N(2.4),500)*(.6+.4*np.sin(T(2.4)*17))*env(2.4,.4,.8),1)]+[(.1+i*.21,wood(700 if i%2 else 610,.06),.55) for i in range(10)])
S['dig']=put(.6,[(0,filt_sweep(N(.22),900,2600,.8)*env(.22,.02),1),(.28,lp(N(.25),900)*ex(.25,16),.8)])
S['scratch']=put(.5,[(0,filt_sweep(N(.14),700,3200,.3)*env(.14,.01),1),(.15,filt_sweep(N(.22),3200,500,.3)*env(.22,.01),1.1)])
S['scrape']=filt_sweep(N(.8),500,900,.25)*(.6+.4*np.sin(T(.8)*140))*env(.8,.1)
S['write']=put(1.2,[(i*.13+R.random()*.03,bp(N(.1),2600,7000)*env(.1,.02),.5+.4*R.random()) for i in range(8)])
S['eraser']=put(.9,[(i*.2,bp(N(.17),900,3600)*env(.17,.05),.8) for i in range(4)])
cr=lambda d,f:np.clip(np.sin(2*np.pi*f*T(d))*8,-1,1)
def creak(d=.9): f=90+60*np.sin(T(d)*4.2)+lp(N(d),12)*400; p=np.cumsum(f)/SR; x=(p%1<.12).astype(float)-.12; return bp(x,350,2200)*env(d,.1)*2
S['creak']=creak()
S['growl']=lp(np.sign(np.sin(2*np.pi*np.cumsum(70+12*np.sin(T(.9)*31))/SR)),500)*env(.9,.1)*.8
S['beep']=put(.9,[(i*.3,np.sign(np.sin(2*np.pi*1900*T(.16)))*env(.16,.004,.01),.35) for i in range(3)])
S['alarm']=put(1.6,[(i*.25,np.sign(np.sin(2*np.pi*1900*T(.14)))*env(.14,.004,.01),.35) for i in range(6)])
S['buzzer']=lp(np.sign(np.sin(2*np.pi*118*T(.6)))+np.sign(np.sin(2*np.pi*121*T(.6))),1800)*env(.6,.005,.05)*.5
S['powerdown']=np.sign(swp(.9,700,70))*env(.9,.01,.6)*.3
S['cricket']=put(2.4,[(j*.8+i*.045,np.sin(2*np.pi*4300*T(.03))*env(.03,.008),.4) for j in range(3) for i in range(5)])
S['vertigo']=(swp(1.6,900,260)+swp(1.6,915,264))*env(1.6,.2,.7)*(1+.3*np.sin(T(1.6)*40))*.4
S['moth']=bp(N(1.),200,1600)*(np.sin(T(1.)*200)>.2)*env(1.,.2,.5)
# voices: formant noise / glottal pulses
def voice(d,f0,f1,forms,br=.12,vib=0):
    f=f0*(f1/f0)**(T(d)/d)*(1+vib*np.sin(T(d)*34));p=np.cumsum(f)/SR%1;g=(p<.4)*np.sin(np.pi*p/.4)**2-.2;g=g+br*N(d)
    return sum(bp(g,a*.88,a*1.12,1)*w for a,w in forms)*2
AH=[(730,1),(1150,.6),(2500,.25)];OH=[(500,1),(850,.6),(2400,.15)];AA=[(650,1),(1700,.4),(2600,.3)]
S['gasp']=filt_sweep(N(.5),900,2300,.45)*np.sin(np.pi*T(.5)/.5)**1.3+bp(N(.5),2500,5000)*.15*env(.5,.2)
S['cough']=put(.9,[(0,voice(.18,190,120,AA,1.2)*ex(.18,14),1),(.32,voice(.2,180,110,AA,1.2)*ex(.2,13),.9)])
S['snore']=put(2.2,[(0,lp(np.sign(np.sin(2*np.pi*np.cumsum(34+4*np.sin(T(1.)*9))/SR)),700)*env(1.,.35,.3)*.5+bp(N(1.),300,1100)*env(1.,.4)*.5,1),(1.15,bp(N(.9),900,2600)*env(.9,.2)*.45,1)])
def crowd(d,n,fa,fb,forms,sy=(.12,.35),up=1):
    P=[]
    for _ in range(n):
        f=R.uniform(fa,fb);fm=[(a*R.uniform(.88,1.15),w) for a,w in forms]
        P.append((R.random()*(d-.45),voice(R.uniform(*sy),f,f*R.uniform(.8,1.25)*up,fm,.15)*env(1,.03)[:1].item() if 0 else voice(.3,f,f*R.uniform(.8,1.2)*up,fm,.15)*np.sin(np.pi*T(.3)/.3),R.uniform(.3,1)))
    return put(d,P)
S['murmur']=lp(crowd(3.,120,95,190,OH),1500)*env(3.,.5,1.)
S['crowd']=crowd(2.8,130,130,330,AH)*env(2.8,.2,1.)
S['crowdah']=sum(np.pad(voice(1.1,f,f*.72,AH,.1)*np.sin(np.pi*T(1.1)/1.1)**.7,(int(o*SR),int((.15-o)*SR)+1))[:int(1.24*SR)]*.4 for f,o in zip(R.uniform(120,290,14),R.uniform(0,.12,14)))
S['meow']=voice(.7,620,480,[(900,1),(1900,.7),(3000,.4)],.03)*np.sin(np.pi*T(.7)/.7)**.7
S['rooster']=put(1.9,[(0,voice(.16,520,700,AA,.05)*env(.16,.02),1),(.2,voice(.16,700,760,AA,.05)*env(.16,.02),1),(.4,voice(.2,720,900,AA,.05)*env(.2,.02),1),(.63,voice(.95,1000,560,AA,.05,.02)*env(.95,.04,.5),1.1)])
S['coo']=put(1.3,[(0,np.sin(2*np.pi*np.cumsum(430+30*np.sin(T(.3)*90))/SR)*env(.3,.05),.5),(.34,np.sin(2*np.pi*np.cumsum(500-60*T(.75)+36*np.sin(T(.75)*110))/SR)*env(.75,.08),.6)])
S['birds']=put(3.,[(i,sum([swp(.09,3000+R.random()*1400,2400+R.random()*2400)*env(.09,.01)]),.3*R.random()+.08) for i in np.sort(R.random(16))*2.8])
S['ship']=put(2.4,[(0,creak(1.),.7),(.9,creak(1.1),.6),(0,filt_sweep(N(2.4),500,700,.6)*env(2.4,.5,1.),.5)])
S['magic']=0;S['clang']=put(1.4,[(0,sum(np.sin(2*np.pi*f*T(1.4))*ex(1.4,k)*a for f,k,a in [(523,4,.7),(1130,5,.6),(1790,7,.5),(2830,9,.4),(4100,14,.3)]),.7),(0,hp(N(.05),2000)*ex(.05,70),.7)])
# instruments
S['ding']=midi('ding',[(0,.4,91,84)],9,1.3)
S['coin']=midi('coin',[(0,.06,95,95),(.07,.5,100,100)],9,1.0)+put(1.,[(0,sum(np.sin(2*np.pi*f*T(.5))*ex(.5,11) for f in (3900,5230,6800)),.05)])
S['bell']=midi('bell',[(0,2.5,60,112),(.7,2.5,55,104)],14,3.6)
S['bellslow']=midi('belll',[(0,3.6,43,118),(0,3.6,55,50)],14,4.)
S['fanfare']=midi('fan',[(0,.12,67,100),(.14,.12,67,100),(.28,.8,72,112),(.28,.8,76,105),(.28,.8,79,105)],56,1.7)
S['magic']=midi('magic',[(i*.045,.5,p,80) for i,p in enumerate([72,74,76,79,81,84,86,88,91,93,96])],46,1.6)
S['piano']=midi('piano',[(0,.9,p,118) for p in (36,37,41,43,48,49,54,59,61)]+[(.4,.8,p,90) for p in (30,31,42,44)],0,2.4)
S['drone']=midi('drone',[(0,2.6,38,95),(0,2.6,39,60),(.02,2.6,26,100)],43,3.2)
S['warm']=midi('warm',[(0,2.4,p,64) for p in (55,62,67,71)],49,3.4)
S['angel']=midi('angel',[(0,2.2,p,100) for p in (60,67,72,76)],52,3.0)+midi('angel2',[(i*.05,.7,p,60) for i,p in enumerate([84,88,91,96])],46,3.0)
S['clink']=midi('clink',[(0,.2,98,90),(.16,.4,101,80)],9,.8)
S['clock1']=midi('clock1',[(0,3.,50,115)],14,3.6)
def key(): return put(.07,[(0,bp(N(.03),1800,6000)*ex(.03,140),1),(.012,lp(N(.05),500)*ex(.05,70),.8)])
S['typewriter']=put(1.5,[(i*.125+R.random()*.04,key(),.7+.3*R.random()) for i in range(10)]+[(1.32,np.sin(2*np.pi*2350*T(.17))*ex(.17,16),.25)])
S['bark']=put(.75,[(0,voice(.13,420,260,AA,.7)*env(.13,.01,.07),1),(.3,voice(.15,460,250,AA,.7)*env(.15,.01,.08),1)])
def key(): return put(.07,[(0,bp(N(.03),1800,6000)*ex(.03,140),1),(.012,lp(N(.05),500)*ex(.05,70),.8)])
S['typewriter']=put(1.5,[(i*.125+R.random()*.04,key(),.7+.3*R.random()) for i in range(10)]+[(1.32,np.sin(2*np.pi*2350*T(.17))*ex(.17,16),.25)])
S['bark']=put(.75,[(0,voice(.13,420,260,AA,.7)*env(.13,.01,.07),1),(.3,voice(.15,460,250,AA,.7)*env(.15,.01,.08),1)])
if __name__=='__main__':
    LV={'firebed':.25}
    for k,x in S.items():
        x=np.nan_to_num(np.asarray(x,float));x=hp(x,28)
        n=240;x[:n]*=np.linspace(0,1,n) if abs(x[0])>.02 else 1;x[-480:]*=np.linspace(1,0,480)
        # loudness match on the loudest 200 ms, limited peak
        w=int(.2*SR);e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same').max() if len(x)<SR*1 else max((x[i:i+w]**2).mean() for i in range(0,len(x)-w+1,w//4)))
        x=x/e*.16;p=np.abs(x).max()
        if p>.9:x=np.tanh(x/p*1.6)/np.tanh(1.6)*.9
        sf.write(f'{OUT}/{k}.wav',x.astype('float32'),SR)
    import json
    need={s['n'] for s in json.load(open(os.path.join(os.path.dirname(__file__),'../build/sfx.json')))['sfx']}
    print(len(S),'missing:',need-set(S))
