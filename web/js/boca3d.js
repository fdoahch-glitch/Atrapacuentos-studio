/* Atrapacuentos Studio · boca para los modelos .glb (animales3d y dinos3d).
   Ningún modelo trae mandíbula: la malla es una sola piel atada a los huesos del cuerpo. Aquí se agrega al esqueleto un hueso «Mandíbula»
   colgado del hueso de la cabeza y se le pasan los vértices de la parte baja y delantera de la cabeza; ese hueso se gira para abrir la boca.
   Uso: const b=Boca3D.preparar(B,res); b&&b.abrir(0..1) (se llama cada cuadro, después de mover la animación). */
(function(){
"use strict";
function preparar(B,res){
  try{
    const sk=res&&res.skeletons&&res.skeletons[0];if(!sk||!sk.bones||!sk.bones.length)return null;
    const meshes=(res.meshes||[]).filter(m=>m.skeleton===sk&&m.getTotalVertices&&m.getTotalVertices()>0);if(!meshes.length)return null;
    const V3=B.Vector3,PK=B.VertexBuffer.PositionKind,IK=B.VertexBuffer.MatricesIndicesKind,WK=B.VertexBuffer.MatricesWeightsKind;
    const bones=sk.bones,M=bones[0].getAbsoluteInverseBindMatrix().constructor;
    const dat=meshes.map(m=>({m,p:m.getVerticesData(PK),i:m.getVerticesData(IK),w:m.getVerticesData(WK)}));
    if(dat.some(d=>!d.p||!d.i||!d.w))return null;
    /* 1) el hueso de la cabeza: por nombre, o si no por geometría (el hueso de un extremo largo del animal con más piel) */
    let head=bones.find(b=>/^head$/i.test(b.name)||/cabeza/i.test(b.name));
    if(!head){
      const acc=bones.map(()=>({n:0,x:0,y:0,z:0}));
      for(const d of dat)for(let v=0;v<d.p.length/3;v++)for(let k=0;k<4;k++){const w=d.w[v*4+k];if(w<.3)continue;const a=acc[d.i[v*4+k]];if(!a)continue;a.n+=w;a.x+=d.p[v*3]*w;a.y+=d.p[v*3+1]*w;a.z+=d.p[v*3+2]*w;}
      let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const d of dat)for(let v=0;v<d.p.length/3;v++)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],d.p[v*3+c]);mx[c]=Math.max(mx[c],d.p[v*3+c]);}
      const ax=(mx[0]-mn[0])>(mx[2]-mn[2])?0:2,half=(mx[ax]-mn[ax])/2,mid=(mx[ax]+mn[ax])/2,tot=acc.reduce((s,a)=>s+a.n,0);
      let best=null,bs=0;
      acc.forEach((a,i)=>{if(a.n<tot*.012||bones[i].getChildren().length>1)return;const c=[a.x,a.y,a.z][ax]/a.n-mid;if(Math.abs(c)<half*.4)return;const sc=a.n*(1+Math.abs(c)/half);if(sc>bs){bs=sc;best=bones[i];}});
      head=best;
    }
    if(!head)return null;
    const hi=bones.indexOf(head),pi=bones.indexOf(head.getParent()),inv=head.getAbsoluteInverseBindMatrix();
    /* 2) vértices de la cabeza en el espacio del hueso */
    const loc=dat.map(d=>{const n=d.p.length/3,L=new Float32Array(n*3),hw=new Float32Array(n),aw=new Float32Array(n);
      for(let v=0;v<n;v++){const q=V3.TransformCoordinates(new V3(d.p[v*3],d.p[v*3+1],d.p[v*3+2]),inv);L[v*3]=q.x;L[v*3+1]=q.y;L[v*3+2]=q.z;for(let k=0;k<4;k++){if(d.i[v*4+k]===hi)hw[v]+=d.w[v*4+k];if(d.i[v*4+k]===hi||d.i[v*4+k]===pi)aw[v]+=d.w[v*4+k];}}
      return {L,hw,aw};});
    let cx=0,cy=0,cz=0,cn=0;loc.forEach(l=>{for(let v=0;v<l.hw.length;v++)if(l.hw[v]>.5){cx+=l.L[v*3];cy+=l.L[v*3+1];cz+=l.L[v*3+2];cn++;}});
    if(cn<20)return null;cx/=cn;cy/=cn;cz/=cn;
    const norm=v=>{const l=Math.hypot(v.x,v.y,v.z)||1;return new V3(v.x/l,v.y/l,v.z/l);};
    const F=norm(new V3(cx,cy,cz));                                             /* hacia dónde mira la cabeza (desde la base hacia su centro) */
    meshes[0].computeWorldMatrix(true);const wi=meshes[0].getWorldMatrix().clone();wi.invert();const upM=V3.TransformNormal(new V3(0,1,0),wi);   /* «arriba» real, en el espacio de la malla (algunas vienen dadas vuelta) */
    let U=V3.TransformNormal(upM,inv);U=norm(new V3(U.x-F.x*(U.x*F.x+U.y*F.y+U.z*F.z),U.y-F.y*(U.x*F.x+U.y*F.y+U.z*F.z),U.z-F.z*(U.x*F.x+U.y*F.y+U.z*F.z)));  /* arriba, perpendicular */
    const Lt=new V3(F.y*U.z-F.z*U.y,F.z*U.x-F.x*U.z,F.x*U.y-F.y*U.x);          /* eje lateral */
    const dot=(a,x,y,z)=>a.x*x+a.y*y+a.z*z;
    let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;
    loc.forEach(l=>{for(let v=0;v<l.hw.length;v++)if(l.hw[v]>.5){const s=dot(F,l.L[v*3],l.L[v*3+1],l.L[v*3+2]),t=dot(U,l.L[v*3],l.L[v*3+1],l.L[v*3+2]);s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t);}});
    const sP=s0+(s1-s0)*.35,tP=t0+(t1-t0)*.33;
    /* 3) hueso nuevo, con el pivote en la comisura (atrás y a la altura de la boca) */
    const piv=new V3(F.x*sP+U.x*tP,F.y*sP+U.y*tP,F.z*sP+U.z*tP),T=M.Translation(piv.x,piv.y,piv.z);
    const jaw=new bones[0].constructor("Mandíbula",sk,head,T,null,null,bones.length);
    const ji=bones.indexOf(jaw);if(ji<0)return null;
    let nJ=0;
    dat.forEach((d,k)=>{const l=loc[k],I=Array.from(d.i);let cambio=false;
      for(let v=0;v<l.aw.length;v++){if(l.aw[v]<.2)continue;const s=dot(F,l.L[v*3],l.L[v*3+1],l.L[v*3+2]),t=dot(U,l.L[v*3],l.L[v*3+1],l.L[v*3+2]);
        if(s>sP&&s<s1+(s1-s0)*.15&&t<tP&&t>t0-(t1-t0)*.3){for(let q=0;q<4;q++)if(I[v*4+q]===hi||I[v*4+q]===pi){I[v*4+q]=ji;cambio=true;}nJ++;}}
      if(cambio)d.m.setVerticesData(IK,I,false,4);});
    if(nJ<8){return null;}
    /* 4) sentido del giro: la punta de la mandíbula tiene que bajar (hacia -arriba) */
    let axis=new V3(Lt.x,Lt.y,Lt.z);
    const tip=F.scale?F.scale(s1-sP):new V3(F.x*(s1-sP),F.y*(s1-sP),F.z*(s1-sP));
    const prueba=ax=>{const r=V3.TransformCoordinates(tip,M.RotationAxis(ax,.4));return dot(U,r.x,r.y,r.z);};
    if(prueba(axis)>prueba(new V3(-axis.x,-axis.y,-axis.z)))axis=new V3(-axis.x,-axis.y,-axis.z);
    let ult=-1;
    return {hueso:jaw,cabeza:head.name,vertices:nJ,abrir(v){v=Math.max(0,Math.min(1,v||0));if(Math.abs(v-ult)<.004)return;ult=v;jaw.updateMatrix(M.RotationAxis(axis,v*(Boca3D.MAXG||.55)).multiply(T),false,true);}};
  }catch(e){console.warn("Boca 3D:",e);return null;}
}
window.Boca3D={preparar};
})();
