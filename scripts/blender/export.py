import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from compose import *
import numpy as np
from mathutils import Vector
bpy.context.preferences.filepaths.save_version=0
def sel(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.hide_set(False);o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
def exp(obs,f,**k):
    sel(obs); bpy.ops.export_scene.gltf(filepath=f'{S}/out/{f}',use_selection=True,export_format='GLB',export_yup=True,export_apply=True,**k)
def px(i): a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)
def save(a,p):
    from PIL import Image; Image.fromarray((np.clip(a[::-1],0,1)*255+.5).astype('uint8')).save(p,quality=88,method=6)
what=sys.argv[1]
if what=='parts':
    O=load(False); sh=O['shell']; c=bpy.data.materials.new('ceil'); sh.data.materials.append(c); k=len(sh.data.materials)-1
    for p in sh.data.polygons:
        if p.normal.z<-.9 and p.center.z>2.85:p.material_index=k
    # AO do sofa e das almofadas em uv proprio
    sc=cyc(1 if len(sys.argv)>2 else 64); sc.cycles.use_denoising=False; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
    for o in O: o.hide_render=o.name not in('sofa',)
    so=O['sofa']; uv=so.data.uv_layers.new(name='AO'); so.data.uv_layers.active=uv; sel([so]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('ao',1024,1024,alpha=True,float_buffer=True); im.generated_color=(0,0,0,0)
    for m in so.data.materials:
        t=m.node_tree; n=t.nodes.new('ShaderNodeTexImage'); n.image=im; t.nodes.active=n
    bpy.ops.mesh.primitive_plane_add(size=8); sel([so]); sc.world.light_settings.distance=.9
    bpy.ops.object.bake(type='AO',use_clear=True,margin=0); a=px(im)
    from dn import dn,fill
    np.save(f'{S}/bake/ao.npy',a)
    # exporta (sem texturas; os materiais sao montados no site)
    for m in bpy.data.materials:
        if m.node_tree:
            for n in list(m.node_tree.nodes):
                if n.type=='TEX_IMAGE': m.node_tree.nodes.remove(n)
    so.data.uv_layers.active=so.data.uv_layers['UVMap']; sh.data.uv_layers.active=sh.data.uv_layers['UVMap']
    obs=[O[n] for n in('shell','frame','curtain','rail','sofa','pillow0','pillow1','lamp','rug')]
    for o in obs:o.hide_render=False
    # rodape: usa a luz da parede logo atras (as faces sao menores que um texel)
    lm=sh.data.uv_layers['LM'].data; walls=[]
    for p in sh.data.polygons:
        if p.area>.5 and abs(p.normal.z)<.1:
            v=[sh.data.vertices[sh.data.loops[l].vertex_index].co.copy() for l in p.loop_indices]; u=[lm[l].uv.copy() for l in p.loop_indices]; walls.append((v,u,p.normal.copy()))
    n=0
    for p in sh.data.polygons:
        if p.area>.8 and p.center.z>.1 or p.center.z>.095 or p.area>5: continue
        best=None
        for v,u,nn in walls:
            d=abs((p.center-v[0]).dot(nn)); e1=v[1]-v[0]; e2=v[3]-v[0]; a=(p.center-v[0]).dot(e1)/e1.dot(e1); b=(p.center-v[0]).dot(e2)/e2.dot(e2)
            if d<.03 and -.05<=a<=1.05 and -.05<=b<=1.05 and (best is None or d<best[0]): best=(d,v[0],e1,e2,u)
        if not best: continue
        n+=1; _,o,e1,e2,u=best
        for l in p.loop_indices:
            c=sh.data.vertices[sh.data.loops[l].vertex_index].co; c=Vector((c.x,c.y,max(c.z+.03,.125))); a=min(.995,max(.005,(c-o).dot(e1)/e1.dot(e1))); b=min(.98,max(.02,(c-o).dot(e2)/e2.dot(e2))); lm[l].uv=u[0]+(u[1]-u[0])*a+(u[3]-u[0])*b
    print('RODAPE',n)
    # retangulo do piso no lightmap: guarda para o tapete
    lm=sh.data.uv_layers['LM'].data; pts=[]
    for p in sh.data.polygons:
        if p.normal.z>.9 and p.area>20:
            for l in p.loop_indices: v=sh.data.vertices[sh.data.loops[l].vertex_index].co; u=lm[l].uv; pts.append([v.x,-v.y,u.x,1-u.y])
    json.dump(pts,open(S+'/out/floor_uv.json','w')); print(pts)
    exp(obs,'sala_raw.glb',export_materials='EXPORT',export_tangents=False)
    if len(sys.argv)>2: sys.exit()
    a[...,3]=(a[...,3]>.999); m=a[...,3]>.5; c=fill(a.copy(),m,8); r=dn(c,'ao'); r=fill(r,m,10); save(r[...,:3],f'{S}/out/sofa_ao.webp')
if what=='books':
    bpy.ops.wm.read_factory_settings(use_empty=True); obs=imp('decor.books'); me=[o for o in obs if o.type=='MESH']; 
    for o in me: 
        mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
    sel(me); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); 
    if len(me)>1: bpy.ops.object.join()
    o=bpy.context.object; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    ps=[p for p in bpy.context.scene.objects if p.type=='MESH']; info=[]
    for p in ps:
        xs=[v.co.x for v in p.data.vertices]; info.append((min(xs),max(xs),p))
    info.sort(key=lambda t:-(t[1]-t[0])); groups=[]
    for a,b,p in info:
        m=(a+b)/2
        for g in groups:
            if g[0]-.001<=m<=g[1]+.001: g[2].append(p);break
        else: groups.append([a,b,[p]])
    groups.sort(key=lambda g:g[0]); print('livros',len(groups),[(round(g[1]-g[0],3),len(g[2])) for g in groups])
    ch=[groups[i] for i in np.linspace(0,len(groups)-1,5).astype(int)[:4]]; ch=[groups[i] for i in (7,5,19,3)] ; z=0; keep=[]
    for k,g in enumerate(ch):
        sel(g[2]); 
        if len(g[2])>1: bpy.ops.object.join()
        b=bpy.context.object; bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS'); b.rotation_mode='XYZ'; b.location=(0,0,0); b.rotation_euler=(0,math.pi/2,0); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        zs=[v.co.z for v in b.data.vertices]; th=max(zs)-min(zs); b.rotation_euler=(0,0,math.radians([0,7,-5,12][k])); b.location=([0,.006,-.008,.01][k],[0,.004,.01,-.006][k],z-min(zs)); z+=th; b.name=f'book{k}'; keep.append(b); print(b.dimensions[:],b.location[:])
    exp(keep,'books_raw.glb',export_image_format='AUTO')
