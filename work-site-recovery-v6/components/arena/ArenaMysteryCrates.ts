/* Procedural "mystery box" looks for Open the Box. Pure Three.js primitives, no
   downloaded model, no textures except one tiny canvas "?" (so no license or
   file-size cost). Visual only: selection, reveal and scoring stay server-side.
   Build units: base on y=0, width .7, depth .6, closed height ~.6.
   Returned `lid` rotates about its own hinge (back-top edge) like the sci-fi crate. */
export type MysteryLook='gift'|'chest';
export const mysteryLooks:MysteryLook[]=['gift','chest'];

function questionTexture(THREE:any,color:string,glow:string,size=256){
 const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');
 if(x){x.fillStyle=color;x.shadowColor=glow;x.shadowBlur=26;x.font=`900 ${size*.82}px Cairo,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('?',size/2,size*.54);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function buildMysteryCrate(THREE:any,look:MysteryLook,assets:Array<{dispose:()=>void}>){
 const M=(o:any)=>{const m=new THREE.MeshStandardMaterial(o);assets.push(m);return m;};
 const G=(g:any)=>{assets.push(g);return g;};
 const mesh=(g:any,m:any,x=0,y=0,z=0)=>{const o=new THREE.Mesh(G(g),m);o.position.set(x,y,z);return o;};
 const model=new THREE.Group(),lid=new THREE.Group(),lidPieces=new THREE.Group();
 const gold=M({color:0xe8b84a,metalness:.9,roughness:.25});
 const glowMat=M({color:0xffd36b,emissive:0xffb830,emissiveIntensity:2.2,metalness:0,roughness:.5});
 const W=.7,D=.6,H=.42;
 // Glow that shows only once the lid opens.
 model.add(mesh(new THREE.PlaneGeometry(W-.08,D-.08).rotateX(-Math.PI/2),glowMat,0,H-.01,0));
 const qTex=questionTexture(THREE,look==='gift'?'#ffe3a0':'#ffe3a0',look==='gift'?'#e0243f':'#ffb830');assets.push(qTex);
 const qMat=new THREE.MeshBasicMaterial({map:qTex,transparent:true,depthWrite:false});assets.push(qMat);
 if(look==='gift'){
  const navy=M({color:0x13235e,metalness:.35,roughness:.42}),crimson=M({color:0xc4163a,metalness:.3,roughness:.35,emissive:0x5a0716,emissiveIntensity:.5});
  model.add(mesh(new THREE.BoxGeometry(W,H,D),navy,0,H/2,0));
  // ribbon wraps body and lid
  model.add(mesh(new THREE.BoxGeometry(.12,H+.002,D+.012),crimson,0,H/2,0));
  lid.position.set(0,H,-D/2);lidPieces.position.set(0,0,D/2);lid.add(lidPieces);
  lidPieces.add(mesh(new THREE.BoxGeometry(W+.06,.15,D+.06),navy,0,.075,0));
  lidPieces.add(mesh(new THREE.BoxGeometry(.12,.152,D+.062),crimson,0,.075,0));
  lidPieces.add(mesh(new THREE.BoxGeometry(W+.062,.152,.12),crimson,0,.075,0));
  // gold bow: two loops and a knot
  for(const s of [-1,1]){const loop=mesh(new THREE.TorusGeometry(.085,.028,10,18),gold,s*.1,.21,0);loop.rotation.set(Math.PI/2.6,0,s*.7);lidPieces.add(loop);}
  lidPieces.add(mesh(new THREE.SphereGeometry(.05,14,10),gold,0,.18,0));
  // "?" on the front ribbon plaque
  const plaque=mesh(new THREE.CircleGeometry(.11,28),M({color:0x0a1236,metalness:.4,roughness:.4}),0,H*.6,D/2+.004);model.add(plaque);
  const q=mesh(new THREE.PlaneGeometry(.2,.2),qMat,0,H*.6,D/2+.008);model.add(q);
 }else{
  const wood=M({color:0x1d2a63,metalness:.2,roughness:.62}),dark=M({color:0x0e1740,metalness:.3,roughness:.5});
  const red=M({color:0xc4163a,metalness:.45,roughness:.3,emissive:0x5a0716,emissiveIntensity:.6});
  model.add(mesh(new THREE.BoxGeometry(W,H,D),wood,0,H/2,0));
  // planks
  for(const y of [.1,.21,.32])model.add(mesh(new THREE.BoxGeometry(W+.004,.012,D+.004),dark,0,y,0));
  // gold bands + corner caps
  for(const x of [-.27,.27])model.add(mesh(new THREE.BoxGeometry(.07,H+.01,D+.014),gold,x,H/2,0));
  lid.position.set(0,H,-D/2);lidPieces.position.set(0,0,D/2);lid.add(lidPieces);
  // curved lid: half cylinder, axis along X, arc facing up
  const shell=mesh(new THREE.CylinderGeometry(D/2+.02,D/2+.02,W+.02,28,1,false,0,Math.PI).rotateZ(Math.PI/2),wood);lidPieces.add(shell);
  for(const x of [-.27,.27])lidPieces.add(mesh(new THREE.CylinderGeometry(D/2+.034,D/2+.034,.07,28,1,false,0,Math.PI).rotateZ(Math.PI/2),gold,x,0,0));
  // lock plate with "?"
  model.add(mesh(new THREE.BoxGeometry(.2,.2,.03),red,0,H*.86,D/2+.012));
  model.add(mesh(new THREE.BoxGeometry(.17,.17,.034),dark,0,H*.86,D/2+.014));
  model.add(mesh(new THREE.PlaneGeometry(.2,.2),qMat,0,H*.86,D/2+.034));
 }
 // Light beam that rises out of the box as the lid opens (opacity driven by the caller).
 const beam=new THREE.MeshBasicMaterial({color:0xffd36b,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});assets.push(beam);
 model.add(mesh(new THREE.CylinderGeometry(.24,.1,.55,24,1,true),beam,0,H+.3,0));
 model.add(lid);
 return {model,lid,beam};
}
