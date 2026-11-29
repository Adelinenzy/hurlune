/* ===================== R4 : animations réalistes (Quaternius UAL 1+2, CC0) reciblées ===================== */
/* Principe : chaque squelette (source et personnage) est ramené à une même pose canonique (pose en T, regard +Z).
   Une animation est stockée comme rotations « monde » relatives à cette pose : D(t) = Wsrc(t)·T_src⁻¹.
   Pour un personnage : W(t) = D(t)·T_perso, puis rotations locales. Le même code sert à la cuisson (tools/anims). */
(function(){
  "use strict";
  const g=(typeof window!=="undefined"?window:globalThis); const RR=(typeof R4!=="undefined")?R4:(g.R4||(g.R4={}));
  const A={};
  const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  const qinv=q=>[-q[0],-q[1],-q[2],q[3]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const nrm=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const qrot=(q,v)=>{ const u=[q[0],q[1],q[2]], s=q[3]; const c=cross(u,v), c2=cross(u,c); return [v[0]+2*(s*c[0]+c2[0]), v[1]+2*(s*c[1]+c2[1]), v[2]+2*(s*c[2]+c2[2])]; };
  const qn=q=>{ const l=Math.hypot(q[0],q[1],q[2],q[3])||1; return [q[0]/l,q[1]/l,q[2]/l,q[3]/l]; };
  function qfromto(a,b){ a=nrm(a); b=nrm(b); const d=dot(a,b); if(d<-.99999){ let ax=cross([1,0,0],a); if(Math.hypot(...ax)<1e-4) ax=cross([0,1,0],a); ax=nrm(ax); return [ax[0],ax[1],ax[2],0]; } const c=cross(a,b); return qn([c[0],c[1],c[2],1+d]); }
  function qfromMat(m){ // colonnes x,y,z (3x3 en tableau ligne par ligne m[r][c])
    const t=m[0][0]+m[1][1]+m[2][2]; let q;
    if(t>0){ const s=Math.sqrt(t+1)*2; q=[(m[2][1]-m[1][2])/s,(m[0][2]-m[2][0])/s,(m[1][0]-m[0][1])/s,.25*s]; }
    else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){ const s=Math.sqrt(1+m[0][0]-m[1][1]-m[2][2])*2; q=[.25*s,(m[0][1]+m[1][0])/s,(m[0][2]+m[2][0])/s,(m[2][1]-m[1][2])/s]; }
    else if(m[1][1]>m[2][2]){ const s=Math.sqrt(1+m[1][1]-m[0][0]-m[2][2])*2; q=[(m[0][1]+m[1][0])/s,.25*s,(m[1][2]+m[2][1])/s,(m[0][2]-m[2][0])/s]; }
    else { const s=Math.sqrt(1+m[2][2]-m[0][0]-m[1][1])*2; q=[(m[0][2]+m[2][0])/s,(m[1][2]+m[2][1])/s,.25*s,(m[1][0]-m[0][1])/s]; }
    return qn(q); }
  const qslerp=(a,b,t)=>{ let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]; const s=d<0?-1:1; return qn([a[0]+(b[0]*s-a[0])*t,a[1]+(b[1]*s-a[1])*t,a[2]+(b[2]*s-a[2])*t,a[3]+(b[3]*s-a[3])*t]); };
  const qax=(ax,an)=>{ const s=Math.sin(an/2); return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(an/2)]; };
  Object.assign(A,{qmul,qinv,qrot,qn,qfromto,qslerp,qax,nrm,sub,dot,cross});

  // os animés (noms du personnage, type Mixamo) — parents avant enfants
  A.BONES=["Hips","Spine02","Spine01","Spine","neck","Head","LeftShoulder","LeftArm","LeftForeArm","LeftHand","RightShoulder","RightArm","RightForeArm","RightHand","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","RightUpLeg","RightLeg","RightFoot","RightToeBase"];
  // direction canonique de chaque os (vers l'enfant ; sinon axe +Y local)
  A.DIRS={Spine02:["Spine01",[0,1,0]],Spine01:["Spine",[0,1,0]],Spine:["neck",[0,1,0]],neck:["Head",[0,1,0]],Head:[null,[0,1,0]],
    LeftShoulder:["LeftArm",[1,0,0]],LeftArm:["LeftForeArm",[1,0,0]],LeftForeArm:["LeftHand",[1,0,0]],LeftHand:[null,[1,0,0]],
    RightShoulder:["RightArm",[-1,0,0]],RightArm:["RightForeArm",[-1,0,0]],RightForeArm:["RightHand",[-1,0,0]],RightHand:[null,[-1,0,0]],
    LeftUpLeg:["LeftLeg",[0,-1,0]],LeftLeg:["LeftFoot",[0,-1,0]],LeftFoot:["LeftToeBase",[0,-.45,.89]],LeftToeBase:[null,[0,0,1]],
    RightUpLeg:["RightLeg",[0,-1,0]],RightLeg:["RightFoot",[0,-1,0]],RightFoot:["RightToeBase",[0,-.45,.89]],RightToeBase:[null,[0,0,1]]};
  A.UPPER=new Set(["Spine01","Spine","neck","Head","LeftShoulder","LeftArm","LeftForeArm","LeftHand","RightShoulder","RightArm","RightForeArm","RightHand"]);

  /* squelette générique : {names[], parent[], t[], r[], s[] (uniforme), base:{p,q,s}} ; map : nom canonique -> index */
  function fk(sk,locR){
    const n=sk.names.length, Wq=new Array(n), P=new Array(n), S=new Array(n);
    const done=new Array(n).fill(false);
    const go=i=>{ if(done[i]) return; const p=sk.parent[i]; let pq,pp,ps; if(p<0){ pq=sk.base.q; pp=sk.base.p; ps=sk.base.s; } else { go(p); pq=Wq[p]; pp=P[p]; ps=S[p]; }
      const v=qrot(pq,sk.t[i]); P[i]=[pp[0]+v[0]*ps,pp[1]+v[1]*ps,pp[2]+v[2]*ps]; Wq[i]=qn(qmul(pq,locR[i])); S[i]=ps*sk.s[i]; done[i]=true; };
    for(let i=0;i<n;i++) go(i);
    return {Wq,P};
  }
  A.fk=fk;
  // repère canonique + pose en T
  A.canon=function(sk,map){
    const id=k=>map[k];
    let loc=sk.r.map(q=>q.slice());
    let w=fk(sk,loc);
    const up=nrm(sub(w.P[id("neck")],w.P[id("Hips")])); let left=sub(w.P[id("LeftUpLeg")],w.P[id("RightUpLeg")]);
    left=nrm(sub(left,up.map(x=>x*dot(left,up)))); const fw=cross(left,up);
    const Q=qfromMat([[left[0],up[0],fw[0]],[left[1],up[1],fw[1]],[left[2],up[2],fw[2]]]); // +X->left, +Y->up, +Z->avant
    const F=qinv(Q);
    const toC=W=>({Wq:W.Wq.map(q=>qn(qmul(F,q))),P:W.P.map(p=>qrot(F,p))});
    let c=toC(w);
    for(const b of A.BONES){ if(b==="Hips") continue; const i=id(b); if(i==null) continue; const [ch,dir]=A.DIRS[b];
      const ci=ch?id(ch):null; const d=ci!=null?sub(c.P[ci],c.P[i]):qrot(c.Wq[i],[0,1,0]);
      const dq=qfromto(d,dir); const newW=qmul(dq,c.Wq[i]);
      const p=sk.parent[i]; const pW=p<0?qn(qmul(F,sk.base.q)):c.Wq[p];
      // la rotation locale reste dans le repère d'origine : pW et newW sont tous deux canoniques, F s'annule
      loc[i]=qn(qmul(qinv(pW),newW));
      c=toC(fk(sk,loc));
    }
    const T={}; for(const b of A.BONES){ const i=id(b); if(i!=null) T[b]=c.Wq[i]; }
    const hi=id("Hips"); const foot=Math.min(c.P[id("LeftFoot")][1],c.P[id("RightFoot")][1]);
    return {F,T,hipsH:c.P[hi][1]-foot,hips0:c.P[hi]};
  };

  /* ---------- données cuites ---------- */
  A.clips=null; let wait=[], loading=false;
  g.HURLUNE_ANIMS=function(d){
    const b64=s=>{ const bin=atob(s), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new Int16Array(u.buffer); };
    const out={}; for(const k in d.clips){ const c=d.clips[k]; out[k]={n:c.n,fps:d.fps,dur:(c.n-1)/d.fps,q:b64(c.q),h:b64(c.h),loop:!!c.loop}; }
    A.clips=out; A.NB=d.bones.length; A.order=d.bones; wait.forEach(f=>f()); wait=[];
  };
  A.load=function(){ if(A.clips) return Promise.resolve(); return new Promise(res=>{ wait.push(res); if(loading) return; loading=true;
    const s=document.createElement("script"); s.src="chars/anims.js"; s.async=true; s.onerror=()=>{ loading=false; }; document.head.appendChild(s); }); };
  // échantillon d'un clip : D[b] (quaternions) et déplacement des hanches (en hauteurs de hanches)
  A.sample=function(name,t,out){
    const c=A.clips&&A.clips[name]; if(!c) return null; const nb=A.NB;
    let f=t*c.fps; if(c.loop){ f%=c.n-1; if(f<0) f+=c.n-1; } else f=Math.max(0,Math.min(c.n-1.001,f));
    const f0=Math.floor(f), f1=Math.min(f0+1,c.n-1), k=f-f0; const S=1/32767;
    out=out||{D:new Array(nb),h:[0,0,0]};
    for(let b=0;b<nb;b++){ const o0=(f0*nb+b)*4, o1=(f1*nb+b)*4, q=c.q;
      let a=[q[o0]*S,q[o0+1]*S,q[o0+2]*S,q[o0+3]*S], bq=[q[o1]*S,q[o1+1]*S,q[o1+2]*S,q[o1+3]*S]; out.D[b]=qslerp(a,bq,k); }
    const h=c.h; for(let j=0;j<3;j++) out.h[j]=(h[f0*3+j]+(h[f1*3+j]-h[f0*3+j])*k)/10000;
    return out;
  };
  RR.ANIM=A;
})();
