'use client';
/** Agustín Hönnun Sci-Fi Crate (CC BY), user-provided model. Visuals only:
 * session API remains authoritative for box selection, reveal and scoring. */
import {useEffect,useRef,useState} from 'react';
import {loadArenaCrateGeometry} from './ArenaSciFiCrateGeometry';
import {buildMysteryCrate,type MysteryLook} from './ArenaMysteryCrates';
import './ArenaBoxVault3D.css';
type Props={items:string[];used:number[];active:number;canChoose:boolean;repeatable:boolean;onOpen:(i:number)=>void;ar:boolean;look?:'scifi'|MysteryLook};
export default function ArenaBoxVault3D({items,used,active,canChoose,repeatable,onOpen,ar,look='gift'}:Props){
 const ref=useRef<HTMLDivElement>(null);
 const state=useRef({used,active,canChoose,repeatable,onOpen});
 const [unavailable,setUnavailable]=useState(false);
 state.current={used,active,canChoose,repeatable,onOpen};
 useEffect(()=>{
  const root=ref.current;if(!root||!items.length)return;
  let gone=false,raf=0,renderer:any,select:(e:PointerEvent)=>void=()=>{};
  let startTimer=0,introObserver:MutationObserver|undefined,launched=false;
  const assets:Array<{dispose:()=>void}>=[];
  const coarse=!!window.matchMedia?.('(pointer: coarse)')?.matches;
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const onLost=(e:Event)=>{e.preventDefault();if(!gone)setUnavailable(true);};
  const start=async()=>{
   try{
    const THREE=await import('three');
    try{await document.fonts.load('800 82px Cairo');}catch{/* fall back to system font */}
    const parts=look==='scifi'?await loadArenaCrateGeometry(THREE):[];
    assets.push(...parts.map(x=>x.geometry));
    if(gone)return;
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:!coarse,powerPreference:coarse?'low-power':'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,coarse?1.2:1.6));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.55;
    root.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost',onLost,false);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100);
    scene.add(new THREE.HemisphereLight(0xd8efff,0x0b1e36,2.7));
    const key=new THREE.SpotLight(0xffe0a6,135,30,Math.PI/4,.5,1.7);
    key.position.set(-5,8,9);scene.add(key);
    const teal=new THREE.PointLight(0xe0243f,110,30);
    teal.position.set(5,2,6);scene.add(teal);
    const cyan=new THREE.PointLight(0x4a6fe0,90,30);
    cyan.position.set(-4,-1,7);scene.add(cyan);
    const navy=new THREE.MeshStandardMaterial({color:0x0a1745,metalness:.72,roughness:.33,side:THREE.DoubleSide});
    const blue=new THREE.MeshStandardMaterial({color:0x1b3d9c,metalness:.58,roughness:.31,side:THREE.DoubleSide});
    const gold=new THREE.MeshStandardMaterial({color:0xe8b84a,metalness:.86,roughness:.27,side:THREE.DoubleSide});
    const glow=new THREE.MeshStandardMaterial({color:0xe0243f,metalness:.35,roughness:.22,emissive:0xa81028,emissiveIntensity:1.5,side:THREE.DoubleSide});
    const dark=new THREE.MeshStandardMaterial({color:0x101a3d,metalness:.83,roughness:.31,side:THREE.DoubleSide});
    assets.push(navy,blue,gold,glow,dark);
    const material=(name:string)=>name.startsWith('9Base')?dark:name.startsWith('7Box')?navy:
      name.startsWith('5Chasis')?blue:name.startsWith('4Lights')?glow:
      name.startsWith('1Handle')||name.startsWith('6Edges')?gold:
      name.startsWith('3Cover')?navy:name.startsWith('2Top')?blue:gold;
    const upper=(name:string)=>/^(2Top|4Lights|3Cover|1Handle|6Edges)/.test(name);
    const world=new THREE.Group();scene.add(world);
    const count=items.length,dx=1.95,dy=2.0;
    // Pick the column count from the real stage shape so a wide projector stage gets a wide grid
    // (not a small 3x2 block in the middle of empty space) and every box stays large and apart.
    const stageW=root.clientWidth||960,stageH=root.clientHeight||540;
    let columns=Math.min(5,Math.ceil(Math.sqrt(count*1.5))),best=0;
    for(let c=1;c<=Math.min(count,8);c++){const fit=Math.min(stageW/(c*dx),stageH/(Math.ceil(count/c)*dy));if(fit>best+.5){best=fit;columns=c;}}
    const rows=Math.ceil(count/columns);
    const crates:Array<{root:any;lid:any;rim:any;beam?:any;index:number;open:number;since:number}>=[];
    for(let i=0;i<count;i++){
     const col=i%columns,row=Math.floor(i/columns);
     const chest=new THREE.Group();world.add(chest);
     chest.position.set((col-(Math.min(count,columns)-1)/2)*dx,((rows-1)/2-row)*dy,0);
     const model=new THREE.Group();model.position.y=-.75;model.scale.setScalar(2.15);chest.add(model);
     let lid:any,beam:any;
     if(look==='scifi'){
     // All source meshes are in their original GLB coordinate system.
     lid=new THREE.Group();lid.position.set(0,.603,-.31);model.add(lid);
     const lidPieces=new THREE.Group();lidPieces.position.set(0,-.603,.31);lid.add(lidPieces);
     for(const part of parts){
      const mesh=new THREE.Mesh(part.geometry,material(part.name));
      mesh.userData.boxIndex=i;
      (upper(part.name)?lidPieces:model).add(mesh);
     }
     }else{
      const built=buildMysteryCrate(THREE,look,assets,i);lid=built.lid;beam=built.beam;model.add(...built.model.children);
      model.traverse((o:any)=>{if(o.isMesh)o.userData.boxIndex=i;});
      model.scale.setScalar(2.15);
     }
     const number=document.createElement('canvas');number.width=128;number.height=128;
     const ctx=number.getContext('2d');
     if(ctx){
      ctx.fillStyle=look==='scifi'?'#ffe2a9':'#ffffff';ctx.font='800 82px Cairo,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      if(look!=='scifi'){ctx.lineWidth=14;ctx.strokeStyle='#1a0a24';ctx.lineJoin='round';ctx.strokeText(String(i+1).padStart(2,'0'),64,64);}
      ctx.fillText(String(i+1).padStart(2,'0'),64,64);
      const texture=new THREE.CanvasTexture(number);texture.colorSpace=THREE.SRGBColorSpace;
      const mat=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});
      const badge=new THREE.Sprite(mat);badge.position.set(0,look==='scifi'?-.19:-.6,look==='scifi'?.83:.8);badge.scale.set(look==='scifi'?.5:.4,look==='scifi'?.5:.4,1);
      chest.add(badge);assets.push(texture,mat);
     }
     const rimMat=new THREE.MeshBasicMaterial({color:0xffd45a,transparent:true,opacity:.12,depthWrite:false});
     const rim=new THREE.Mesh(new THREE.RingGeometry(.69,.75,40),rimMat);
     rim.position.z=-.42;chest.add(rim);assets.push(rim.geometry,rimMat);
     crates.push({root:chest,lid,rim,beam,index:i,open:0,since:-1});
    }
    // Opening scene (visual only): rattle, light flash and a gold particle burst on the chosen crate.
    const burstLight=new THREE.PointLight(0xffd36b,0,9);burstLight.position.set(0,0,1.4);scene.add(burstLight);
    const N=90,pPos=new Float32Array(N*3),pVel=new Float32Array(N*3);
    const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
    const pMat=new THREE.PointsMaterial({color:0xffd36b,size:.07,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    const sparks=new THREE.Points(pGeo,pMat);sparks.frustumCulled=false;scene.add(sparks);assets.push(pGeo,pMat);
    let burstAt=-1,burstOrigin=new THREE.Vector3();
    const startBurst=(chest:any,now:number)=>{
     chest.root.updateWorldMatrix(true,false);burstOrigin.set(0,.35,.4).applyMatrix4(chest.root.matrixWorld);
     for(let k=0;k<N;k++){
      const a=Math.random()*Math.PI*2,sp=.8+Math.random()*2.2;
      pPos[k*3]=burstOrigin.x;pPos[k*3+1]=burstOrigin.y;pPos[k*3+2]=burstOrigin.z;
      pVel[k*3]=Math.cos(a)*sp*.55;pVel[k*3+1]=1.2+Math.random()*2.4;pVel[k*3+2]=Math.sin(a)*sp*.5+.6;
     }
     pGeo.attributes.position.needsUpdate=true;burstAt=now;
    };
    // Leave the broadcast floor open: no opaque rectangular placeholder stage.
    const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
    select=(event:PointerEvent)=>{
     const st=state.current;if(!st.canChoose)return;
     const rect=renderer.domElement.getBoundingClientRect();
     pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
     raycaster.setFromCamera(pointer,camera);
     for(const hit of raycaster.intersectObjects(world.children,true)){
      let obj:any=hit.object;
      while(obj&&obj.userData?.boxIndex===undefined)obj=obj.parent;
      const i=obj?.userData?.boxIndex;
      if(Number.isInteger(i)&&(!st.used.includes(i)||st.repeatable)){st.onOpen(i);return;}
     }
    };
    renderer.domElement.addEventListener('pointerup',select);
    let w=0,h=0,previous=performance.now(),frames=0,lastFrame=0;
    const targetFrameMs=coarse?50:34; // Cap to 20/30fps: avoid software-GPU saturation.
    const bounds=new THREE.Box3(),frameCenter=new THREE.Vector3(),frameSize=new THREE.Vector3();
    const draw=(time:number)=>{
     if(gone)return;
     raf=requestAnimationFrame(draw);
     if(document.hidden||document.querySelector('.stage-splash'))return;
     if(time-lastFrame<targetFrameMs)return;
     lastFrame=time;frames++;
     const rw=Math.max(1,root.clientWidth),rh=Math.max(1,root.clientHeight);
     if(rw!==w||rh!==h){w=rw;h=rh;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
     const dt=Math.min(.07,Math.max(0,(time-previous)/1000));previous=time;
     const st=state.current;
     for(const chest of crates){
      const official=st.used.includes(chest.index)||st.active===chest.index;
      const target=official?1:0;
      const isActive=st.active===chest.index;
      if(!isActive)chest.since=-1;else if(chest.since<0&&!reduced&&!st.used.includes(chest.index)){chest.since=time;}
      const t=chest.since>=0?(time-chest.since)/1000:-1;
      if(!reduced&&isActive&&t>=0&&t<1.35){
       // 1) rattle and charge, 2) lid bursts open with a small overshoot, 3) settle.
       if(t<.7){const amp=Math.min(1,t/.25);chest.lid.rotation.x=-.035*Math.sin(t*80)*amp;chest.root.rotation.z=.03*Math.sin(t*64)*amp;chest.root.scale.setScalar(1+.04*(t/.7));
        burstLight.position.set(chest.root.position.x,chest.root.position.y+.3,1.4);burstLight.intensity=18*(t/.7);}
       else{const k=Math.min(1,(t-.7)/.55),c1=1.70158,e=1+(c1+1)*Math.pow(k-1,3)+c1*Math.pow(k-1,2);
        chest.lid.rotation.x=-1.13*e;chest.root.rotation.z=0;chest.root.scale.setScalar(1.04-.04*k);
        if(burstAt<0||time-burstAt>2500){if(t-.7<.05)startBurst(chest,time);}
        burstLight.intensity=90*Math.exp(-(t-.7)*3.2);chest.open=k>=1?1:chest.open;}
      }else{
       chest.root.rotation.z=0;chest.root.scale.setScalar(1);
       chest.open=reduced?target:chest.open+(target-chest.open)*Math.min(1,dt*4.3);
       chest.lid.rotation.x=-1.13*chest.open;
       if(!isActive&&burstLight.intensity>0)burstLight.intensity=Math.max(0,burstLight.intensity-dt*120);
      }
      if(chest.beam)chest.beam.opacity=Math.max(0,Math.min(1,-chest.lid.rotation.x/1.0))*.3;
      chest.root.position.z=st.active===chest.index?.2:0;
      chest.rim.material.opacity=st.active===chest.index?.86:official?.27:.12;
     }
     if(burstAt>=0){
      const age=(time-burstAt)/1000;
      for(let k=0;k<N;k++){pVel[k*3+1]-=3.2*dt;pPos[k*3]+=pVel[k*3]*dt;pPos[k*3+1]+=pVel[k*3+1]*dt;pPos[k*3+2]+=pVel[k*3+2]*dt;}
      pGeo.attributes.position.needsUpdate=true;pMat.opacity=Math.max(0,1-age/1.4);
      if(age>1.5){burstAt=-1;pMat.opacity=0;}
     }
     if(!reduced)world.rotation.y=Math.sin(time*.00032)*.055;
     // Frame the ACTUAL nine-mesh geometry, including the fully opened lid.
     // A fixed grid height cropped the hinge after the prize card shortened
     // the projector viewport. Read world bounds after the server-driven pose.
     world.updateMatrixWorld(true);
     bounds.setFromObject(world);
     bounds.getCenter(frameCenter);bounds.getSize(frameSize);
     const vertical=2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
     const horizontal=vertical*camera.aspect;
     const distance=Math.max(3.5,
       Math.max(frameSize.x/horizontal,frameSize.y/vertical)*1.23+frameSize.z*.55);
     camera.position.set(frameCenter.x,frameCenter.y+(look==='scifi'?0:distance*.07),frameCenter.z+distance);
     camera.lookAt(frameCenter);
     // Browser QA verifies real geometry fits the view after opening.
     if(frames%8===0){
       const faceDistance=distance-frameSize.z/2;
       renderer.domElement.dataset.modelFits=String(
         frameSize.x<=faceDistance*horizontal*.92&&
         frameSize.y<=faceDistance*vertical*.92);
     }
     renderer.render(scene,camera);
    };
    raf=requestAnimationFrame(draw);
   }catch(error){if(!gone){console.warn('Sci-Fi Crate unavailable; using accessible numbered selection.',error);setUnavailable(true);}}
  };
  // The intro also runs a real 3D scene. Never create a second WebGL context
  // while that broadcast intro is playing; this fixes low-powered projectors
  // and software-WebGL Chromium becoming unresponsive before crate selection.
  const startWhenReady=()=>{
   if(gone||launched)return;
   if(document.querySelector('.stage-splash'))return;
   launched=true;introObserver?.disconnect();void start();
  };
  introObserver=new MutationObserver(startWhenReady);
  introObserver.observe(document.body,{childList:true,subtree:true});
  startTimer=window.setTimeout(startWhenReady,150);
  return ()=>{
   gone=true;window.clearTimeout(startTimer);introObserver?.disconnect();
   cancelAnimationFrame(raf);
   if(renderer){renderer.domElement.removeEventListener('pointerup',select);renderer.domElement.removeEventListener('webglcontextlost',onLost);renderer.dispose();renderer.domElement.remove();}
   for(const item of assets)try{item.dispose();}catch{/* release GPU resource */}
  };
 },[items.length,look]);
 return <div data-source-model={look==='scifi'?'agustin-honnun-sci-fi-crate':'procedural-'+look} data-geometry-meshes="9" className={'arena-box3d'+(unavailable?' arena-box3d--lite':'')} role="group" aria-label={ar?'صناديق الجوائز ثلاثية الأبعاد':'3D prize vault'}>
  {!unavailable&&<div className="arena-box3d__scene" aria-hidden="true" ref={ref}/>}
  <div className="arena-box3d__numbers" aria-label={ar?'اختيار الصندوق':'Choose a box'}>
   {items.map((label,i)=>{
    const exhausted=!repeatable&&used.includes(i),chosen=active===i;
    return <button type="button" key={i} className={'arena-box3d__selector'+(chosen?' arena-box3d__selector--active':'')+(exhausted?' arena-box3d__selector--used':'')}
      aria-pressed={chosen} aria-label={(ar?'صندوق رقم ':'Box number ')+(i+1)+(exhausted?(ar?' تم فتحه':' opened'):'')}
      disabled={!canChoose||exhausted} onClick={()=>onOpen(i)}>{String(i+1).padStart(2,'0')}</button>;
   })}
  </div>
  {unavailable&&<span className="arena-box3d__lite-note">{ar?'المجسم غير متاح على الجهاز؛ اختار الصندوق من الأرقام':'3D unavailable. Choose a numbered box.'}</span>}
  {look==='scifi'&&<a className="arena-box3d__credit" href="https://sketchfab.com/3d-models/sci-fi-crate-now-free-8a8f77af0de14630b94d2cda49823a74"
     target="_blank" rel="noopener noreferrer" aria-label="Sci-Fi Crate 3D model by Agustín Hönnun, CC BY">
     Sci-Fi Crate · Agustín Hönnun · CC BY
  </a>}
 </div>;
}
