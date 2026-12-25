import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from compose import *
import numpy as np
layer=sys.argv[1]; SPP=int(sys.argv[2]); N=1024
lampL=layer=='lamp'; O=load(furniture=lampL)
if not lampL:
    for n in('sofa','lamp','rug','pillow0','pillow1','curtain'): O[n].hide_render=(n!='curtain')
    light(int(layer[1]) if layer[0]=='s' and layer!='sky' else 0, sunE=0 if layer=='sky' else 1, skyE=1 if layer=='sky' else 0)
    if layer!='sky': O['sun'].data.color=(1,1,1)
else:
    light(0,0,skyE=0); O['rug'].hide_render=True
    for m in bpy.data.materials:
        if m.name in('shade',) or 'globe' in m.name or 'ceiling_lamp' in m.name:
            t=m.node_tree; out=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0]; tr=t.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(1,.86,.66,1); df=t.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value=(.75,.7,.62,1); mx=t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.55
            t.links.new(tr.outputs[0],mx.inputs[1]); t.links.new(df.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],out.inputs[0])
    for k,(dx,y,dz),W,r in(('lamp',(0,1.40,0),40,.03),('pendant',(0,0,0),22,.05)):
        l=bpy.data.lights.new(k,'POINT'); l.energy=W; l.shadow_soft_size=r; l.color=(1,.70,.42); lo=bpy.data.objects.new('L'+k,l); p=L[k]
        if k=='pendant':
            pts=[o.matrix_world@v.co for o in O if o.type=='MESH' and o.get('kind')=='pendant' for v in o.data.vertices]; z0=min(v.z for v in pts); print('PENDANT minY',z0,'maxY',max(v.z for v in pts)); y=z0+.17
        lo.location=tob((p[0],y,p[2])); bpy.context.scene.collection.objects.link(lo)

sc=cyc(SPP); sc.cycles.use_denoising=False; sh=O['shell']
def grab(i):
    a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)
if len(sys.argv)<4 or 'lm' in sys.argv[3]:
    im=bpy.data.images.new('b',N,N,alpha=True,float_buffer=True); im.generated_color=(0,0,0,0)
    for m in sh.data.materials:
        t=m.node_tree; n=t.nodes.new('ShaderNodeTexImage'); n.image=im; t.nodes.active=n
        for l in list(t.links):
            if l.to_socket.name=='Normal' and l.to_node.type=='BSDF_PRINCIPLED': t.links.remove(l)
    sh.data.uv_layers.active=sh.data.uv_layers['LM']; sh.data.uv_layers['LM'].active_render=False
    bpy.ops.object.select_all(action='DESELECT'); sh.select_set(True); bpy.context.view_layer.objects.active=sh
    f={'INDIRECT'} if layer[0]=='s' and layer!='sky' else {'DIRECT','INDIRECT'}
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=f,use_clear=True,margin=0); np.save(f'{S}/bake/lm_{layer}.npy',grab(im))
if len(sys.argv)<4 or 'env' in sys.argv[3]:
    c=bpy.data.cameras.new('p'); c.type='PANO'; 
    try:c.panorama_type='EQUIRECTANGULAR'
    except Exception:c.cycles.panorama_type='EQUIRECTANGULAR'
    o=bpy.data.objects.new('p',c); o.location=tob((.1,1.25,.45)); o.rotation_euler=(math.pi/2,0,-math.pi/2); sc.collection.objects.link(o); sc.camera=o
    sc.cycles.use_denoising=True; sc.cycles.samples=96; sc.render.resolution_x=512; sc.render.resolution_y=256; sc.view_settings.view_transform='Raw' if False else 'Standard'
    sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.filepath=f'{S}/bake/env_{layer}.exr'; bpy.ops.render.render(write_still=True)
    i=bpy.data.images.load(f'{S}/bake/env_{layer}.exr'); np.save(f'{S}/bake/env_{layer}.npy',grab(i))
