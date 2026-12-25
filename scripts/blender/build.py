import bpy,bmesh,math,sys,os,random
import numpy as np
from mathutils import Vector,Matrix
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; C=bpy.context
X0,X1,Z0,Z1,H=-3,3,-2.6,4.6,2.9; WZ0,WZ1,WY0,WY1,T=-1.5,1.3,.32,2.52,.32
P=lambda x,y,z:Vector((x,-z,y))  # three -> blender
def img(p,cs='sRGB'):
    i=bpy.data.images.load(f'{S}/out/{p}'); i.colorspace_settings.name=cs; return i
def mat(n,diff=None,nor=None,tint=(1,1,1),rough=.8,scale=1,arm=None,ns=1,metal=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    uv=t.nodes.new('ShaderNodeUVMap'); uv.uv_map='UVMap'; mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; t.links.new(uv.outputs[0],mp.inputs[0])
    def tx(p,cs): n=t.nodes.new('ShaderNodeTexImage'); n.image=img(p,cs); t.links.new(mp.outputs[0],n.inputs[0]); return n
    if diff:
        mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tint,1)
        t.links.new(tx(diff,'sRGB').outputs[0],mx.inputs[6]); t.links.new(mx.outputs[2],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*tint,1)
    if nor:
        nm=t.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value=ns; t.links.new(tx(nor,'Non-Color').outputs[0],nm.inputs[1]); t.links.new(nm.outputs[0],b.inputs['Normal'])
    if arm:
        s=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(tx(arm,'Non-Color').outputs[0],s.inputs[0]); t.links.new(s.outputs[1],b.inputs['Roughness'])
    return m
M=dict(floor=mat('floor','floor_diff.webp','floor_nor.webp',scale=.25,arm='floor_arm.webp',ns=.6),wall=mat('wall','wall_diff.webp','wall_nor.webp',(.93,.90,.84),.92,1/2.4,ns=.5),
 frame=mat('frame','floor_diff.webp',None,(.62,.52,.42),.5,.25),fabric=mat('fabric','linen_diff.webp','linen_nor.webp',(.86,.80,.70),.95,3),wood=mat('wood','floor_diff.webp',None,(.8,.7,.6),.45,.25),
 sheer=mat('sheer','linen_diff.webp','linen_nor.webp',(1,.97,.9),.9,3),metal=mat('metal',tint=(.05,.045,.04),rough=.38,metal=1),shade=mat('shade','linen_diff.webp','linen_nor.webp',(1,.95,.84),.9,3),bulb=mat('bulb',tint=(1,.9,.75)),
 rug=mat('rug','boucle_diff.webp','boucle_nor.webp',(.80,.76,.66),1,2.5),ground=mat('ground',tint=(.22,.25,.14)))
