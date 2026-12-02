import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../app/arena-system.css';
import WorkspaceTools from '../components/arena/WorkspaceTools';
const Q=new URLSearchParams(location.search);
(window as any).fetch=async()=>new Response(JSON.stringify({items:[{id:'u1',title:'سؤال خاص بي',kind:'question',visibility:'personal',payload:{type:'Quiz',prompt:'ما هو الـ HS Code؟'},version:1}]}),{status:200,headers:{'Content-Type':'application/json'}});
createRoot(document.getElementById('r')!).render(<WorkspaceTools tab="questions" ar={true} identity={{role:'trainer',owner:'x'}} onBuild={()=>{}} navigate={()=>{}}/>);
setTimeout(()=>{const b=Array.from(document.querySelectorAll('.pack-section .type-pills button'))[+(Q.get('i')||0)] as HTMLElement;b?.click();},700);
