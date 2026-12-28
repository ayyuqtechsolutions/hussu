// Offline tool, not part of the website. How mascot.glb was made from the original:
//   plain.glb = mascot-original.glb with Draco decoding applied (gltf-transform)
//   needs: @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
// Adds a skeleton and skin weights to the mascot. Appearance (shape, UVs, materials, textures) is not edited.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {weld,simplify,prune,dedup,quantize,reorder} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read('plain.glb');const root=doc.getRoot();
await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:+(process.argv[2]??.5),error:.0004,lockBorder:true}));
const DY=-.005;
export const J={hips:[0,.83,0,null],spine:[0,.98,0,'hips'],chest:[0,1.16,-.005,'spine'],neck:[0,1.40,-.012,'chest'],head:[0,1.49,-.01,'neck'],
 eyeL:[.0390,1.5957+DY,.0667,'head'],eyeR:[-.0408,1.5975+DY,.0658,'head'],
 upperArmL:[.175,1.28,-.002,'chest'],foreArmL:[.312,1.095,-.004,'upperArmL'],handL:[.426,.913,.003,'foreArmL'],fingersL:[.453,.856,.004,'handL'],
 upperArmR:[-.175,1.28,-.002,'chest'],foreArmR:[-.312,1.095,-.004,'upperArmR'],handR:[-.426,.913,.003,'foreArmR'],fingersR:[-.453,.856,.004,'handR'],
 thighL:[.092,.795,-.005,'hips'],shinL:[.122,.445,-.008,'thighL'],footL:[.155,.08,-.03,'shinL'],
 thighR:[-.092,.795,-.005,'hips'],shinR:[-.122,.445,-.008,'thighR'],footR:[-.155,.08,-.03,'shinR']};
const names=Object.keys(J),id=Object.fromEntries(names.map((n,i)=>[n,i]));
const sm=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.sqrt(dot(a,a));
const along=(p,a,b)=>{const d=sub(b,a),l=len(d);return dot(sub(p,a),d)/l};
const P=n=>J[n].slice(0,3);
function weights(mesh,p,c){const[x,y,z]=p,S=x>=0?'L':'R',w={};const add=(n,v)=>{if(v>1e-3)w[n]=(w[n]||0)+v};
 const armW=()=>{const e=sm((along(p,P('foreArm'+S),P('hand'+S))+.05)/.1);add('upperArm'+S,1-e);add('foreArm'+S,e)};
 const legW=()=>{const t=sm((.85-y)/.14),k=sm((.515-y)/.14);const other=sm((.03-Math.abs(x))/.03)*.0;add('hips',1-t);add('thigh'+S,t*(1-k)-other);add('shin'+S,t*k)};
 if(/^(Hair|Head)/.test(mesh)){add('head',1)}
 else if(/^Eyes/.test(mesh)){add('eye'+S,1)}
 else if(/^Tshirt/.test(mesh)){
  if(c.max[0]-c.min[0]<.3){const u=along(p,P('upperArm'+S),P('foreArm'+S));const a=sm((u+.045)/.1);add('chest',1-a);add('upperArm'+S,a)}
  else{const a=sm((y-.88)/.18),b=sm((y-1.04)/.18);let hem=sm((.87-y)/.13)*(.2+.62*sm((z+.03)/.1));const L=sm((x+.07)/.14);
   add('hips',(1-a)*(1-hem));add('thighL',(1-a)*hem*L);add('thighR',(1-a)*hem*(1-L));add('spine',a*(1-b));add('chest',a*b)}}
 else if(/^Cargo/.test(mesh)){const tall=c.max[1]-c.min[1];if(c.min[0]<-.1&&c.max[0]>.1)add('hips',1);else if(tall<.3)add('thigh'+S,1);else legW()}
 else{ // Body_Skin
  if(c.max[1]<.14)add('foot'+S,1);
  else if(c.max[1]<.75)legW();
  else if(Math.abs((c.min[0]+c.max[0])/2)<.06&&c.max[1]>1.3){const a=sm((y-1.36)/.05),b=sm((y-1.43)/.06);add('chest',1-a);add('neck',a*(1-b));add('head',a*b)}
  else if(c.max[1]>1.05)armW();
  else if(c.max[1]<.93&&c.min[1]>.7){const cx=Math.abs((c.min[0]+c.max[0])/2),h=c.max[1]-c.min[1],thumb=cx<.436&&h>.06&&(c.max[0]-c.min[0])<.04;
    if((c.max[2]-c.min[2])>.045||thumb)add('hand'+S,1);else{const f=sm((.868-y)/.03);add('hand'+S,1-f);add('fingers'+S,f)}}
  else add('hand'+S,1)}
 return Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4)}
