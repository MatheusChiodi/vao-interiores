import numpy as np,json,os
from PIL import Image
P='../public/light/';R={'lm':{},'env':{}}
rng=np.random.default_rng(1)
for l in('sky','s0','s1','s2','s3','s4','lamp'):
    a=np.load(f'bake/lmd_{l}.npy')[::-1]; r=float(np.percentile(a,99.97)); R['lm'][l]=round(r,5)
    v=np.clip(a/r,0,1)**(1/3)*255; v=np.clip(v+rng.uniform(-.5,.5,v.shape),0,255)
    i=Image.fromarray((v+.5).clip(0,255).astype('uint8')); i.save(P+f'lm-{l}.webp',quality=90,method=6); i.resize((512,512),1).save(P+f'lm-{l}-p.webp',quality=90,method=6)
    e=np.load(f'bake/env_{l}.npy')[::-1][...,:3]; r=float(np.percentile(e,99.98)); R['env'][l]=round(r,5)
    Image.fromarray((np.clip(e/r,0,1)**(1/3)*255+.5).astype('uint8')).save(P+f'env-{l}.webp',quality=90,method=6)
json.dump(R,open('../src/scene/light-ranges.json','w'),indent=2); print(R)
