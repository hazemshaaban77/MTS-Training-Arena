'use client';
import ApprovedArenaLogo from './ApprovedArenaLogo';
import {useEffect,useRef} from 'react';
import {ArrowRight,Clapperboard,FastForward,Sparkles} from 'lucide-react';
import MedallionBurst from './MedallionBurst';
import {introIdentity} from '../../lib/arena-game-identity';
import {gameIntroBeats} from '../../lib/arena-intro-beats';
import {stageAtmosphere} from '../../lib/arena-cinematics';

const normalized=(type:string)=>type==='Spin Wheel'?'Wheel of Fortune':type==='Categorize'?'Meta Plan':type;
export default function StageSplash({type,label,ar,onComplete,durationMs=4600,preview=false}:{
 type:string;label:string;ar:boolean;onComplete:()=>void;durationMs?:number;preview?:boolean}){
 const finishRef=useRef(onComplete);finishRef.current=onComplete;
 useEffect(()=>{const duration=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?Math.min(durationMs,650):durationMs;const id=window.setTimeout(()=>finishRef.current(),duration);return()=>window.clearTimeout(id);},[type,durationMs]);
 const base=normalized(type),theme=stageAtmosphere(base),identity=introIdentity(base);
 const beats=gameIntroBeats[identity.key];
 return <div className={'stage-splash arena-cinematic-intro cinematic-composed arena-intro-real3d stage-splash-'+base.toLowerCase().replace(/[^a-z0-9]+/g,'-')+' cinematic-'+theme+' intro-kind-'+identity.key}
  role="dialog" aria-label={ar?'مقدمة اللعبة':'Game introduction'} aria-modal="false"
  style={{'--intro-duration':durationMs+'ms'} as React.CSSProperties}>
  <div className="cinematic-lights" aria-hidden="true"><i/><i/><i/></div>
  <div className="cinematic-rule cinematic-rule--top" aria-hidden="true"/>
  <section className="splash-center cinematic-center cinematic-layout">
   <header className="cinematic-kicker"><ApprovedArenaLogo placement="intro"/><span className="cinematic-brand-strap" dir="ltr"><Sparkles size={16}/>MTS TRAINING ARENA<Sparkles size={16}/></span></header>
   <div className="cinematic-content-grid">
    <div className="cinematic-visual-zone">
     <div className="cinematic-art-frame arena-intro-world-frame"><MedallionBurst kind={base} ar={ar}/></div>
    </div>
    <div className="cinematic-copy">
     <span className="cinematic-caption" dir={ar?'rtl':'ltr'}>{ar?identity.tagAr:identity.tagEn}</span>
     <h2>{label}</h2>
     <p dir={ar?'rtl':'ltr'}>{ar?identity.introAr:identity.introEn}</p>
     <div className="cinematic-beat-sequence" aria-hidden="true">
      <span className="cinematic-beat-overline" dir="ltr">{beats.overline}</span>
      <div className="cinematic-beat-track">
       {(ar?beats.ar:beats.en).map((name,i)=><span key={i} dir={ar?'rtl':'ltr'} className={'cinematic-beat cinematic-beat-'+i}>
        <b>{String(i+1).padStart(2,'0')}</b>{name}</span>)}
      </div>
     </div>
     <span className="cinematic-start-label"><Clapperboard size={17}/>{preview?
       (ar?'عرض تمهيدي · العداد لم يبدأ':'PRE-ROUND SHOW · TIMER NOT STARTED'):
       (ar?'لحظة انطلاق التحدّي':'THE CHALLENGE BEGINS')}</span>
    </div>
   </div>
   <footer className="cinematic-action">
    <span>{ar?'جاهز تبدأ التحدّي؟':'READY FOR THE CHALLENGE?'}</span>
    <button type="button" onClick={()=>finishRef.current()} className="splash-skip cinematic-skip">
     <FastForward size={15}/>{ar?'تخطي المقدمة':'Skip intro'}<ArrowRight size={15}/>
    </button>
   </footer>
  </section>
  <div className="cinematic-rule cinematic-rule--bottom" aria-hidden="true"/>
  <div className="splash-progress cinematic-progress" aria-hidden="true"/>
 </div>;
}
