import bpy,json,math,sys,os
from mathutils import Vector,Matrix,Euler
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,S+'/scripts')
L=json.load(open(S+'/layout.json'))
SUN=[(20,-27),(42,-16),(50,8),(30,34),(12,32)]  # elevacao, azimute
def sun_dir(i):  # three: para onde o raio viaja
    e,a=map(math.radians,SUN[i]); return Vector((math.cos(e)*math.cos(a),-math.sin(e),-math.cos(e)*math.sin(a)))
def tob(v): return Vector((v[0],-v[2],v[1]))
def place(objs,k,s=1,tilt=None):
    x,y,z,r=L[k]; m=Matrix.Translation(tob((x,y,z)))@Matrix.Rotation(math.radians(r),4,'Z')@(tilt or Matrix())@Matrix.Scale(s,4)
    for o in objs: 
        if o.parent is None: o.matrix_world=m@o.matrix_world
def imp(n):
    b=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{S}/plain/{n}.glb'); return [o for o in bpy.data.objects if o not in b]
def tint_mat(m,rgb):
    pass
def load(furniture=True):
    bpy.ops.wm.open_mainfile(filepath=S+'/out/parts.blend'); O=bpy.data.objects
    if furniture:
        flip=Matrix.Rotation(math.pi,4,'Z')
        for k in('rug','sofa','lamp'): place([O[k]],k)
        lean=lambda a,b,c:Euler((math.radians(a),math.radians(b),math.radians(c))).to_matrix().to_4x4()
        place([O['pillow0']],'pillow0',tilt=lean(68,0,8)@lean(0,0,45*0)); place([O['pillow1']],'pillow1',tilt=lean(66,0,-10))
        for n,k,s,t in(('chair.arm-modern','armchair',1,flip),('table.coffee-rect','table',1,None),('table.side-tall','side',.8,None),('light.pendant-modern','pendant',1,None),('plant.floor-tall','plant',1,None),('decor.vase-ceramic','vase',.62,None),('art.frame-portrait','frame',1.3,flip)):
            obs=imp(n); place(obs,k,s,t)
            for o in obs: o['kind']=k
            if k=='armchair':
                for o in obs:
                    for i,m in enumerate(o.data.materials if o.type=='MESH' else []):
                        if 'pillow' in m.name: o.data.materials[i]=O['sofa'].data.materials[0]
    return O
def light(sun=2,sunE=9,sky=(1,1,1),skyE=1.4,floor=True):
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*sky,1); b.inputs[1].default_value=skyE
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-3)); g=bpy.context.object; g.name='ground'; g.data.materials.append(bpy.data.materials['ground'])
    # portal de ceu na janela
    a=bpy.data.lights.new('portal','AREA'); a.shape='RECTANGLE'; a.size=2.8; a.size_y=2.2; a.cycles.is_portal=True; ao=bpy.data.objects.new('portal',a); ao.location=(-3.33,.1,1.42); ao.rotation_euler=(math.pi/2,0,-math.pi/2); sc.collection.objects.link(ao)
    if sunE:
        l=bpy.data.lights.new('sun','SUN'); l.energy=sunE; l.angle=math.radians(.7); lo=bpy.data.objects.new('sun',l); lo.rotation_mode='QUATERNION'; lo.rotation_quaternion=tob(sun_dir(sun)).to_track_quat('-Z','Y'); sc.collection.objects.link(lo); l.color=(1,.86,.68) if sun in(0,4) else (1,.95,.88)
    # parede externa grossa contra vazamento
    return sc
def cam(pos,tgt,fovv,asp):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.angle_y=math.radians(fovv); o=bpy.data.objects.new('c',c); o.location=tob(pos); o.rotation_euler=(tob(tgt)-tob(pos)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o
def cyc(spp):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=8; sc.cycles.diffuse_bounces=6; sc.cycles.sample_clamp_indirect=8; return sc
