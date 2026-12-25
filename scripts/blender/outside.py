import numpy as np
from PIL import Image,ImageDraw,ImageFilter
rng=np.random.default_rng(4); W,H=1024,512
def soft(n,c):
    f=np.fft.fft2(rng.normal(size=(H,W)));fy=np.fft.fftfreq(H)[:,None]*H;fx=np.fft.fftfreq(W)[None]*W;o=np.fft.ifft2(f*np.exp(-((fx**2+fy**2)**.5/c)**2)).real;return (o-o.mean())/o.std()
Y=np.linspace(0,1,H)[:,None]*np.ones((1,W));sky=np.array([1,1,1.0]);im=np.ones((H,W,3))*np.array([.98,.985,1.])*(1-.12*(1-Y))[...,None]
for base,amp,c,col in((.50,.05,9,(.60,.68,.60)),(.60,.06,16,(.33,.42,.28)),(.74,.05,24,(.17,.24,.12))):
    line=base+amp*soft(0,c)[0][None]; m=1/(1+np.exp(-(Y-line)*60)); tex=1+.28*soft(0,40)+.18*soft(0,90)
    im=im*(1-m[...,None])+m[...,None]*np.array(col)*np.clip(tex,.3,1.8)[...,None]
i=Image.fromarray((np.clip(im,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)); i.save('out/fora_dia.webp',quality=82)
n=np.zeros((H,W,3),np.float32)
for _ in range(75):
    x=rng.integers(0,W);y=int(H*(.47+abs(rng.normal())*.13));r=rng.integers(5,11);c=np.array([(1,.62,.28),(1,.78,.5),(.75,.85,1),(1,.5,.22)][rng.choice(4,p=[.45,.3,.1,.15])])*rng.uniform(.25,.9)
    L=Image.new('L',(W,H));ImageDraw.Draw(L).ellipse([x-r,y-r,x+r,y+r],fill=255);n+=np.asarray(L.filter(ImageFilter.GaussianBlur(1.3)),np.float32)[...,None]/255*c*.6
Image.fromarray((np.clip(n,0,1)*255).astype('uint8')).save('out/fora_noite.webp',quality=82)
