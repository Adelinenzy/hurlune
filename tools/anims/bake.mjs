// Cuisson des animations Quaternius (UAL 1 + 2, CC0) -> chars/anims.js
// node tools/anims/bake.mjs <ual1.glb> <ual2.glb> <src/scene4_anim.js> <sortie.js>
import fs from "fs";
const [,, G1, G2, CORE, OUT] = process.argv;
globalThis.window = globalThis; globalThis.R4 = {};
globalThis.atob = s => Buffer.from(s, "base64").toString("binary");
eval(fs.readFileSync(CORE, "utf8"));
const A = R4.ANIM;
function glb(p){ const d=fs.readFileSync(p); const jl=d.readUInt32LE(12); const j=JSON.parse(d.slice(20,20+jl)); const bl=d.readUInt32LE(20+jl); const bin=d.slice(28+jl,28+jl+bl); return {j,bin}; }
function acc(G,i){ const a=G.j.accessors[i], bv=G.j.bufferViews[a.bufferView]; const nc={SCALAR:1,VEC3:3,VEC4:4}[a.type];
  const off=(bv.byteOffset||0)+(a.byteOffset||0); const out=new Float32Array(a.count*nc);
  if(a.componentType!==5126) throw new Error("type "+a.componentType); const st=bv.byteStride||nc*4;
  for(let k=0;k<a.count;k++) for(let c=0;c<nc;c++) out[k*nc+c]=G.bin.readFloatLE(off+k*st+c*4); return {v:out,nc,n:a.count}; }
const MAP1={Hips:"DEF-hips",Spine02:"DEF-spine.001",Spine01:"DEF-spine.002",Spine:"DEF-spine.003",neck:"DEF-neck",Head:"DEF-head",
  LeftShoulder:"DEF-shoulder.L",LeftArm:"DEF-upper_arm.L",LeftForeArm:"DEF-forearm.L",LeftHand:"DEF-hand.L",RightShoulder:"DEF-shoulder.R",RightArm:"DEF-upper_arm.R",RightForeArm:"DEF-forearm.R",RightHand:"DEF-hand.R",
  LeftUpLeg:"DEF-thigh.L",LeftLeg:"DEF-shin.L",LeftFoot:"DEF-foot.L",LeftToeBase:"DEF-toe.L",RightUpLeg:"DEF-thigh.R",RightLeg:"DEF-shin.R",RightFoot:"DEF-foot.R",RightToeBase:"DEF-toe.R"};
const MAP2={Hips:"pelvis",Spine02:"spine_01",Spine01:"spine_02",Spine:"spine_03",neck:"neck_01",Head:"Head",
  LeftShoulder:"clavicle_l",LeftArm:"upperarm_l",LeftForeArm:"lowerarm_l",LeftHand:"hand_l",RightShoulder:"clavicle_r",RightArm:"upperarm_r",RightForeArm:"lowerarm_r",RightHand:"hand_r",
  LeftUpLeg:"thigh_l",LeftLeg:"calf_l",LeftFoot:"foot_l",LeftToeBase:"ball_l",RightUpLeg:"thigh_r",RightLeg:"calf_r",RightFoot:"foot_r",RightToeBase:"ball_r"};
const WANT={ // clip: [lib, nom source, boucle]
  sit:[1,"Sitting_Idle_Loop",1], sitTalk:[1,"Sitting_Talking_Loop",1], sitUp:[1,"Sitting_Exit",0], sitDown:[1,"Sitting_Enter",0],
  idle:[1,"Idle_Loop",1], talk:[1,"Idle_Talking_Loop",1], dance:[1,"Dance_Loop",1], death:[1,"Death01",0], hitChest:[1,"Hit_Chest",0], hitHead:[1,"Hit_Head",0],
  sprint:[1,"Sprint_Loop",1], jog:[1,"Jog_Fwd_Loop",1], jumpStart:[1,"Jump_Start",0], jumpLoop:[1,"Jump_Loop",1], jumpLand:[1,"Jump_Land",0], punch:[1,"Punch_Cross",0],
  spell:[1,"Spell_Simple_Shoot",0], shoot:[1,"Pistol_Shoot",0], aim:[1,"Pistol_Idle_Loop",1], torch:[1,"Idle_Torch_Loop",1], interact:[1,"Interact",0],
  knock:[2,"Hit_Knockback",0], scratch:[2,"Zombie_Scratch",0], yes:[2,"Yes",0], no:[2,"Idle_No_Loop",1], foldArms:[2,"Idle_FoldArms_Loop",1], call:[2,"Idle_Rail_Call",0],
  consume:[2,"Consume",0], lantern:[2,"Idle_Lantern_Loop",1], throwH:[2,"OverhandThrow",0], zombieIdle:[2,"Zombie_Idle_Loop",1], layUp:[2,"LayToIdle",0]
};
const FPS=30, libs={1:{G:glb(G1),M:MAP1},2:{G:glb(G2),M:MAP2}};
for(const L of Object.values(libs)){ const j=L.G.j; const par=new Array(j.nodes.length).fill(-1); j.nodes.forEach((nd,i)=>(nd.children||[]).forEach(c=>par[c]=i));
  L.sk={names:j.nodes.map(n=>n.name),parent:par,t:j.nodes.map(n=>n.translation||[0,0,0]),r:j.nodes.map(n=>n.rotation||[0,0,0,1]),s:j.nodes.map(n=>(n.scale||[1])[0]),base:{p:[0,0,0],q:[0,0,0,1],s:1}};
  L.map={}; for(const k in L.M){ const i=L.sk.names.indexOf(L.M[k]); if(i<0) throw new Error("os "+L.M[k]); L.map[k]=i; }
  L.can=A.canon(L.sk,L.map);
  // vérif : l'axe +Y local suit-il l'os ?
  const w=A.fk(L.sk,L.sk.r); let worst=0; for(const b of ["LeftArm","LeftForeArm","LeftUpLeg","Spine01","neck"]){ const i=L.map[b], ci=L.map[A.DIRS[b][0]]; const d=A.nrm(A.sub(w.P[ci],w.P[i])); const y=A.qrot(w.Wq[i],[0,1,0]); worst=Math.max(worst,1-A.dot(d,y)); }
  console.log("axe Y vs os, écart max", worst.toFixed(4), "hauteur hanches", L.can.hipsH.toFixed(3)); }