def add(name,verts,faces,m,coll=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); me.materials.append(M[m]); me.uv_layers.new(name='UVMap'); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
def quad(name,a,b,c,d,m): return add(name,[P(*a),P(*b),P(*c),P(*d)],[(0,1,2,3)],m)
def box(name,x0,x1,y0,y1,z0,z1,m,bev=.003,seg=2):
    v=[P(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
    o=add(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.5,affect='EDGES')
    bm.to_mesh(o.data); bm.free(); return o
def boxuv(o,s=1,swap=False):  # metrico, eixo longo no U quando swap='long'
    me=o.data; uv=me.uv_layers['UVMap'].data; mw=o.matrix_world; dims=o.dimensions; la=max(range(3),key=lambda i:dims[i])
    for p in me.polygons:
        n=mw.to_3x3()@p.normal; ax=max(range(3),key=lambda i:abs(n[i])); a,b=[i for i in range(3) if i!=ax]
        if swap and b==la:a,b=b,a
        for l in p.loop_indices:
            c=mw@me.vertices[me.loops[l].vertex_index].co; uv[l].uv=(c[a]*s,c[b]*s)
def smooth(o,ang=40):
    for p in o.data.polygons:p.use_smooth=True
    try:o.data.set_sharp_from_angle(angle=math.radians(ang))
    except Exception as e:print(e)
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=name; objs[0].data.name=name; return objs[0]
# ---------- casca
sh=[quad('floor',(X0,0,Z1),(X1,0,Z1),(X1,0,Z0),(X0,0,Z0),'floor'),quad('ceil',(X0,H,Z0),(X1,H,Z0),(X1,H,Z1),(X0,H,Z1),'wall'),
 quad('back',(X0,0,Z0),(X1,0,Z0),(X1,H,Z0),(X0,H,Z0),'wall'),quad('right',(X1,0,Z0),(X1,0,Z1),(X1,H,Z1),(X1,H,Z0),'wall'),quad('front',(X1,0,Z1),(X0,0,Z1),(X0,H,Z1),(X1,H,Z1),'wall')]
for z0,z1,y0,y1 in((Z0,WZ0,0,H),(WZ1,Z1,0,H),(WZ0,WZ1,0,WY0),(WZ0,WZ1,WY1,H)): sh.append(quad('left',(X0,y0,z1),(X0,y0,z0),(X0,y1,z0),(X0,y1,z1),'wall'))
XO=X0-T
sh+=[quad('sill',(XO,WY0,WZ1),(X0,WY0,WZ1),(X0,WY0,WZ0),(XO,WY0,WZ0),'wall'),quad('head',(XO,WY1,WZ0),(X0,WY1,WZ0),(X0,WY1,WZ1),(XO,WY1,WZ1),'wall'),
 quad('ja',(XO,WY0,WZ0),(X0,WY0,WZ0),(X0,WY1,WZ0),(XO,WY1,WZ0),'wall'),quad('jb',(X0,WY0,WZ1),(XO,WY0,WZ1),(XO,WY1,WZ1),(X0,WY1,WZ1),'wall')]
sk=.09;st=.014
for a in((X0,X1,0,sk,Z0-.02,Z0+st),(X1-st,X1+.02,0,sk,Z0,Z1),(X0-.02,X0+st,0,sk,Z0,Z1)): sh.append(box('skirt',*a,'wall',.004))
for o in sh: boxuv(o)
shell=join(sh,'shell')
bm=bmesh.new(); bm.from_mesh(shell.data); bm.normal_update()
bm.to_mesh(shell.data); bm.free()
uv1=shell.data.uv_layers.new(name='LM'); shell.data.uv_layers.active=uv1
bpy.ops.object.select_all(action='DESELECT'); shell.select_set(True); C.view_layer.objects.active=shell
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.004,scale_to_bounds=False); bpy.ops.uv.pack_islands(margin=.004,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
# ---------- esquadria
fx0,fx1=XO+.05,XO+.11; fr=[]
f=.055
for a in((WZ0,WZ0+f,WY0,WY1),(WZ1-f,WZ1,WY0,WY1),(WZ0+f,WZ1-f,WY0,WY0+f),(WZ0+f,WZ1-f,WY1-f,WY1)): fr.append(box('fr',fx0,fx1,a[2],a[3],a[0],a[1],'frame',.004))
w=(WZ1-WZ0)/3
for i in(1,2): fr.append(box('fr',fx0+.008,fx1-.008,WY0+f,WY1-f,WZ0+w*i-.02,WZ0+w*i+.02,'frame',.004))
fr.append(box('fr',fx0+.012,fx1-.012,1.93,1.962,WZ0+f,WZ1-f,'frame',.003))
fr.append(box('fr',XO+.11,X0+.035,WY0,WY0+.025,WZ0,WZ1,'frame',.005,3))  # peitoril de madeira
for o in fr: boxuv(o,swap=True); smooth(o)
frame=join(fr,'frame')
# ---------- cortinas
def curtain(name,z0,z1,seed,folds):
    r=random.Random(seed); nu,nv=folds*14,46; V=[];F=[]; ph=[r.uniform(-.5,.5) for _ in range(8)]
    for j in range(nv+1):
        v=j/nv; y=.012+(2.86-.012)*(1-v)
        for i in range(nu+1):
            u=i/nu; a=u*folds*2*math.pi; amp=.036+.022*v+.012*math.sin(u*7+ph[0])
            flare=1+.10*v*v
            zc=(z0+z1)/2; z=zc+(z0+(z1-z0)*u-zc)*flare + .018*math.sin(a*2+ph[1]*3)*(.4+v) 
            x=-2.885+amp*math.sin(a+ph[2]+.55*math.sin(3*v+ph[3]+u*4))+.012*math.sin(5*v+u*11+ph[4])*v
            if v>.96: x+=.02*(v-.96)/.04*math.sin(a*.5+ph[5]*6)
            V.append(P(x,y,z))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i; F.append((a,a+1,a+nu+2,a+nu+1))
    o=add(name,V,F,'sheer'); uv=o.data.uv_layers[0].data
    for p in o.data.polygons:
        for l in p.loop_indices:
            k=o.data.loops[l].vertex_index; uv[l].uv=((k%(nu+1))/nu*(z1-z0)*2.4,(k//(nu+1))/nv*2.85)
    smooth(o,180); return o
cur=join([curtain('c1',-2.22,-1.42,3,8),curtain('c2',1.22,1.98,5,8)],'curtain')
rail=box('rail',-2.9,-2.87,2.865,2.885,-2.35,2.1,'metal',.003); boxuv(rail)
# ---------- almofadas com simulacao de tecido
def cushion(name,w,h,d,pressure=2.2,n=.045,shrink=-.06,frames=28,round_=.05,pillow=False):
    bpy.ops.mesh.primitive_cube_add(size=1); o=C.object; o.name=name; o.scale=(w,d,h); bpy.ops.object.transform_apply(scale=True)
    bm=bmesh.new(); bm.from_mesh(o.data)
    if pillow:  # duas faces costuradas
        bm.clear(); nx=int(w/n)
        bmesh.ops.create_grid(bm,x_segments=nx,y_segments=nx,size=w/2); g=bmesh.ops.duplicate(bm,geom=bm.faces[:]+bm.verts[:]+bm.edges[:]); 
        dv=[e for e in g['geom'] if isinstance(e,bmesh.types.BMVert)]
        for v in dv: v.co.z=-.012
        for v in bm.verts:
            if v.co.z>-.006 and not(abs(abs(v.co.x)-w/2)<1e-4 or abs(abs(v.co.y)-w/2)<1e-4): v.co.z=.012
            elif abs(abs(v.co.x)-w/2)<1e-4 or abs(abs(v.co.y)-w/2)<1e-4: v.co.z=0
        bmesh.ops.reverse_faces(bm,faces=[f for f in bm.faces if all(v in set(dv) for v in f.verts)]); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4)
    else:
        for ax,L in((0,w),(1,d),(2,h)):
            k=max(2,round(L/n))
            for i in range(1,k):
                co=[0,0,0];co[ax]=-L/2+L*i/k;no=[0,0,0];no[ax]=1; bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    rr=random.Random(name)
    for v in bm.verts: v.co+=Vector((rr.uniform(-1,1),rr.uniform(-1,1),rr.uniform(-1,1)))*.0012
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    md=o.modifiers.new('c','CLOTH'); s=md.settings; s.quality=6; s.mass=.25; s.tension_stiffness=s.compression_stiffness=18; s.shear_stiffness=6; s.bending_stiffness=.35; s.use_pressure=True; s.uniform_pressure_force=pressure; s.shrink_min=shrink; s.effector_weights.gravity=0; md.collision_settings.use_collision=False
    md.point_cache.frame_end=frames
    for fr in range(1,frames+1): sc.frame_set(fr)
    dg=C.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; me.materials.clear(); me.materials.append(M['fabric'])
    sb=o.modifiers.new('s','SUBSURF'); sb.levels=1; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='s'); 
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    o.data.uv_layers[0].name='UVMap'; smooth(o,180); print(name,len(o.data.polygons),[round(x,3) for x in o.dimensions]); return o
def fit(o,w,d,h,loc,rot=(0,0,0)):
    dm=o.dimensions; o.scale=(w/dm.x,d/dm.y,h/dm.z); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active=o; bpy.ops.object.transform_apply(scale=True); boxuv(o); o.rotation_euler=rot; o.location=loc; bpy.ops.object.transform_apply(location=True,rotation=True)
# sofa na origem, frente para +z(three) = -y(blender)
W,D=2.24,.92; so=[]
for i,x in enumerate((-.49,.49)):
    a=cushion(f'seat{i}',.96,.17,.74,1.6); fit(a,.975,.74,.205,(x,-.07,.355)); so.append(a)
    b=cushion(f'backc{i}',.94,.44,.18,1.3); fit(b,.955,.25,.47,(x+.004*i,.255,.625),(math.radians(-13),0,math.radians(.8*(1-2*i)))); so.append(b)
for i,x in enumerate((-1.045,1.045)):
    a=cushion(f'arm{i}',.13,.42,.88,.7,shrink=-.02); fit(a,.15,.90,.45,(x,0,.365)); so.append(a)
b=cushion('bk',2.0,.52,.11,.5,shrink=-.02); fit(b,2.02,.14,.56,(0,.385,.42)); so.append(b)
b=cushion('bs',1.96,.14,.84,.4,shrink=-.01); fit(b,1.98,.85,.15,(0,-.01,.215)); so.append(b)
wood=[]
for x in(-1.0,1.0):
    for y in(-.36,.36):
        bpy.ops.mesh.primitive_cone_add(vertices=28,radius1=.016,radius2=.026,depth=.15,location=(x,y,.075)); o=C.object;o.data.materials.append(M['wood']); wood.append(o)
wood+= [box('b1',-1.06,1.06,.128,.152,-.40,-.36,'wood',.004),box('b2',-1.06,1.06,.128,.152,.36,.40,'wood',.004)]
for o in wood:
    if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
    o.data.uv_layers[0].name='UVMap'; boxuv(o,swap=True); smooth(o)
sofa=join(so+wood,'sofa')
pl=[]
for i in(0,1):
    p=cushion(f'pil{i}',.46,.1,.46,3.2,.03,-.12,34,pillow=True); fit(p,.46 if i==0 else .40,.46 if i==0 else .40,.16,(0,0,0)); pl.append(p); p.name=f'pillow{i}'
# ---------- luminaria de piso (origem na base)
def lathe(name,prof,m,seg=56):
    V=[];F=[]
    for r,y in prof:
        for i in range(seg): a=2*math.pi*i/seg; V.append(P(r*math.cos(a),y,r*math.sin(a)))
    for j in range(len(prof)-1):
        for i in range(seg): k=(i+1)%seg; F.append((j*seg+i,(j+1)*seg+i,(j+1)*seg+k,j*seg+k))
    o=add(name,V,F,m); uv=o.data.uv_layers[0].data
    for p in o.data.polygons:
        i0=p.index%seg
        for l in p.loop_indices:
            vi=o.data.loops[l].vertex_index; j,i=divmod(vi,seg); i=i+seg if (i0==seg-1 and i==0) else i; uv[l].uv=(i/seg*1.2,prof[j][1])
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); smooth(o,35); return o
lm=[lathe('b',[(0,0),(.138,0),(.142,.003),(.142,.014),(.138,.018),(.016,.021),(.011,.028),(.0085,.045),(.0085,1.50),(.012,1.503),(.012,1.53),(0,1.532)],'metal'),
 lathe('s',[(.205,1.285),(.2035,1.287),(.150,1.60),(.1465,1.60),(.1995,1.287),(.2035,1.285)],'shade',72),lathe('bulb',[(0,1.40),(.02,1.405),(.032,1.43),(.03,1.455),(.014,1.485),(.012,1.51)],'bulb',28)]
for i in range(3):
    a=i*2*math.pi/3; bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0018,depth=.15,location=(math.cos(a)*.075,math.sin(a)*.075,1.525),rotation=(0,math.pi/2,a)); o=C.object;o.data.materials.append(M['metal']); 
    o.data.uv_layers[0].name='UVMap'; lm.append(o)
lamp=join(lm,'lamp')
# ---------- tapete (malha plana, enrola no shader)
nx,nz=96,40; RW,RD=3.2,2.3; V=[];F=[]
for th in(.014,.0):
    for j in range(nz+1):
        for i in range(nx+1):
            u,v=i/nx,j/nz; e=min(u*RW,(1-u)*RW,v*RD,(1-v)*RD); r=min(e/.012,1); y=th if th==0 else .003+.011*math.sqrt(1-(1-r)**2)
            wob=.006*math.sin(u*9+v*3)*(1 if v in(0,1) else 0); V.append(P((u-.5)*RW,y,(v-.5)*RD+wob))
n1=(nx+1)*(nz+1)
for j in range(nz):
    for i in range(nx): a=j*(nx+1)+i; F.append((a,a+nx+1,a+nx+2,a+1))
rug=add('rug',V[:n1],F,'rug'); boxuv(rug); smooth(rug,180)
for m in M.values(): m.use_fake_user=True
bpy.ops.wm.save_as_mainfile(filepath=f'{S}/out/parts.blend')
for o in sc.objects: print(o.name,len(o.data.polygons) if o.type=='MESH' else '')
