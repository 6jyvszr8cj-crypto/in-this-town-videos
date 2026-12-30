"""Original score. Two 8-bar themes ("One Square at a Time" A/B) re-orchestrated per story beat; rendered with FluidR3 GM (MIT).
Reads line times from build/sfx.json, writes build/music.wav"""
import json,os,random,subprocess,mido,numpy as np,soundfile as sf
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../build');SR=48000
J=json.load(open(f'{B}/sfx.json'));TOT=J['total'];LN={l['id']:l for s in J['scenes'] for l in s['lines']};FIRST={s['id']:s['lines'][0]['id'] for s in J['scenes']}
MAJ=[0,2,4,5,7,9,11];MIN=[0,2,3,5,7,8,10]
A4=[[(0,1),(4,1),(2,1),(4,1),(5,2),(4,2)],[(3,1),(5,1),(4,1),(3,1),(1,4)],[(2,1),(4,1),(3,1),(1,1),(0,2),(-2,2)],[(1,2),(2,1),(3,1),(4,4)],[(0,1),(4,1),(2,1),(4,1),(7,2),(5,2)],[(5,1),(7,1),(5,1),(4,1),(3,4)],[(4,1),(6,1),(5,1),(3,1),(1,2),(2,2)],[(0,6),(None,2)]]
CA=[0,1,5,4,0,3,4,0]
B4=[[(4,3),(5,1),(4,2),(2,2)],[(3,3),(4,1),(3,2),(0,2)],[(5,3),(4,1),(2,2),(0,2)],[(1,4),(4,4)],[(4,3),(5,1),(7,2),(9,2)],[(8,2),(7,1),(5,1),(3,4)],[(4,1),(3,1),(1,1),(3,1),(2,2),(1,2)],[(0,6),(None,2)]]
CB=[0,3,5,4,0,3,4,0]
A3=[[(0,2),(2,1),(4,3)],[(5,2),(4,1),(3,3)],[(4,2),(3,1),(2,3)],[(1,4),(None,2)],[(0,2),(2,1),(4,3)],[(7,2),(5,1),(4,3)],[(3,1),(2,1),(1,2),(-1,2)],[(0,4),(None,2)]]
B3=[[(0,2),(2,2),(4,2)],[(5,4),(3,2)],[(4,1),(3,1),(2,2),(0,2)],[(1,4),(-1,2)],[(0,2),(2,2),(4,2)],[(7,4),(5,2)],[(4,2),(3,1),(2,1),(1,2)],[(0,6)]]
class Trk:
    def __init__(s):s.ev=[];s.ch={}
    def note(s,prog,t,d,p,v,vol=100,pan=64,drum=0):
        k=(prog,pan) if not drum else 'd'
        if k not in s.ch:
            c=9 if drum else [c for c in range(16) if c!=9][len([x for x in s.ch if x!='d'])]
            s.ch[k]=c;
            if not drum:s.ev+=[(0,0,mido.Message('program_change',channel=c,program=prog)),(0,0,mido.Message('control_change',channel=c,control=10,value=pan))]
            s.ev+=[(0,0,mido.Message('control_change',channel=c,control=7,value=vol)),(0,0,mido.Message('control_change',channel=c,control=91,value=55))]
        c=s.ch[k];t=max(0,t+random.gauss(0,.006));v=int(max(12,min(120,v+random.gauss(0,4))))
        s.ev+=[(t,2,mido.Message('note_on',channel=c,note=int(p),velocity=v)),(t+max(.05,d),1,mido.Message('note_off',channel=c,note=int(p),velocity=0))]
    def render(s,L,name):
        m=mido.MidiFile(ticks_per_beat=480);t=mido.MidiTrack();m.tracks.append(t);t.append(mido.MetaMessage('set_tempo',tempo=500000));l=0
        for T,_,g in sorted(s.ev,key=lambda e:(e[0],e[1])):k=int(T*960);g.time=k-l;l=k;t.append(g)
        m.save(f'{B}/mid/{name}.mid');w=f'/tmp/m_{name}.wav'
        subprocess.run(['fluidsynth','-ni','-q','-g','0.6','-R','1','-C','0','-r',str(SR),'-F',w,'/usr/share/sounds/sf2/FluidR3_GM.sf2',f'{B}/mid/{name}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        x,_=sf.read(w);os.remove(w);return x
#            root mode bpm meter layers  melody-instrument  dB
ST={
'mystery':(50,MIN,100,4,['pizz','harpsi','bell'],(71,1),0),'sneak':(48,MIN,104,4,['pizz','block','bassn'],(70,0),0),
'light':(55,MAJ,108,4,['pizz','block'],(71,1),0),'march':(50,MIN,112,4,['oom','snare'],(70,1),0),
'baroque':(55,MAJ,138,3,['harpsi3','cel3'],(73,1),-1),'comic3':(53,MAJ,132,3,['oom3','pizz3'],(70,0),0),
'jig':(55,MAJ,126,4,['gtr','tamb','bass'],(74,1),-1),'tense':(50,MIN,84,4,['drone','trem','pulse'],None,-1),
'triumph':(50,MAJ,120,4,['gtr','oom','snare','pad'],(56,0),-1),'lull':(53,MAJ,76,3,['box3','padlo'],(10,1),0),
'urgent':(50,MIN,136,4,['ost','timp','pizzoff'],(68,1),-2),'chase':(52,MIN,152,4,['ost','snare','oom'],(71,1),-2),
'cello':(50,MIN,66,4,['padlo','arpslow'],(42,0),0),'warm':(53,MAJ,76,4,['harp','padlo'],(68,1),0),
'epic':(45,MIN,92,4,['pad','timp','choir','ost'],(60,0),-1),'reflect':(48,MAJ,84,4,['harp','pizz'],(71,1),0),
'theme':(53,MAJ,84,4,['harp','pad','cel','padlo'],(73,1),1),'windy':(50,MIN,100,4,['trem','drone','timp'],None,0),
'genius':(50,MIN,112,4,['beat','sbass','epi','mar'],(11,1),-1),'lofi':(53,MAJ,84,4,['beatlo','ebass','epi'],(11,1),0),
'spy':(48,MIN,120,4,['walk','brush','epi','pizzoff'],(59,0),-1),'electro':(45,MIN,126,4,['kick4','sbass','saw','padlo'],(80,1),-2),
'glow':(53,MAJ,72,4,['box4','padlo','harp'],(73,1),0),'piano':(53,MAJ,66,4,['arpslow','padlo'],(0,1),0),
'dark':(45,MIN,60,4,['drone','padlo'],None,0)}
CUES=[(f'{a}_{b:02d}',c) for a,b,c in [('hook',0,'mystery'),('hook',5,'sil'),('before',0,'lofi'),('before',5,'sil'),('before',6,'lull'),('pill',0,'sneak'),('pill',3,'light'),('pill',6,'sil'),('pill',7,'tense'),
('on',0,'genius'),('on',5,'comic3'),('on',7,'light'),('myth',0,'reflect'),('myth',1,'sil'),('myth',2,'lofi'),('myth',4,'sneak'),('myth',7,'genius'),
('learn',0,'jig'),('learn',2,'genius'),('learn',5,'sil'),('learn',6,'piano'),('learn',8,'dark'),('casino',0,'spy'),('casino',7,'sil'),('casino',8,'triumph'),
('market',0,'electro'),('market',3,'tense'),('market',4,'baroque'),('market',6,'sil'),('market',7,'epic'),('market',8,'electro'),('market',10,'dark'),
('forget',0,'tense'),('forget',1,'sil'),('forget',2,'mystery'),('forget',5,'comic3'),('forget',8,'piano'),('forget',11,'sil'),
('famous',0,'light'),('famous',2,'triumph'),('famous',4,'reflect'),('famous',5,'sil'),('famous',6,'march'),('famous',8,'cello'),
('leash',0,'dark'),('leash',2,'sneak'),('leash',4,'comic3'),('leash',6,'tense'),('leash',8,'mystery'),('leash',11,'dark'),
('letter',0,'mystery'),('letter',2,'sil'),('letter',4,'dark'),('letter',5,'piano'),('letter',9,'sil'),('letter',11,'cello'),
('coats',0,'spy'),('coats',4,'tense'),('coats',6,'dark'),('walter',0,'piano'),('walter',5,'sil'),('walter',7,'glow'),('walter',9,'lofi'),('walter',12,'sil'),('walter',13,'warm'),
('answer',0,'light'),('answer',1,'lofi'),('answer',3,'sil'),('answer',4,'baroque'),('answer',6,'reflect'),('answer',8,'lofi'),('answer',10,'warm'),
('end',0,'lofi'),('end',2,'lull'),('end',6,'sil'),('end',7,'glow'),('end',9,'sneak'),('end',10,'sil'),('end',11,'theme')]]
def build(style,L,idx,last):
    root,sc,bpm,mt,lay,mel,db=ST[style];bar=mt*60/bpm;n=max(1,round((L-.4)/bar));bar=(L-.4)/n if n>2 else bar;q=bar/mt;e=q/2;T=Trk()
    P=lambda d,o=0:root+12*o+sc[d%7]+12*(d//7)
    TA,TB=(A3,B3) if mt==3 else (A4,B4)
    form='AXBX' if style in('jig','theme','baroque','triumph') else 'XAXB';off=idx*2 if n>12 else 0
    for b in range(n):
        t=b*bar;s=form[(b//8)%4];k=b%8;c=(CB if s=='B' else CA)[k];fin=b==n-1 and n>1
        if fin:c=0
        tri=[c,c+2,c+4];p3=lambda d,o=0:P(d,o)+(1 if sc is MIN and d%7==6 and c==4 else 0)
        lift=(4 if b>=n//2 else 0)
        for y in lay:
            if b<1 and y in('snare','tamb','block','harpsi') and n>4: continue
            if (b//4)%4==3 and y in('snare','block','timp') and k<6: continue
            if y in('pizz','pizz3'):
                if y=='pizz3':
                    T.note(45,t+q,.2,p3(tri[1],1),52,88,75);T.note(45,t+2*q,.2,p3(tri[2],1),48,88,75)
                else:
                    T.note(45,t,.3,p3(c,-1),74,96,60);T.note(45,t+2*q,.3,p3(c+4,-1) if not fin else P(0,-1),64,96,60)
                    if not fin:
                        for o in(1,3):
                            for d in tri[1:]:T.note(45,t+o*q,.2,p3(d,0),50+lift,96,78)
                        if k%4==3:T.note(45,t+3.5*q,.2,p3(c+6,0),50,96,78)
            elif y=='pizzoff' and not fin:
                for o in range(4):T.note(45,t+(o+.5)*q,.15,p3(tri[o%3],1),56,86,84)
            elif y=='harpsi' and not fin:
                for i,d in enumerate([0,2,4,2,7,4,2,4]):T.note(6,t+i*e,e*.9,p3(c+d,0),42+(8 if i==0 else 0),62,44)
            elif y=='harpsi3':
                for i,d in enumerate([0,2,4,7,4,2] if not fin else [0]):T.note(6,t+i*e,e*.95 if not fin else bar,p3(c+d,0),54,74,46)
                T.note(6,t,q,p3(c,-1),60,74,46)
            elif y=='cel3':T.note(42,t,q*2.6,p3(c,-1),58,70,56)
            elif y=='bell' and k%4==0:T.note(9,t,1,P(4,2),34,60,90)
            elif y=='block' and not fin:
                for i,(o,nn) in enumerate([(0,77),(1.5,76),(2,77),(3,76)]):T.note(0,t+o*q,.1,nn,38+6*(i==0),70,64,1)
            elif y=='bassn':T.note(70,t,q*.6,p3(c,-1),58,80,52);T.note(70,t+2*q,q*.5,p3(c+4,-2),52,80,52) if not fin else 0
            elif y=='oom':
                T.note(58,t,q*.5,p3(c,-1),64,72,50)
                if not fin:
                    T.note(58,t+2*q,q*.5,p3(c+4,-2),58,72,50)
                    for o in(1,3):
                        for d in tri:T.note(45,t+o*q,.2,p3(d,0),54,92,74)
            elif y=='oom3':
                T.note(70,t,q*.6,p3(c,-1),64,86,50)
                if not fin:
                    for o in(1,2):
                        for d in tri[1:]:T.note(6,t+o*q,q*.4,p3(d,0),42,60,76)
            elif y=='snare' and not fin:
                for o,v in[(0,46),(1,36),(1.5,30),(2,44),(3,36),(3.25,26),(3.5,32)]:T.note(0,t+o*q,.1,38,v,58,64,1)
            elif y=='tamb' and not fin:
                for o in range(8):T.note(0,t+o*e,.1,54,24+16*(o%4==2),52,64,1)
            elif y=='gtr':
                for o,v in[(0,58),(1,44),(1.5,38),(2,54),(3,44),(3.5,38)][:1 if fin else 6]:
                    for j,d in enumerate([c,c+2,c+4,c+7]):T.note(24,t+o*q+j*.008,q*.7,p3(d,0),v,78,40)
            elif y=='bass':T.note(32,t,q*1.4,p3(c,-1),66,84);T.note(32,t+2*q,q*1.2,p3(c+4,-2),58,84)
            elif y=='drone':
                if b%2==0:T.note(43,t,bar*2,P(0,-1),66,92);T.note(48,t,bar*2,P(0 if b%4==0 else 5,0),34,64)
            elif y=='trem':
                for d in ([0,2] if b%4<2 else [5,7]):T.note(44,t,bar*1.02,P(d,1),40+lift*2+int(10*b/n),68)
            elif y=='pulse' and not fin:
                for o in(0,.5,2,2.5):T.note(45,t+o*q,.15,P(0,-1),48+lift*2,84)
            elif y=='ost':
                for i in range(1 if fin else 8):T.note(48,t+i*e,e*.55,p3([c,c,c+4,c,c+2,c,c+4,c+2][i],0),(64 if i%4==0 else 48),80,44)
                T.note(43,t,q*(1.5 if not fin else 3),p3(c,-1),64,84,60)
            elif y=='timp' and k%2==0:T.note(47,t,1,P(0,-1),66,80);(T.note(47,t+3*q,.4,P(4,-2),46,80),T.note(47,t+3.5*q,.4,P(4,-2),52,80)) if not fin else 0
            elif y in('pad','padlo'):
                for d in tri:T.note(48 if y=='pad' else 49,t,bar*1.05,p3(d,0),42+lift,72 if y=='pad' else 58,64)
                if y=='padlo':T.note(42,t,bar*1.02,p3(c,-1),46,70,54)
            elif y in('beat','beatlo') and not fin:
                sw=.12 if y=='beatlo' else 0
                for o,nn,v in[(0,36,84),(1,40,62),(2.5,36,72),(3,40,66)]+([(1.75,36,54)] if k%2 else []):T.note(0,t+o*q,.1,nn,v-(14 if y=='beatlo' else 0),66,64,1)
                for o in range(8):T.note(0,t+(o*.5+(sw if o%2 else 0))*q,.1,42 if o!=7 else 46,(40 if o%2==0 else 28),52,64,1)
            elif y=='kick4' and not fin:
                for o in range(4):T.note(0,t+o*q,.1,36,86,72,64,1);T.note(0,t+(o+.5)*q,.1,46,34,50,64,1)
                T.note(0,t+q,.1,39,58,56,64,1);T.note(0,t+3*q,.1,39,60,56,64,1)
            elif y=='sbass':
                for o,l in([(0,.7),(.75,.4),(1.5,.6),(2.5,.4),(3,.6)] if not fin else [(0,3)]):T.note(38,t+o*q,q*l,p3(c,-1),66,74,64)
            elif y=='ebass':
                T.note(33,t,q*1.6,p3(c,-1),66,84,60)
                if not fin:T.note(33,t+2.5*q,q*1.2,p3(c+(4 if k%2 else 0),-1),56,84,60)
            elif y=='walk':
                for o in range(1 if fin else 4):T.note(32,t+o*q,q*.85,p3([c,c+2,c+4,c+5][o] if k%2==0 else [c+7,c+5,c+4,c+2][o],-1),68,90,60)
            elif y=='brush' and not fin:
                for o,v in[(0,42),(1,54),(1.67,30),(2,42),(3,54),(3.67,32)]:T.note(0,t+o*q,.1,51,v,46,64,1)
                T.note(0,t+q,.1,37,40,56,64,1);T.note(0,t+3*q,.1,37,42,56,64,1)
            elif y=='epi':
                for o,l in([(0,1.4),(2.5,1.2)] if not fin else [(0,4)]):
                    for d in [c,c+2,c+4,c+6][:4 if not fin else 3]:T.note(4,t+o*q,q*l,p3(d,0),46,76,76)
            elif y=='mar' and not fin:
                for i,d in enumerate([0,4,2,7,4,2,4,9]):T.note(12,t+i*e,.25,p3(c+d,1),40+(10 if i%4==0 else 0),64,40)
            elif y=='saw':
                for i,d in enumerate([0,7,4,7,2,7,4,9] if not fin else [0]):T.note(81,t+i*e,e*.5,p3(c+d,0),38+(8 if i%4==0 else 0)+lift,50,84)
            elif y=='box4':
                for i,d in enumerate([0,4,2,7,4,9,7,4] if not fin else [0,2,4,7]):T.note(10,t+i*(e if not fin else .1),e*2,p3(c+d,1),38,74,60)
            elif y=='cel':T.note(42,t,bar,p3(c,-1),58,78,54)
            elif y=='choir':
                for d in tri:T.note(52,t,bar*1.03,p3(d,1),44,64)
            elif y=='harp':
                for i,d in enumerate([0,2,4,7,9,7,4,2] if not fin else [0,2,4,7,9]):T.note(46,t+i*(e if not fin else .09),e*2,p3(c+d,0),46+(8 if i==0 else 0),88,48)
            elif y=='arpslow':
                for i,d in enumerate([0,4,7,4]):T.note(0,t+i*q,q*2,p3(c+d,0),36,74,70)
            elif y=='box3':
                for i,d in enumerate([0,4,2,7,4,2]):T.note(10,t+i*e,e*2,p3(c+d,1),38,74,64)
        if mel and s!='X' and n>4 and not fin or (mel and style in('theme','triumph') and s!='X'):
            o=0
            for d,l in (TA if s=='A' else TB)[k]:
                if d is not None:
                    T.note(mel[0],t+o*e,l*e*.92,p3(d,mel[1]),58,82,72)
                    if style=='theme':T.note(48,t+o*e,l*e*.98,p3(d,1),44,72,60)
                o+=l
    return T.render(L,f'{idx:02d}_{style}'),db
if __name__=='__main__':
    os.makedirs(f'{B}/mid',exist_ok=True);random.seed(312);out=np.zeros((int((TOT+2)*SR),2))
    st=[]
    for i,(l,_) in enumerate(CUES): st.append(0 if i==0 else LN[l]['start']-(.30 if l in FIRST.values() else .12))
    for i,(l,s) in enumerate(CUES):
        a=st[i];z=st[i+1] if i+1<len(CUES) else TOT
        if s=='sil':continue
        x,db=build(s,z-a,i,i+1==len(CUES));nxt=CUES[i+1][1] if i+1<len(CUES) else ''
        rms=np.sqrt((x**2).mean());x=x*(10**(-23/20)/max(rms,1e-5))*10**(db/20)
        tail=.35 if nxt=='sil' else .9;m=min(len(x),int((z-a+tail)*SR));x=x[:m].copy()
        f=int((tail+(.05 if nxt=='sil' else .2))*SR) if i+1<len(CUES) else int(2.2*SR);f=min(f,m);x[-f:]*=np.linspace(1,0,f)[:,None]**1.5
        g=int(.02*SR);x[:g]*=np.linspace(0,1,g)[:,None]
        k=int(a*SR);m=min(m,len(out)-k);out[k:k+m]+=x[:m]
    out=out[:int(TOT*SR)];sf.write(f'{B}/music.wav',np.clip(out,-1,1).astype('float32'),SR);print('music',len(out)/SR,'peak',np.abs(out).max())