const nb=A.BONES.length, clips={};
for(const [key,[lib,name,loop]] of Object.entries(WANT)){
  const L=libs[lib], G=L.G, an=G.j.animations.find(a=>a.name===name); if(!an) throw new Error("clip "+name);
  const ch=an.channels.map(c=>{ const s=an.samplers[c.sampler]; return {node:c.target.node,path:c.target.path,inp:acc(G,s.input),out:acc(G,s.output),interp:s.interpolation||"LINEAR"}; });
  const dur=Math.max(...ch.map(c=>c.inp.v[c.inp.n-1])); const n=Math.max(2,Math.round(dur*FPS)+1);
  const Q=new Int16Array(n*nb*4), H=new Int16Array(n*3);
  for(let f=0;f<n;f++){ const t=Math.min(dur,f/FPS);
    const sk={...L.sk,t:L.sk.t.map(x=>x.slice()),r:L.sk.r.map(x=>x.slice()),s:L.sk.s.slice()};
    for(const c of ch){ const I=c.inp.v; let k=0; while(k<c.inp.n-2&&I[k+1]<t) k++; const t0=I[k],t1=I[Math.min(k+1,c.inp.n-1)]; const u=t1>t0?Math.max(0,Math.min(1,(t-t0)/(t1-t0))):0;
      const nc=c.out.nc, cs=c.interp==="CUBICSPLINE"?3:1, mid=c.interp==="CUBICSPLINE"?1:0;
      const val=j=>Array.from(c.out.v.slice((j*cs+mid)*nc,(j*cs+mid)*nc+nc));
      const a=val(k), b=val(Math.min(k+1,c.inp.n-1)); const uu=c.interp==="STEP"?0:u;
      if(c.path==="rotation") sk.r[c.node]=A.qslerp(a,b,uu); else if(c.path==="translation") sk.t[c.node]=a.map((x,j)=>x+(b[j]-x)*uu); else if(c.path==="scale") sk.s[c.node]=a[0]+(b[0]-a[0])*uu; }
    const w=A.fk(sk,sk.r); const F=L.can.F;
    A.BONES.forEach((bn,bi)=>{ const i=L.map[bn]; const Wc=A.qn(A.qmul(F,w.Wq[i])); let D=A.qn(A.qmul(Wc,A.qinv(L.can.T[bn]))); if(D[3]<0) D=D.map(x=>-x);
      for(let j=0;j<4;j++) Q[(f*nb+bi)*4+j]=Math.round(D[j]*32767); });
    const hp=A.qrot(F,w.P[L.map.Hips]); for(let j=0;j<3;j++) H[f*3+j]=Math.max(-32767,Math.min(32767,Math.round((hp[j]-L.can.hips0[j])/L.can.hipsH*10000)));
  }
  clips[key]={n,loop:!!loop,q:Buffer.from(Q.buffer).toString("base64"),h:Buffer.from(H.buffer).toString("base64")};
  console.log(key.padEnd(12),name.padEnd(22),n,"img");
}
const js="HURLUNE_ANIMS("+JSON.stringify({fps:FPS,bones:A.BONES,clips,license:"Animations: Quaternius, Universal Animation Library 1 & 2 (CC0)"})+");\n";
fs.writeFileSync(OUT,js); console.log("écrit",OUT,(js.length/1024).toFixed(0),"Ko");
