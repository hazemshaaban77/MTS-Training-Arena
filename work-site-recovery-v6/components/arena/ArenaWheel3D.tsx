'use client';
/**
 * Arena Crown Wheel • authentic extruded WebGL geometry, metallic mechanics and
 * original authored Arabic/English sector labels. Rendering only: the Worker
 * owns spin timing, selected sector, scores and the trainer's judging.
 */
import {useEffect,useRef} from 'react';
import {siteAsset} from '../../lib/site-path';
import {TAU,sectorAngle,forwardSweep,easedStop,wheelClock} from '../../lib/arena-wheel3d-math';
import {sectorFace} from '../../lib/wheel-sectors';
import './ArenaWheel3D.css';
type Sector={label?:string;kind?:string};
type Spin={id?:string;startsAt?:number;stopsAt?:number;index?:number;revealed?:boolean};
type Props={sectors:Sector[];spin?:Spin|null;serverNow:number;canSpin:boolean;onSpin:()=>void;ar:boolean;countdown:number;onUnavailable:()=>void};
// "Red carnival" look chosen by the owner: red, cream and blue sectors, brass rim.
const carnival=[0xd9262d,0xf6ead0,0x1d4ed8,0xf6ead0];
const isCream=(i:number)=>i%carnival.length===1||i%carnival.length===3;
const kindIcons:Record<string,string>={question:'?',prize:'★',penalty:'↺',mystery:'✦',challenge:'◆'};
export default function ArenaWheel3D({sectors,spin,serverNow,canSpin,onSpin,ar,countdown,onUnavailable}:Props){
 const mount=useRef<HTMLDivElement>(null);
 const spinRef=useRef(spin),clockRef=useRef({serverNow,at:0}),failRef=useRef(onUnavailable);
 spinRef.current=spin;failRef.current=onUnavailable;
 useEffect(()=>{clockRef.current={serverNow,at:performance.now()};},[serverNow]);
 const sectorsKey=JSON.stringify(sectors.map(s=>[s.label,s.kind]));
 useEffect(()=>{
  const root=mount.current;
  if(!root||sectors.length<2||sectors.length>20){failRef.current();return;}
  let raf=0,removed=false,renderer:any;
  const disposables:Array<{dispose:()=>void}>=[];
  const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const coarse=!!window.matchMedia?.('(pointer: coarse)')?.matches;
  let onLost:(e:Event)=>void=()=>{};
  const initialize=async()=>{
   try{
    const THREE=await import('three');
    try{await Promise.all([document.fonts.load('700 47px Cairo'),document.fonts.load('800 95px Cairo')]);}catch{/* fall back to system font */}
    if(removed)return;
    // WebGLRenderer probes support itself. Avoid allocating a second GPU context.
    renderer=new THREE.WebGLRenderer({antialias:!coarse,alpha:true,powerPreference:coarse?'low-power':'high-performance'});
    const gl=renderer.getContext();
    const debugInfo=gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName=debugInfo?String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)||''):'';
    const software=/(swiftshader|llvmpipe|software)/i.test(rendererName);
    // Preserve native quality on GPU, avoid freezing projector screens on
    // software WebGL (CI, remote desktops, low-power browser environments).
    renderer.setPixelRatio(software?.82:Math.min(window.devicePixelRatio||1,coarse?1.2:1.5));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    const canvas=renderer.domElement;
    try{
      const {RoomEnvironment}=await import('three/examples/jsm/environments/RoomEnvironment.js');
      if(removed)return;
      const pmrem=new THREE.PMREMGenerator(renderer);
      const envTexture=pmrem.fromScene(new RoomEnvironment(),.04).texture;
      envTexture.colorSpace=THREE.LinearSRGBColorSpace;
      pmrem.dispose();
      disposables.push(envTexture);
      (renderer as any).__envTexture=envTexture;
    }catch{/* reflections are optional */}
    canvas.setAttribute('aria-hidden','true');
    root.appendChild(canvas);
    const scene=new THREE.Scene();
    if((renderer as any).__envTexture){scene.environment=(renderer as any).__envTexture;(scene as any).environmentIntensity=.18;}
    const camera=new THREE.PerspectiveCamera(34,1,.1,100);
    camera.position.set(0,-.15,11.7);
    scene.add(new THREE.HemisphereLight(0xffe9d6,0x2a0a12,1.0));
    const key=new THREE.SpotLight(0xffdfac,85,40,Math.PI/4,.58,1.9);
    key.position.set(-4,5,9);scene.add(key);
    const rimLight=new THREE.PointLight(0xff9a6b,100,30);
    rimLight.position.set(4,-1.2,6.5);scene.add(rimLight);
    const backLight=new THREE.PointLight(0xff4d6d,70,30);
    backLight.position.set(-5,-1.5,2.2);scene.add(backLight);
    const brass=new THREE.MeshStandardMaterial({color:0xc99b55,metalness:.86,roughness:.28});
    const bright=new THREE.MeshStandardMaterial({color:0xfce2a3,metalness:.62,roughness:.18,emissive:0x97601e,emissiveIntensity:.28});
    const bronze=new THREE.MeshStandardMaterial({color:0x4c3a2b,metalness:.84,roughness:.32});
    const graphite=new THREE.MeshStandardMaterial({color:0x0d1b2b,metalness:.78,roughness:.31});
    const sapphire=new THREE.MeshStandardMaterial({color:0x5a0f1c,metalness:.62,roughness:.3,emissive:0x6b1020,emissiveIntensity:.27});
    const halo=new THREE.MeshBasicMaterial({color:0xffc857});
    const steel=new THREE.MeshStandardMaterial({color:0x7e9baa,metalness:.87,roughness:.33});
    disposables.push(brass,bright,bronze,graphite,sapphire,halo,steel);
    const stage=new THREE.Group();stage.position.y=.29;scene.add(stage);
    const tilt=new THREE.Group();tilt.rotation.x=-.095;stage.add(tilt);
    const wheel=new THREE.Group();tilt.add(wheel);
    const mesh=(geo:any,mat:any,parent:any,x=0,y=0,z=0)=>{
      const item=new THREE.Mesh(geo,mat);item.position.set(x,y,z);parent.add(item);disposables.push(geo);return item;
    };
    const ring=(r:number,t:number,z:number,mat:any,parent=wheel)=>{
      mesh(new THREE.TorusGeometry(r,t,12,144),mat,parent,0,0,z);
    };
    // Heavy mechanical housing: cylinder axis faces the audience.
    const shell=mesh(new THREE.CylinderGeometry(2.49,2.49,.50,112),graphite,wheel,0,0,-.12);
    shell.rotation.x=Math.PI/2;
    const back=mesh(new THREE.CylinderGeometry(2.61,2.61,.25,112),bronze,wheel,0,0,-.31);
    back.rotation.x=Math.PI/2;
    const step=TAU/sectors.length;
    for(let i=0;i<sectors.length;i++){
      const from=Math.PI/2-(i-.5)*step;
      const to=Math.PI/2-(i+.5)*step;
      const shape=new THREE.Shape();shape.moveTo(0,0);
      const count=Math.max(7,Math.ceil(48/sectors.length));
      for(let j=0;j<=count;j++){
        const a=from+(to-from)*j/count;
        shape.lineTo(Math.cos(a)*2.30,Math.sin(a)*2.30);
      }
      shape.closePath();
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelThickness:.016,bevelSize:.012,bevelSegments:2,steps:1});
      const color=carnival[i%carnival.length];
      const material=new THREE.MeshPhysicalMaterial({color,roughness:.34,metalness:.08,clearcoat:.85,clearcoatRoughness:.18,side:THREE.DoubleSide});
      disposables.push(material);
      mesh(geometry,material,wheel,0,0,.10);
      const edge=new THREE.Mesh(new THREE.BoxGeometry(.024,2.19,.055),brass);
      edge.rotation.z=-(i-.5)*step;
      edge.position.set(Math.sin((i-.5)*step)*1.095,Math.cos((i-.5)*step)*1.095,.375);
      wheel.add(edge);disposables.push(edge.geometry);
      const mid=Math.PI/2-i*step;
      // Canvas supports connected Arabic glyphs; labels come from the authored game.
      const labelText=sectorFace(sectors[i] as any,ar);
      const canPrintFull=sectors.length<=10;
      const face=document.createElement('canvas');face.width=512;face.height=256;
      const ctx=face.getContext('2d');
      if(ctx){
        ctx.clearRect(0,0,512,256);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction=ar?'rtl':'ltr';
        ctx.shadowColor=isCream(i)?'#ffffff88':'#2a0509';ctx.shadowBlur=isCream(i)?4:10;
        ctx.fillStyle=isCream(i)?'#2a0408':'#ffffff';ctx.lineJoin='round';ctx.lineWidth=isCream(i)?5:9;ctx.strokeStyle=isCream(i)?'#fff8e8':'#4a0710';ctx.font='bold 56px Cairo,sans-serif';
        const symbol=kindIcons[sectors[i].kind||'']||'✦';
        ctx.font='bold 91px Cairo,sans-serif';ctx.strokeText(symbol,256,60);ctx.fillText(symbol,256,60);
        // Every sector prints its question or task. A bare sector number is not
        // something the room can play, so the face falls back to the sector's
        // question, its task text or its kind default (lib/wheel-sectors).
        const maxRows=canPrintFull?2:1,base=canPrintFull?62:44,limit=canPrintFull?455:400,top=canPrintFull?145:171;
        const words=labelText.split(/\s+/),rows:string[]=[];let line='';
        ctx.font='800 '+base+'px Cairo,sans-serif';
        for(const word of words){
          const candidate=line?line+' '+word:word;
          if(ctx.measureText(candidate).width>420&&line){rows.push(line);line=word;}else line=candidate;
        }
        if(line)rows.push(line);
        if(rows.length>maxRows)rows[maxRows-1]=rows.slice(maxRows-1).join(' ').slice(0,18)+'…';
        rows.slice(0,maxRows).forEach((row,index)=>{
          let size=base;ctx.font='bold '+size+'px Cairo,sans-serif';
          while(size>22&&ctx.measureText(row).width>limit){size-=2;ctx.font='bold '+size+'px Cairo,sans-serif';}
          ctx.strokeText(row,256,top+index*(canPrintFull?65:0));ctx.fillText(row,256,top+index*(canPrintFull?65:0));
        });
        const texture=new THREE.CanvasTexture(face);texture.colorSpace=THREE.SRGBColorSpace;
        const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,toneMapped:false});
        const sprite=new THREE.Sprite(material);sprite.position.set(Math.cos(mid)*1.47,Math.sin(mid)*1.47,.8);
        const spriteWidth=sectors.length<=6?1.45:sectors.length<=8?1.62:.9;
        sprite.scale.set(spriteWidth,spriteWidth*.50,1);
        wheel.add(sprite);disposables.push(texture,material);
      }
      // Raised golden outer marker, like machined numbered arcade wheels.
      const pin=mesh(new THREE.SphereGeometry(.057,10,8),bright,wheel,Math.cos(mid)*2.16,Math.sin(mid)*2.16,.43);
      pin.scale.z=.60;
    }
    // Deep, brightly polished crown bezel and teal machined concentric rail.
    ring(2.46,.13,.29,brass);
    ring(2.51,.042,.35,bright);
    ring(2.32,.027,.39,steel);
    ring(2.59,.048,.15,graphite);
    ring(2.62,.021,.09,steel);
    ring(2.66,.018,-.10,halo,tilt);
    const bulbs=60,orbGeo=new THREE.SphereGeometry(.041,9,7);
    const lightMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffca78,emissiveIntensity:.38,roughness:.16});
    const bulbsMesh=new THREE.InstancedMesh(orbGeo,lightMaterial,bulbs);
    const dummy=new THREE.Object3D();
    for(let i=0;i<bulbs;i++){
      const a=TAU*i/bulbs;
      dummy.position.set(Math.sin(a)*2.49,Math.cos(a)*2.49,.43);
      dummy.scale.setScalar(i%5===0?1.25:1);
      dummy.updateMatrix();bulbsMesh.setMatrixAt(i,dummy.matrix);
    }
    bulbsMesh.instanceMatrix.needsUpdate=true;wheel.add(bulbsMesh);
    const ledGold=new THREE.Color(0xffdf99),ledTeal=new THREE.Color(0xff8f7a),ledDim=new THREE.Color(0x5a3a30);
    let ledPhase=-1;
    disposables.push(orbGeo,lightMaterial);
    // The true approved Arena logo must STAY UPRIGHT when the prize wheel spins.
    // Mount this mechanical hub to the stationary stage (same parent as pointer),
    // while colored sectors, LEDs and outer frame remain on the rotating wheel.
    const hub=mesh(new THREE.CylinderGeometry(.77,.77,.40,80),brass,stage,0,0,.48);hub.rotation.x=Math.PI/2;
    const cream=new THREE.MeshStandardMaterial({color:0xf6ead0,metalness:.1,roughness:.5});disposables.push(cream);
    const inset=mesh(new THREE.CylinderGeometry(.68,.68,.07,80),cream,stage,0,0,.73);inset.rotation.x=Math.PI/2;
    const hubRim=mesh(new THREE.TorusGeometry(.69,.035,8,64),bright,stage,0,0,.77);
    const approvedLogo=new THREE.TextureLoader().load(siteAsset('/e2-preview/assets/arena-logo-safe-margin.png'));
    approvedLogo.colorSpace=THREE.SRGBColorSpace;
    const approvedLogoMat=new THREE.MeshBasicMaterial({map:approvedLogo,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const approvedBadge=mesh(new THREE.PlaneGeometry(1.17,.68),approvedLogoMat,stage,0,0,.82);
    approvedBadge.renderOrder=3;
    disposables.push(approvedLogo,approvedLogoMat);
    // Jewelled fixed top pointer: it does not rotate with the game sectors.
    const pointerShape=new THREE.Shape();
    pointerShape.moveTo(-.28,2.92);pointerShape.lineTo(.28,2.92);
    pointerShape.lineTo(.18,2.66);pointerShape.lineTo(0,2.38);
    pointerShape.lineTo(-.18,2.66);pointerShape.closePath();
    const pointerMat=bright.clone();disposables.push(pointerMat);
    const pointer=mesh(new THREE.ExtrudeGeometry(pointerShape,{depth:.16,bevelEnabled:true,bevelSegments:2,bevelSize:.025,bevelThickness:.035}),pointerMat,stage,0,0,.81);
    const jewel=mesh(new THREE.OctahedronGeometry(.16,0),new THREE.MeshStandardMaterial({color:0xf0444a,metalness:.28,roughness:.10,emissive:0x8d0c1b,emissiveIntensity:.23}),stage,0,2.78,1.03);
    disposables.push(jewel.material);
    jewel.scale.y=.85;
    // Sculpted stand / base with stage halo.
    const pole=mesh(new THREE.CylinderGeometry(.13,.23,1.1,20),graphite,stage,0,-2.85,-.55);
    const foot=mesh(new THREE.CylinderGeometry(1.72,1.89,.27,64),bronze,stage,0,-3.42,-.37);
    const plate=mesh(new THREE.CylinderGeometry(1.59,1.72,.12,64),graphite,stage,0,-3.26,-.37);
    const footRing=mesh(new THREE.TorusGeometry(1.70,.054,10,92),bright,stage,0,-3.30,-.06);
    footRing.rotation.x=Math.PI/2;
    const plinth=mesh(new THREE.BoxGeometry(1.25,.39,.79),sapphire,stage,0,-2.88,-.29);
    const plinthTrim=mesh(new THREE.BoxGeometry(1.38,.06,.86),brass,stage,0,-2.68,-.29);
    const steelCollar=mesh(new THREE.CylinderGeometry(.18,.18,.16,24),steel,stage,0,-2.35,-.54);
    steelCollar.rotation.x=Math.PI/2;
    const arc=mesh(new THREE.TorusGeometry(3.02,.017,8,100,Math.PI*1.25),halo,scene,0,-.03,-2.1);
    arc.rotation.z=Math.PI*.34;
    let angle=0,spinId='',lastFrame=performance.now(),lastTick=0,tickGlow=0;
    let finish:{start:number;from:number;to:number;ms:number}|null=null;
    let width=0,height=0,frames=0,lastDraw=0;
    const resize=()=>{
      const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);
      if(w===width&&h===height)return;
      width=w;height=h;renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.fov=w<520?39:34;
      camera.position.z=w<520?16.3:w<850?14.1:11.7;
      camera.updateProjectionMatrix();
    };
    onLost=(e:Event)=>{e.preventDefault();failRef.current();};
    canvas.addEventListener('webglcontextlost',onLost,false);
    const render=(frame:number)=>{
      if(removed)return;
      raf=requestAnimationFrame(render);
      if(document.hidden)return;
      // Render budget limits apply only to software rasterizers and coarse
      // pointer devices. The signed spin deadline always comes from Worker time.
      if((software||coarse)&&frame-lastDraw<(software?95:32))return;
      lastDraw=frame;
      resize();
      // Match time spent between throttled software frames; otherwise a 95ms
      // update advances only 55ms of rotation and looks unnaturally slow.
      const dt=Math.min(software?.12:.055,Math.max(0,(frame-lastFrame)/1000));lastFrame=frame;
      const current=spinRef.current;
      const now=wheelClock(clockRef.current.serverNow,clockRef.current.at,frame);
      if(current?.id!==spinId){spinId=current?.id||'';finish=null;lastTick=Math.floor(angle/step);}
      if(current?.id){
        if(now<(current.startsAt||0)){/* real server countdown, no early spin */}
        else if(current.revealed&&Number.isInteger(current.index)&&current.index!>=0&&current.index!<sectors.length){
          if(!finish){
            const to=sectorAngle(current.index!,sectors.length);
            finish={start:frame,from:angle,to:angle+forwardSweep(angle,to),ms:reduced?0:680};
          }
          angle=finish.from+(finish.to-finish.from)*easedStop(finish.ms?(frame-finish.start)/finish.ms:1);
        }else if(!current.revealed){
          // Spin without knowing the outcome; final alignment only after the signed reveal.
          const duration=Math.max(1,(current.stopsAt||now+1)-(current.startsAt||now));
          const progress=Math.max(0,Math.min(1,(now-(current.startsAt||now))/duration));
          // Kinetic feel: immediate acceleration, then progressive mechanical drag.
          const speed=reduced?1.1:2.15+11.7*Math.pow(1-progress,1.32);
          angle+=dt*speed;
          const sectorTick=Math.floor((angle+step*.5)/step);
          if(sectorTick!==lastTick){lastTick=sectorTick;tickGlow=1;}
        }
      }
      wheel.rotation.z=angle;
      // Gentle moving LED chase. Instance colours are updated only ~4 times/s,
      // so one shared GPU mesh provides all lamps on low-power phones.
      const phase=Math.floor(now/260);
      if(phase!==ledPhase){
        ledPhase=phase;
        for(let i=0;i<bulbs;i++){
          const k=(i+phase)%9;
          bulbsMesh.setColorAt(i,k===0?ledGold:k===1?ledTeal:ledDim);
        }
        if(bulbsMesh.instanceColor)bulbsMesh.instanceColor.needsUpdate=true;
      }
      tickGlow=Math.max(0,tickGlow-dt*6.5);
      pointerMat.emissiveIntensity=.23+tickGlow*.9;
      if(!reduced&&!coarse)stage.rotation.y=-.035+Math.sin(frame*.00027)*.028;
      if(!reduced)key.intensity=84+5*Math.sin(frame*.0016);
      camera.lookAt(0,-.23,0);
      renderer.render(scene,camera);
    };
    resize();raf=requestAnimationFrame(render);
   }catch(error){
    if(!removed){console.warn('Arena Crown Wheel: WebGL unavailable; original wheel restored.',error);failRef.current();}
   }
  };
  void initialize();
  return ()=>{removed=true;cancelAnimationFrame(raf);
   if(renderer){renderer.domElement.removeEventListener('webglcontextlost',onLost);renderer.dispose();renderer.domElement.remove();}
   for(const asset of disposables)try{asset.dispose();}catch{/* dispose resource */}
  };
 },[sectorsKey]);
 return <div className="arena-wheel3d arena-wheel3d--crown" data-testid="arena-wheel3d" aria-label={ar?'عجلة الحظ الملكية ثلاثية الأبعاد':'Arena Crown 3D Wheel'}>
  <div className="arena-wheel3d__broadcast-wings" aria-hidden="true"/>
  <div className="arena-wheel3d__broadcast-truss" aria-hidden="true"/>
  <div className="arena-wheel3d__broadcast-floor" aria-hidden="true"/>
  <div className="arena-wheel3d__canvas" ref={mount} aria-hidden="true"/>
  <div className="arena-wheel3d__ambient" aria-hidden="true"/>
  <button type="button" className="arena-wheel3d__tap" disabled={!canSpin}
   aria-label={ar?'اضغط على مجسم عجلة الحظ لبدء اللف':'Tap the Arena Crown 3D wheel to spin'}
   title={ar?'لف عجلة الحظ':'Spin the wheel'} onClick={onSpin}/>
  {countdown>0&&countdown<=3&&<div className="arena-wheel3d__countdown" aria-live="polite">{countdown}</div>}
  <div className="arena-wheel3d__status">MTS · LUXURY ESPORTS WHEEL</div>
  <div className="arena-wheel3d__pill">{canSpin?(ar?'المس العجلة لبدء التحدي':'TOUCH THE WHEEL TO SPIN'):(spin&&!spin.revealed?(countdown>0?(ar?'لحظة الحسم تبدأ بعد العد التنازلي':'COUNTDOWN TO THE SPIN'):(ar?'لحظة الحظ… العجلة بتلف':'THE WHEEL IS SPINNING…')):(ar?'عجلة الحظ':'FORTUNE WHEEL'))}</div>
 </div>;
}
