import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../app/arena-system.css';
import StageSplash from '../components/arena/StageSplash';
const q=new URLSearchParams(location.search);
// ?still=1 freezes the one-shot entrance animations so headless screenshots are
// deterministic: the canvas rig plus CSS animations starve the compositor under
// --virtual-time-budget and captures land at animation time ~0.
if(q.get('still')){
  const s=document.createElement('style');
  s.textContent='.stage-splash *,.stage-splash *::before,.stage-splash *::after{animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;animation-fill-mode:forwards!important;transition-duration:0s!important}';
  document.head.appendChild(s);
}
createRoot(document.getElementById('r')!).render(<StageSplash type={q.get('t')||'Quiz'} label={q.get('l')||'ساحة المعرفة'} ar={q.get('en')?false:true} onComplete={()=>{}} durationMs={600000} preview/>);
