import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import ArenaWheel3D from '../components/arena/ArenaWheel3D';
const q=new URLSearchParams(location.search);const ar=q.get('lang')!=='en';
const numeric=!!q.get('numeric');
const labels=numeric?['1','2','3','4','5','6','7','8']:ar?['100 نقطة','سؤال سريع','جائزة','تحدي','250 نقطة','سؤال','نقطتان','مفاجأة']:['100 pts','Quick Q','Prize','Challenge','250 pts','Question','Double','Mystery'];
const kinds=['prize','question','prize','challenge','prize','question','prize','mystery'];
createRoot(document.getElementById('r')!).render(<div style={{width:1280,margin:'0 auto'}}><ArenaWheel3D sectors={labels.map((l,i)=>({label:l,kind:kinds[i]}))} spin={null} serverNow={Date.now()} canSpin={true} onSpin={()=>{}} ar={ar} countdown={0} onUnavailable={()=>console.log('UNAVAILABLE')}/></div>);
