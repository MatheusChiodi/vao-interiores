# gera piso, reboco, tapete e quadro em numpy a partir das bases CC0
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
rng=np.random.default_rng(7)
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
def save(a,p,q=86): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(p,quality=q,method=6)
def noise(n,cells,ax=(1,1)):  # ruido periodico
    out=np.zeros((n,n),np.float32)
    f=np.fft.fft2(rng.normal(size=(n,n))); fy=np.fft.fftfreq(n)[:,None]*n; fx=np.fft.fftfreq(n)[None]*n
    r=np.hypot(fy*ax[0],fx*ax[1]); o=np.fft.ifft2(f*np.exp(-(r/cells)**2)).real; return ((o-o.mean())/o.std()).astype(np.float32)
def normal(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    v=np.dstack([-dx,dy,np.ones_like(h)]); return v/np.linalg.norm(v,axis=2,keepdims=True)*.5+.5
# PISO: 2048 px = 4 m, tabuas de 20 cm no eixo x
N=2048; src=L('tex/wall.oak/diff.png').transpose(1,0,2); src=src/src.mean((0,1)); H,W=src.shape[:2]
big=np.asarray(Image.fromarray((np.clip(src*.5,0,1)*255).astype(np.uint8)).resize((1400,512),3)).astype(np.float32)/255*2
big=np.concatenate([big,big[:,::-1]],1)
base=np.array([.60,.445,.30]); D=np.zeros((N,N,3),np.float32);HT=np.ones((N,N),np.float32);R=np.zeros((N,N),np.float32)
rows=20;ph=N/rows
for r in range(rows):
    y0,y1=int(r*ph),int((r+1)*ph); off=int(rng.integers(0,N)); cuts=sorted([0,int(rng.integers(900,1150))]) 
    for k in range(2):
        a=cuts[k]; b=cuts[1] if k==0 else N; w=b-a; h=y1-y0
        yy=int(rng.integers(0,512-h)); xx=int(rng.integers(0,2800-w)); p=big[yy:yy+h,xx:xx+w]
        if rng.random()<.5:p=p[::-1]
        tone=1+rng.normal()*.07; warm=rng.normal()*.018
        p=1+(p-1)*1.5
        col=p*base*tone*np.array([1+warm,1,1-warm])
        idx=(np.arange(a,b)+off)%N; D[y0:y1][:,idx]=col
        e=np.minimum(np.arange(h),h-1-np.arange(h))[:,None]; ex=np.minimum(np.arange(w),w-1-np.arange(w))[None]
        edge=np.clip(np.minimum(e,ex)/2.2,0,1); HT[y0:y1][:,idx]=edge+rng.normal()*.03; R[y0:y1][:,idx]=rng.normal()*.03
g=noise(N,400,(1,14)); g2=noise(N,900,(1,30))
D*= (1+g*.028+g2*.02)[...,None]; D*=(.42+.58*np.clip(HT,0,1))[...,None]
save(D,'out/floor_diff.webp'); lum=D.mean(2)
save(normal(HT*1.0+g*.03+g2*.02,1.3),'out/floor_nor.webp',88)
rough=.40+R+noise(N,10)*.035+g*.03+(1-np.clip(HT,0,1))*.3+noise(N,60)*.015
# riscos finos
im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
for _ in range(170):
    x,y=rng.integers(0,N,2);l=rng.integers(20,200);a=rng.normal()*.5;d.line([x,y,x+l*np.cos(a),y+l*np.sin(a)],fill=int(rng.integers(20,90)))
rough+=np.asarray(im.filter(ImageFilter.GaussianBlur(.6))).astype(np.float32)/255*.35
save(np.dstack([np.ones_like(rough),rough,np.zeros_like(rough)]),'out/floor_arm.webp',80)
# REBOCO: 1024 px = 2.4 m, passadas de desempenadeira
n=1024; cl=np.asarray(Image.open('tex/wall.plaster-clay/diff.png').convert('L').resize((n,n),3)).astype(np.float32); cl=(cl-cl.mean())/cl.std()
h=np.zeros((n,n),np.float32)
for _ in range(420):  # arcos sobrepostos
    im=Image.new('L',(n,n));x,y=rng.integers(-100,n,2);r=rng.integers(120,420);a=rng.integers(0,360)
    ImageDraw.Draw(im).arc([x-r,y-r*.7,x+r,y+r*.7],a,a+rng.integers(18,60),fill=255,width=int(rng.integers(20,80)))
    m=np.asarray(im.filter(ImageFilter.GaussianBlur(3)),np.float32)/255; h=h*(1-m*.7)+m*.7*rng.normal()
h=(h-h.mean())/h.std(); fine=noise(n,220); mid=noise(n,26)
save(np.repeat((.86+cl*.012+h*.012+mid*.010+fine*.004)[...,None],3,2),'out/wall_diff.webp',84)
save(normal(h*.30+mid*.35+fine*.05,1.1),'out/wall_nor.webp',84)
# LINHO e BOUCLE neutros
for a,b in(('fabric.linen','linen'),('fabric.boucle','boucle'),('floor.carpet-wool','wool')):
    c=Image.open(f'tex/{a}/diff.png').convert('L').resize((512,512),3);c=np.asarray(c).astype(np.float32);c=c-np.asarray(Image.fromarray(c.astype(np.uint8)).filter(ImageFilter.GaussianBlur(30)),np.float32)
    c=c/c.std(); k=.05 if a!='fabric.boucle' else .02
    save(np.repeat((.84+c*k)[...,None],3,2),f'out/{b}_diff.webp',82)
    Image.open(f'tex/{a}/nor_gl.png').convert('RGB').resize((512,512),3).save(f'out/{b}_nor.webp',quality=84)
# QUADRO: tinta a oleo, um vao de luz num campo oliva
w,hh=768,1075; Y,X=np.mgrid[0:hh,0:w].astype(np.float32)/w; nn=noise(1100,14,(1,3))[:hh,:w]; nf=noise(1100,120,(1,8))[:hh,:w]
o=np.array([.235,.285,.185]);c=np.array([.80,.765,.66]);t=np.array([.50,.36,.235]); A=np.ones((hh,w,3))*o
def box(x0,y0,x1,y1,col,s=.004):
    global A
    e=nn*.004; m=1/(1+np.exp(-(np.minimum.reduce([X-x0+e,x1-X-e,Y-y0+e,y1-Y+e]))/s)); A=A*(1-m[...,None])+m[...,None]*np.array(col)
box(-.1,1.02,1.1,1.5,t*.62); box(.30,.27,.74,1.021,c); box(.30,.27,.38,1.021,c*.72)
sk=np.clip(1-np.abs((X-.30)-(Y-1.02)*1.3-.22)/.22,0,1)*(Y>1.02); sk=np.clip(sk*8,0,1); A=A*(1-.75*sk[...,None])+.75*sk[...,None]*c*.86
A*=(1+nn*.045+nf*.045)[...,None]; save(A,'out/art.webp',86)
