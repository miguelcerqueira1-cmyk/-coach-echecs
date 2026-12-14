# Montage de la vidéo filmée (piège ck-cg5-ce6), version 7 validée le 14 déc. 2026.
# python3 monte.py <dossier des vidéos> ; habillages : node habillages.mjs <dossier>/ov ; musique/musique.wav à côté.
import subprocess, glob, os, sys
M=os.path.dirname(os.path.abspath(__file__)); U=sys.argv[1] if len(sys.argv)>1 else '.'  # dossier des vidéos IMG_53xx
src=lambda n: glob.glob(f'{U}/*IMG_{n}.*')[0]
SD=f'{M}/seg8'; os.makedirs(SD,exist_ok=True)
OUT=f'{M}/version-7-sans-son.mp4'
MUS=f'{M}/musique/musique.wav'
import json
DUREE=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',MUS],capture_output=True,text=True).stdout)
B=60/134.95  # un temps de « My Time » (mesuré : 134,95 bpm, 1er temps à 0,313 s)
T0=0.313
# clip, début, fin (s source), nb de temps, zoom, [(overlay, début, fin) en s SOURCE], recadrage
SEG=[
 ('5378',0.8,2.6,2,True,[('eclair',0.8,99)],None),
 ('5374',1.2,27.6,9,False,[('hook8',0,99),('accel',0,99)],'haut'),
 ('5387',1.9,4.2,5,True,[('n6b',1.9,99)],None),
 ('5388',0.0,1.8,4,False,[('n7',0.7,99)],None),
 ('FREEZE',3,'q2'),
 ('5388',2.6,5.4,4,False,[('n7b',2.6,99)],None),
 ('5389',0.0,2.4,4,False,[('n8',0.8,99)],None),
 ('5389',2.4,4.4,8,True,[('mat2',2.4,99)],None),
 ('FIN',None),
]
enc=['-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-r','30','-an']
outs=[]; tot=0
for i,s in enumerate(SEG):
    o=f'{SD}/{i:02d}.mp4'; outs.append(o)
    if s[0]=='FREEZE':
        d=s[1]*B
        subprocess.run(['ffmpeg','-v','error','-y','-sseof','-0.05','-i',outs[i-1],'-frames:v','1',f'{SD}/freeze.png'],check=True)
        subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-t',f'{d:.3f}','-i',f'{SD}/freeze.png','-loop','1','-t',f'{d:.3f}','-i',f'{M}/ov/{s[2]}.png',
          '-filter_complex','[0]eq=brightness=-0.18:saturation=0.7,boxblur=6[b];[1]format=rgba[o];[b][o]overlay[v]','-map','[v]']+enc+[o],check=True); tot+=d; continue
    if s[0]=='FIN':
        d=DUREE-tot
        subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-t',f'{d:.3f}','-i',f'{M}/ov/fin.png','-vf','format=yuv420p,fade=in:st=0:d=0.15']+enc+[o],check=True); tot+=d; continue
    n,a,b,beats,zoom,ovs,cad=s; d=beats*B+(T0 if i==0 else 0); v=(b-a)/d
    vf=f'[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{v}'
    if cad=='haut': vf+=',crop=iw*0.84:iw*0.84*16/9:iw*0.06:0'
    vf+=',scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30'
    if zoom: vf+=f",zoompan=z='1+0.08*on/({d}*30)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30"
    vf+=',eq=contrast=1.06:saturation=1.05[b0]'
    inputs=['-i',src(n)]; fc=vf; last='b0'
    for k,(ov,t0,t1) in enumerate(ovs):
        o0=max(0,(t0-a)/v); o1=(t1-a)/v
        inputs+=['-loop','1','-t',f'{d:.3f}','-i',f'{M}/ov/{ov}.png']
        fc+=f";[{k+1}]format=rgba[o{k}];[{last}][o{k}]overlay=enable='between(t,{o0:.3f},{o1:.3f})'[b{k+1}]"; last=f'b{k+1}'
    fc+=f';[{last}]null[v]'
    subprocess.run(['ffmpeg','-v','error','-y']+inputs+['-filter_complex',fc,'-map','[v]','-t',f'{d:.3f}']+enc+[o],check=True)
    tot+=d; print(i,n,f'x{v:.2f}',round(tot,2),flush=True)
open(f'{SD}/liste.txt','w').write(''.join(f"file '{o}'\n" for o in outs))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{SD}/liste.txt','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-c:v','copy','-c:a','aac','-movflags','+faststart',OUT],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',OUT,'-i',MUS,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-af',f'afade=out:st={DUREE-0.8:.2f}:d=0.8','-shortest','-movflags','+faststart',f'{M}/version-7-musique.mp4'],check=True)
print('ok', round(tot,2), DUREE)
