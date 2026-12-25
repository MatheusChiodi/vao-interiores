import bpy,numpy as np,sys,os
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def dn(a,name):
    h,w=a.shape[:2]; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    i=bpy.data.images.new('i',w,h,alpha=False,float_buffer=True); i.pixels.foreach_set(a.astype(np.float32).ravel()); i.filepath_raw=f'{S}/bake/_{name}.exr'; i.file_format='OPEN_EXR'; i.save()
    i=bpy.data.images.load(f'{S}/bake/_{name}.exr')
    i.colorspace_settings.name='Non-Color'; bpy.ops.mesh.primitive_plane_add(size=2); p=bpy.context.object; m=bpy.data.materials.new('e'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); tx=n.nodes.new('ShaderNodeTexImage'); tx.image=i; tx.interpolation='Closest'; e=n.nodes.new('ShaderNodeEmission'); o=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(tx.outputs[0],e.inputs[0]); n.links.new(e.outputs[0],o.inputs[0]); p.data.materials.append(m)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2; co=bpy.data.objects.new('c',c); co.location=(0,0,3); sc.collection.objects.link(co); sc.camera=co; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01; sc.cycles.use_denoising=True; sc.cycles.denoising_input_passes='RGB'
    sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.filepath=f'{S}/bake/_{name}_o.exr'; bpy.ops.render.render(write_still=True)
    r=bpy.data.images.load(f'{S}/bake/_{name}_o.exr'); b=np.empty(w*h*4,np.float32); r.pixels.foreach_get(b); b=b.reshape(h,w,4); return np.where(b<.04045,b/12.92,((np.maximum(b,0)+.055)/1.055)**2.4).astype(np.float32)  # o EXR intermediario sai em sRGB
def fill(a,m,it=24):  # dilata para fora das ilhas
    a=a*m[...,None]; m=m.astype(np.float32)
    for _ in range(it):
        s=np.zeros_like(a);w=np.zeros_like(m)
        for dy in(-1,0,1):
            for dx in(-1,0,1): s+=np.roll(a,(dy,dx),(0,1)); w+=np.roll(m,(dy,dx),(0,1))
        e=(m==0)&(w>0); a[e]=(s[e]/w[e][:,None]); m[e]=1
    return a
if __name__=='__main__':
    for l in sys.argv[1:]:
        a=np.load(f'{S}/bake/lm_{l}.npy'); m=a[...,3]>.999; m&=np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1); a=np.minimum(a,np.percentile(a[m][:,:3],99.99)*2); c=fill(a.copy(),m); r=dn(c,l); r=fill(r,m,8); np.save(f'{S}/bake/lmd_{l}.npy',r[...,:3]); print('ok',l,r.mean())
