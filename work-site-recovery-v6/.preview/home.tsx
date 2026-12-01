import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import ArenaApp from '../components/arena/App';
const now=Date.now();
const sessions=[{code:'ARN482',title:'رحلة الاستيراد | ساحة التعلّم',status:'live',participants:18,players:18,created_at:new Date(now).toISOString().slice(0,0)+now-3600e3,activities:6,queue:[]},{code:'TRN119',title:'ورشة الشحن البحري',status:'ready',participants:0,createdAt:now-86400e3,queue:[]},{code:'OLD771',title:'جلسة سابقة',status:'completed',participants:24,createdAt:now-5*86400e3,queue:[]}];
(window as any).fetch=async(u:any)=>{const s=String(u);const body=/branding/.test(s)?{mts:'/mts-transparent.png',training:'/training-transparent.png',primary:'#218e5b',blue:'#176aa4',navy:'#0c2545'}:/\/me($|\?)/.test(s)?{authenticated:true,name:'حازم شعبان',email:'trainer@example.com',owner:'preview'}:/sessions/.test(s)?{sessions}:{items:[],sessions:[]};return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});};
createRoot(document.getElementById('r')!).render(<ArenaApp/>);
const tabN=Number(new URLSearchParams(location.search).get('tab')||0);
if(tabN)setTimeout(()=>{(document.querySelectorAll('.sidebar nav button, .sidebar nav a')[tabN] as HTMLElement)?.click();},2600);
if(new URLSearchParams(location.search).get('builder'))setTimeout(()=>{(document.querySelector('.page-heading .btn.primary') as HTMLElement)?.click();},1200);
{const e=Number(new URLSearchParams(location.search).get('edit')||-1);if(e>=0)setTimeout(()=>{(document.querySelectorAll('svg.lucide-pencil')[e]?.closest('button') as HTMLElement)?.click();},3000);}
{const st=Number(new URLSearchParams(location.search).get('step')||0);if(st>0)setTimeout(()=>{(document.querySelectorAll('.editor-steps button')[st-1] as HTMLElement)?.click();},4500);}
if(new URLSearchParams(location.search).get('review'))setTimeout(()=>{(Array.from(document.querySelectorAll('.modal-footer button')).find(b=>/مراجعة/.test(b.textContent||'')) as HTMLElement)?.click();},3500);

setTimeout(()=>{(Array.from(document.querySelectorAll('button')).find(b=>/دخول مساحة المدرب/.test(b.textContent||'')) as HTMLElement)?.click();},700);
