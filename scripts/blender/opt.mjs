import {createRequire} from 'module';const r=createRequire('../');const i=async n=>import(r.resolve(n));
const {NodeIO}=await i('@gltf-transform/core');const {ALL_EXTENSIONS}=await i('@gltf-transform/extensions');const {dedup,prune,weld,meshopt,textureCompress,simplifyPrimitive}=await i('@gltf-transform/functions');
const {MeshoptEncoder,MeshoptSimplifier}=await i('meshoptimizer');const sharp=(await i('sharp')).default;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const S=process.argv[2],P='../public/models/';const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
for(const [a,b,tx] of [['sala_raw','sala'],['books_raw','livros',768]]){const d=await io.read(`${S}/out/${a}.glb`);
 await d.transform(dedup(),prune({keepAttributes:true}),weld());
 for(const m of d.getRoot().listMeshes()){const ratio={sofa:.45,curtain:.7}[m.getName()];if(ratio)for(const p of m.listPrimitives())simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio,error:.0015});let t=0;for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;console.log(m.getName(),t|0,m.listPrimitives().map(p=>p.getMaterial()?.getName()+':'+p.listSemantics()).join(' '))}
 if(tx)await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[tx,tx],quality:80}));
 await d.transform(prune({keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(P+b+'.glb',d);}
