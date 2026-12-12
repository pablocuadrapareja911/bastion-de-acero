"""Build a deterministic, speech-free effects supplement. Requires numpy, scipy, ffmpeg."""
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[1] / 'src'
RATE = 32000
rng = np.random.default_rng(4302)

def timeline(seconds):
    return np.arange(round(RATE*seconds))/RATE

def noise(t, lo, hi):
    raw = rng.standard_normal(len(t))
    y = sosfilt(butter(2, [lo, hi], fs=RATE, btype='bandpass', output='sos'), raw)
    return y/(np.std(y) or 1)

def tail(t, decay, attack=.002):
    return np.exp(-t/decay)*np.minimum(1,t/attack)

def tone(t, high, low, drop=.10):
    phase = 2*np.pi*(low*t+(high-low)*drop*(1-np.exp(-t/drop)))
    return np.sin(phase)

def layer(dst, at, sound):
    start=round(at*RATE)
    size=min(len(sound),len(dst)-start)
    if size>0:
        dst[start:start+size]+=sound[:size]

def crack(seconds, sharp, weight):
    t=timeline(seconds)
    return (sharp*.52*noise(t,900,6800)*tail(t,.015)+weight*.48*tone(t,205,77,.024)*tail(t,.057)
            +.10*noise(t,150,2500)*tail(t,.098))

def explosion(seconds, strength):
    t=timeline(seconds)
    y=(.14*noise(t,1450,5700)*tail(t,.020)+.35*noise(t,110,1200)*tail(t,.095)
       +strength*.43*tone(t,150,56,.078)*tail(t,.16)+.16*noise(t,55,330)*tail(t,.31))
    for at in [.082,.156,.284,.415,.594]:
        tick=timeline(.16)
        layer(y,at,(.055*noise(tick,340,3100)+.055*tone(tick,810,280,.03))*tail(tick,.036))
    return y

def metal(seconds, high, low):
    t=timeline(seconds)
    return (.31*noise(t,900,5800)*tail(t,.018)+.53*tone(t,high,low,.035)*tail(t,.065)
            +.15*tone(t,high*1.74,low*1.4,.027)*tail(t,.048))

clips={}
for i in range(1,4):
    clips[f'gun{i}']=crack(.25,i*.1+.75,1)
    clips[f'rifle{i}']=crack(.25,1.17+i*.09,.72)
    burst=np.zeros(len(timeline(.40)))
    for beat in [0,.057+i*.006,.121+i*.008]:
        layer(burst,beat,.83*crack(.23,1.04,.88))
    clips[f'auto{i}']=burst
    mortar=np.zeros(len(timeline(.94)))
    layer(mortar,0,.56*crack(.32,.55,1.45))
    t=timeline(.145)
    layer(mortar,.049,.115*tone(t,1330,510,.085)*np.sin(np.pi*t/.145)**2)
    layer(mortar,.138+i*.008,.9*explosion(.76,1.08))
    clips[f'mortar{i}']=mortar
    t=timeline(.92)
    rocket=np.zeros(len(t)); flight=timeline(.153)
    layer(rocket,0,(.26*noise(flight,340,2300)+.17*tone(flight,288,1220,.040))*tail(flight,.052))
    layer(rocket,.105+i*.013,explosion(.75,1.17))
    clips[f'rocket{i}']=rocket
    tank=np.zeros(len(timeline(.68)))
    layer(tank,0,crack(.30,.92,1.9));layer(tank,.095,.57*explosion(.58,1.12));layer(tank,.205,.20*metal(.22,675,300))
    clips[f'tankGun{i}']=tank
    clips[f'ricochet{i}']=metal(.24,1680+i*195,601+i*60)
    clips[f'airHit{i}']=metal(.19,2490+i*136,1430+i*125)
for name,seconds,power in [('comet',1.26,1.54),('demolition',1.05,1.48),('tacticMortar',1.02,1.24),('crush',.60,1.01)]:
    y=explosion(seconds,power)
    if name=='comet':
        t=timeline(.28)
        flyby=(.20*tone(t,1570,207,.11)+.13*noise(t,320,2350))*np.sin(np.pi*t/.28)**2
        late=np.zeros_like(y);layer(late,0,flyby);layer(late,.165,y);y=late
    if name=='demolition':
        layer(y,.127,.46*explosion(.70,.91))
        layer(y,.231,.32*explosion(.69,.83))
    if name=='crush':layer(y,.038,.34*metal(.29,645,205))
    clips[name]=y
tracks=timeline(4)
# Periodic motor oscillators and wrapped pulses keep the loop transition clean.
engine=.18*np.sin(2*np.pi*58*tracks+.28*np.sin(2*np.pi*3*tracks))+.09*np.sin(2*np.pi*114*tracks)+.04*np.sin(2*np.pi*178*tracks)
track_noise=noise(tracks,75,470)
track_noise=(np.roll(track_noise,-640)*np.clip((tracks-.10)*2,0,1)+track_noise*np.clip(1-(tracks-.10)*2,0,1))
ramp=np.clip(np.minimum(tracks,4-tracks)/.10,0,1)
loop=engine+(.09+.12*(.5+.5*np.sin(2*np.pi*8*tracks))**3)*track_noise*ramp
for i in range(32):
    tick=timeline(.082)
    layer(loop,.047+i*.125,.28*metal(.082,520+(i%4)*80,210)*(.68+i%3*.12))
clips['tracks']=loop

# A separate supplement preserves the pre-existing bank byte-for-byte and its cue offsets.
chunks=[]; marks={};position=0
for name,y in clips.items():
    if name!='tracks':
        edge=min(round(RATE*.011),len(y)//3)
        y[:edge]*=np.linspace(0,1,edge);y[-edge:]*=np.linspace(1,0,edge)
    y=np.tanh(y*1.10)
    y*=.85/max(np.max(np.abs(y)),.78)
    gap=np.zeros(round(RATE*.055))
    chunks.extend([gap,y]);position+=len(gap)
    marks[name]=[position/RATE,len(y)/RATE]
    position+=len(y)
chunks.append(np.zeros(round(RATE*.07)))
raw=np.round(np.concatenate(chunks)*32767).astype('<i2')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','80k',str(ROOT/'audio'/'battle-bank.mp3')],input=raw.tobytes(),check=True)
(ROOT/'battle-palette.mjs').write_text('export const battleMarks=Object.freeze('+json.dumps(marks,separators=(',',':'))+');\n')
