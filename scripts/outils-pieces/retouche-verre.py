# Retouche des pièces « Verre » (20 déc.) : roi (grande croix), dame (perles sur les pointes), fou (fente en biais, un
# peu plus petit), pour les distinguer d'un coup d'œil. Lancé une fois sur les images d'origine (historique git, avant
# le 20 déc.) : python3 scripts/outils-pieces/retouche-verre.py <sortie> <dossier des webp d'origine>
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
SRC=sys.argv[2] if len(sys.argv) > 2 else 'site/pieces/verre-origine'; OUT=sys.argv[1]
U=4  # on travaille en 1024 px
def ouvre(p): return Image.open(f'{SRC}/{p}.webp').convert('RGBA').resize((256*U,256*U),Image.LANCZOS)
def reduit(im, f):
    # échelle f, ancrée en bas au centre
    w=int(256*U*f); im2=im.resize((w,w),Image.LANCZOS); o=Image.new('RGBA',(256*U,256*U),(0,0,0,0)); o.alpha_composite(im2,((256*U-w)//2,256*U-w)); return o
def sphere(r, c):
    # boule de verre : dégradé radial + reflet
    n=r*2; a=np.zeros((n,n,4),np.float32)
    yy,xx=np.mgrid[0:n,0:n]; dx=(xx-r+.5)/r; dy=(yy-r+.5)/r; d=np.sqrt(dx*dx+dy*dy)
    z=np.sqrt(np.clip(1-d*d,0,1)); lum=np.clip(0.35+0.75*(z*0.7+(-dx*0.35-dy*0.55)*0.6),0,1.1)
    base=np.array(c,np.float32)
    for k in range(3): a[:,:,k]=np.clip(base[k]*lum,0,255)
    spec=np.exp(-(((dx+0.35)**2+(dy+0.4)**2)/0.03))*255
    for k in range(3): a[:,:,k]=np.clip(a[:,:,k]+spec*0.8,0,255)
    a[:,:,3]=np.clip((1-d)*r*1.5,0,1)*255
    return Image.fromarray(a.astype(np.uint8))
def bord(im, couleur):
    # liseré sombre fin autour d'une forme ajoutée
    m=im.split()[3]; e=m.filter(ImageFilter.MaxFilter(5)); ligne=ImageChops.subtract(e,m)
    o=Image.new('RGBA',im.size,couleur+(0,)); o.putalpha(ligne.point(lambda v:int(v*0.55))); return o
for c in 'wb':
    teinte=(247,247,243) if c=='w' else (128,140,134)
    sombre=(70,80,75) if c=='w' else (25,32,29)
    # ---------- Roi : grande croix ----------
    k=ouvre(c+'K'); W=256*U
    k.paste((0,0,0,0),(100*U,14*U,156*U,46*U))   # on efface la petite croix
    k=reduit(k,0.86)
    top=int(256*U-256*U*0.86 + 46*U*0.86)
    # croix pleine, ombrée comme un cylindre (lumière à gauche)
    def barre(w,h):
        n=np.zeros((h,w,4),np.float32); xx=np.linspace(-1,1,w)[None,:].repeat(h,0); yy=np.linspace(-1,1,h)[:,None].repeat(w,1)
        lum=0.62+0.45*np.cos((xx+0.35)*1.25)-0.08*yy
        for i in range(3): n[:,:,i]=np.clip(np.array(teinte,np.float32)[i]*lum,0,255)
        n[:,:,3]=255; return Image.fromarray(n.astype(np.uint8))
    cx=W//2; vw,vh,hw,hh=13*U,40*U,36*U,12*U
    croix=Image.new('RGBA',(W,W),(0,0,0,0))
    croix.alpha_composite(barre(vw,vh),(cx-vw//2,top-vh+3*U))
    croix.alpha_composite(barre(hw,hh),(cx-hw//2,top-vh+9*U))
    msk=croix.split()[3].filter(ImageFilter.GaussianBlur(U*0.5)); croix.putalpha(msk)
    k.alpha_composite(bord(croix,sombre)); k.alpha_composite(croix)
    k.resize((256,256),Image.LANCZOS).save(f'{OUT}/{c}K.png')
    # ---------- Dame : boules sur les pointes de la couronne ----------
    q=ouvre(c+'Q')
    a=np.array(q)[:,:,3]
    # pointes : maxima locaux du haut de la silhouette entre les colonnes du bord de la couronne
    pts=[(77,52),(95,39),(176,44)]
    r=7*U
    for (x,y) in pts:
        x*=U; y*=U; s_=sphere(r,teinte); q.alpha_composite(bord(s_,sombre),(x-r,y-r)); q.alpha_composite(s_,(x-r,y-r))
    q.resize((256,256),Image.LANCZOS).save(f'{OUT}/{c}Q.png')
    # ---------- Fou : fente en biais dans la mitre, un peu plus petit ----------
    b=ouvre(c+'B')
    m=b.split()[3]
    d=Image.new('L',b.size,0); dr=ImageDraw.Draw(d)
    # la mitre va d'environ y=60 à y=110 (256 px), centre x=128
    dr.line([(112*U,72*U),(142*U,98*U)],fill=255,width=int(4.2*U))
    d=d.filter(ImageFilter.GaussianBlur(U*0.8))
    d=ImageChops.multiply(d,m.filter(ImageFilter.MinFilter(9)))
    fente=Image.new('RGBA',b.size,sombre+(0,)); fente.putalpha(d)
    b.alpha_composite(fente)
    # reflet clair sous la fente
    d2=Image.new('L',b.size,0); ImageDraw.Draw(d2).line([(112*U,76*U),(142*U,102*U)],fill=150,width=int(1.6*U))
    d2=ImageChops.multiply(d2.filter(ImageFilter.GaussianBlur(U*0.6)),m.filter(ImageFilter.MinFilter(9)))
    cl=Image.new('RGBA',b.size,(255,255,255,0)); cl.putalpha(d2); b.alpha_composite(cl)
    b=reduit(b,0.92)
    b.resize((256,256),Image.LANCZOS).save(f'{OUT}/{c}B.png')
