"""Build original Bastión effects with period cinema styling. No recordings or network assets.
Run with Python 3, numpy, scipy and ffmpeg from any directory.
"""
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

SRC = Path(__file__).resolve().parents[1] / 'src'
RATE = 32000
rng = np.random.default_rng(1943031)

def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE

def band(t, lo, hi):
    y = sosfilt(butter(2, (lo, hi), 'bandpass', fs=RATE, output='sos'), rng.standard_normal(len(t)))
    return y / max(.001, np.std(y))

def curve(t, fall, attack=.0024):
    return np.minimum(1, t / attack) * np.exp(-t / fall)

def sweep(t, start, stop, time_constant):
    return np.sin(2*np.pi*(stop*t + (start-stop)*time_constant*(-np.expm1(-t/time_constant))))

def add(dst, onset, signal):
    a = round(onset * RATE)
    n = min(len(dst)-a, len(signal))
    if n > 0:
        dst[a:a+n] += signal[:n]

def pop(t, body, air):
    return body * sweep(t, 370, 123, .020) * curve(t,.042) + air * band(t,760,6800) * curve(t,.013)

def ring(t, root, decay):
    return (.65*sweep(t,root,root*.82,.012) + .21*sweep(t,root*1.61,root*1.57,.020) + .14*sweep(t,root*2.56,root*2.3,.028))*curve(t,decay)

def rumble(t, low, sharp):
    return (low*(.59*sweep(t,183,63,.051)+.26*band(t,75,270))*curve(t,.126) +
            sharp * (.32*band(t,260,1500)*curve(t,.092)+.16*band(t,1200,4800)*curve(t,.021)))

def report(t, weight, snap, bass=105):
    return (weight*(.60*sweep(t,bass*1.54,bass,.018)+.32*band(t,94,380))*curve(t,.038,.0018)
            +snap*(.72*band(t,1050,5100)+.28*band(t,410,950))*curve(t,.011,.0014))

def mechanism(t, grit, decay=.014):
    return (grit*band(t,760,3350)+.13*ring(t,591,.018))*curve(t,decay,.0024)

def field_tail(y, v, volume):
    # Two damped reflections, not a large reverberant or futuristic tail.
    t=time(.12)
    for j, atk in enumerate((.041+.004*v,.087+.007*v)):
        add(y,atk,volume*(.59**j)*band(t,270-j*58,1360-j*238)*curve(t,.027+j*.011,.006))
    return y

clips = {}
for v in range(1, 4):
    for key, secs, body, crack, bass in [('infantry',.17,.34,.51,125),('guard',.19,.53,.54,118),('rifle',.22,.61,.56,111)]:
        t=time(secs)
        y=field_tail(report(t,body,crack,bass+3*v),v,.08 if key=='infantry' else .13)
        bite=time(.07)
        add(y,.059+.006*v,mechanism(bite,.145 if key=='rifle' else .084))
        clips[f'{key}{v}']=y
    x=np.zeros(len(time(.32))); shot=time(.14)
    for k, at in enumerate((0,.052+.001*v,.108+.002*v)):
        add(x,at,report(shot,.45,.46,116+v*4)*(.94**k))
    clips[f'auto{v}']=field_tail(x,v,.092)

    t=time(.24)
    # Short pressure puff and rough propellant noise. Any whistle is breathy and subtle.
    y=report(t,.40,.35,108)+.39*band(t,435,2870)*curve(t,.072,.007)
    y+=.057*sweep(t,876+v*21,410,.062)*curve(t,.091,.028)
    add(y,.023,band(t,160,590)*curve(t,.072,.012)[:len(t)]*.10)
    clips[f'rocketLaunch{v}']=field_tail(y,v,.15)

    t=time(.25)
    y=report(t,.80,.21,98)+.26*band(t,111,475)*curve(t,.093)
    add(y,.044,mechanism(time(.081),.20))
    clips[f'mortarLaunch{v}']=field_tail(y,v,.18)

    t=time(.32)
    y=report(t,.83,.56,86)+.32*band(t,75,320)*curve(t,.139,.006)
    add(y,.049,mechanism(time(.096),.22,.020))
    clips[f'tankLaunch{v}']=field_tail(y,v,.26)

    t=time(.63)
    y=rumble(t,1.26,.94)+.20*band(t,135,365)*curve(t,.154,.009)
    grain=time(.12)
    for i,at in enumerate((.057,.091,.157,.216,.288,.342)):
        add(y,at+.004*v,(.23-i*.031)*band(grain,240+i*39,1730+i*117)*curve(grain,.044,.004))
    clips[f'blastDirt{v}']=y

    t=time(.58)
    y=rumble(t,1.09,.77)+.32*band(t,550,1840)*curve(t,.039)
    add(y,.014,.19*ring(t,530+v*39,.054))
    add(y,.091+.006*v,mechanism(time(.15),.20,.033))
    clips[f'blastArmor{v}']=y

    t=time(.12)
    clips[f'dustHit{v}']=.51*band(t,284,2100)*curve(t,.027)+.08*sweep(t,233,124,.019)*curve(t,.046)
    t=time(.19)
    clips[f'armorHit{v}']=.29*ring(t,740+v*51,.035)+.36*band(t,1001,4175)*curve(t,.010)
    t=time(.21)
    clips[f'airStrike{v}']=.33*band(t,2070,4877)*curve(t,.015)+.18*ring(t,1125+v*53,.034)
    t=time(.33)
    clips[f'airFall{v}']=.28*band(t,390,1500)*curve(t,.074)+.11*sweep(t,428+v*24,125,.055)*curve(t,.076,.023)

    # Incoming impact: short, lower, and distinctly duller than the friendly rifle.
    t=time(.18)
    clips[f'enemyContact{v}']=report(t,.46,.25,101)+.30*band(t,240,1320)*curve(t,.039)

    for key,duration,count in [('teslaSpark',.20,3),('teslaChain',.35,6)]:
        y=np.zeros(len(time(duration))); t=time(.095)
        for j in range(count):
            snapped=band(t,240+54*j,2650+194*j)*(.63+.37*np.sin(2*np.pi*(58+v*3)*t)**2)
            add(y,j*(.038+.0013*v),(.90**j)*(.54*snapped*curve(t,.012,.0018)+.16*band(t,90,260)*curve(t,.026)))
        clips[f'{key}{v}']=field_tail(y,v,.063)

# Mono, one decode; guard bands keep the slices apart through MP3 and pitch variation.
chunks=[]
marks={}
frame=0
for name,x in clips.items():
    fade=min(round(RATE*.005),len(x)//3)
    x[:fade]*=np.linspace(0,1,fade)
    x[-fade:]*=np.linspace(1,0,fade)
    x=np.tanh(x*1.05)
    cap=.72 if name.startswith(('blast','rocket','tank','mortar')) else .63
    x*=cap/max(np.max(np.abs(x)),.58)
    pad=np.zeros(round(RATE*.061))
    chunks.extend([pad,x]);frame+=len(pad)
    marks[name]=[frame/RATE,len(x)/RATE];frame+=len(x)
chunks.append(np.zeros(round(RATE*.095)))
pcm=np.round(np.concatenate(chunks)*32767).astype('<i2')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','80k','-write_xing','1',str(SRC/'audio'/'combat-supplement.mp3')],input=pcm.tobytes(),check=True)
(SRC/'combat-supplement.mjs').write_text('export const combatMarks=Object.freeze('+json.dumps(marks,separators=(',',':'))+');\n')