if what=='decals':
    O=load(True); sc=cyc(64); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1; sc.view_settings.view_transform='Raw'
    O['shell'].hide_render=O['frame'].hide_render=O['curtain'].hide_render=O['rail'].hide_render=True
    G={'sofa':['sofa'],'lamp':['lamp']}
    kinds={}
    for o in O:
        if o.get('kind'):kinds.setdefault(o['kind'],[]).append(o)
    kinds['sofa']=[O['sofa']]; kinds['lamp']=[O['lamp']]; allo=[o for o in O if o.type=='MESH']
    m=bpy.data.materials.new('w'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(1,1,1,1); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
    # base cinza escura nos objetos para nao clarear o piso
    bpy.ops.mesh.primitive_plane_add(size=30); g=bpy.context.object; g.data.materials.append(m)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; sc.render.resolution_x=sc.render.resolution_y=256
    for k,sz in(('sofa',3.2),('armchair',1.8),('table',2.0),('side',1.0),('plant',1.3),('lamp',.8)):
        for o in allo:o.hide_render=True
        for o in kinds[k]:o.hide_render=False;o.visible_camera=False
        x,y,z,r=L[k]; c.ortho_scale=sz; co.location=tob((x,5,z)); co.rotation_euler=(0,0,0); sc.render.filepath=f'{S}/out/ao_{k}.png'; bpy.ops.render.render(write_still=True)