const buf=root.listBuffers()[0];const nodes={};const scene=root.listScenes()[0];
const joints=names.map(n=>{const[x,y,z,p]=J[n],q=p?J[p]:[0,0,0];const o=doc.createNode(n).setTranslation([x-q[0],y-q[1],z-q[2]]);nodes[n]=o;if(p)nodes[p].addChild(o);return o});
const ibm=new Float32Array(names.length*16);names.forEach((n,i)=>{const[x,y,z]=J[n];ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1],i*16)});
const skin=doc.createSkin('MascotRig').setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf));joints.forEach(j=>skin.addJoint(j));
const top=doc.createNode('MascotRigged');top.addChild(nodes.hips);let tris=0,verts=0;
for(const node of root.listNodes().filter(n=>n.getMesh())){const mesh=node.getMesh();const name=node.getName();
 for(const prim of mesh.listPrimitives()){const pos=prim.getAttribute('POSITION'),n=pos.getCount(),idx=prim.getIndices().getArray();
  const arr=new Float32Array(n*3);for(let i=0;i<n;i++){const v=pos.getElement(i,[]);arr[i*3]=v[0];arr[i*3+1]=v[1]+DY;arr[i*3+2]=v[2]}
  const key=new Map(),rep=new Int32Array(n);for(let i=0;i<n;i++){const k=[0,1,2].map(d=>Math.round(arr[i*3+d]*2e4)).join();if(!key.has(k))key.set(k,i);rep[i]=key.get(k)}
  const par=Int32Array.from({length:n},(_,i)=>i),find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};
  for(let i=0;i<idx.length;i+=3){const a=find(rep[idx[i]]);for(const o of[1,2]){const b=find(rep[idx[i+o]]);if(a!==b)par[b]=find(a)}}
  const box=new Map();for(let i=0;i<n;i++){const r=find(rep[i]);if(!box.has(r))box.set(r,{min:[9,9,9],max:[-9,-9,-9]});const b=box.get(r);for(let d=0;d<3;d++){b.min[d]=Math.min(b.min[d],arr[i*3+d]);b.max[d]=Math.max(b.max[d],arr[i*3+d])}}
  const Jn=new Uint8Array(n*4),W=new Uint8Array(n*4);
  for(let i=0;i<n;i++){const w=weights(name,[arr[i*3],arr[i*3+1],arr[i*3+2]],box.get(find(rep[i])));const s=w.reduce((a,b)=>a+b[1],0);let left=255;w.forEach(([b,v],k)=>{Jn[i*4+k]=id[b];const q=k===w.length-1?left:Math.min(left,Math.round(v/s*255));W[i*4+k]=q;left-=q})}
  prim.setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(arr).setBuffer(buf));
  prim.setAttribute('JOINTS_0',doc.createAccessor().setType('VEC4').setArray(Jn).setBuffer(buf));prim.setAttribute('WEIGHTS_0',doc.createAccessor().setType('VEC4').setArray(W).setNormalized(true).setBuffer(buf));
  if(/^Eyes/.test(name)){const a=new Float32Array(n);for(let i=0;i<n;i++){const e=arr[i*3]>0?J.eyeL:J.eyeR;const d=[0,1,2].map(k=>arr[i*3+k]-e[k]);a[i]=Math.acos(Math.max(-1,Math.min(1,d[2]/len(d))))/Math.PI}prim.setAttribute('_IRIS',doc.createAccessor().setType('SCALAR').setArray(a).setBuffer(buf))}
  tris+=idx.length/3;verts+=n}
 const m=doc.createNode(name).setMesh(mesh).setSkin(skin);top.addChild(m)}
root.listNodes().filter(n=>n.getName()==='Mascot').forEach(n=>{n.listChildren().forEach(c=>c.dispose());n.dispose()});scene.addChild(top);
console.log('tris',tris,'verts',verts);
await doc.transform(prune({keepLeaves:true}),dedup());
await io.write('rig_plain.glb',doc);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:15,quantizeNormal:10,quantizeTexcoord:13}));
await io.write('mascot.glb',doc);
