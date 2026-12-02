import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../app/arena-system.css';
import WorkspaceTools from '../components/arena/WorkspaceTools';
const Q=new URLSearchParams(location.search);const now=Date.now();
const sessions=[{code:'ARN482',title:'رحلة الاستيراد',status:'completed',created_at:new Date(now-86400e3*2).toISOString()},{code:'TRN119',title:'ورشة الشحن',status:'lobby',created_at:new Date(now-3600e3).toISOString()},{code:'OLD001',title:'جلسة قديمة',status:'live',created_at:new Date(now-86400e3*5).toISOString()}];
const report={code:'ARN482',title:'رحلة الاستيراد',players:[{id:'a',name:'منى',employee_id:'1001',team:'البرق',approval:'approved'}],answers:[],events:[],anonymous:[],activities:[],audits:[{action:'start',detail:'{}',created_at:new Date(now-7200e3).toISOString()},{action:'reveal',detail:'3',created_at:new Date(now-7000e3).toISOString()},{action:'next',detail:'2',created_at:new Date(now-6900e3).toISOString()},{action:'finish',detail:'',created_at:new Date(now-6000e3).toISOString()}]};
(window as any).fetch=async(u:any)=>{const s=String(u);const b=/report\?code/.test(s)?report:/sessions/.test(s)?{sessions}:{items:[]};return new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}});};
createRoot(document.getElementById('r')!).render(<WorkspaceTools tab="reports" ar={true} identity={{role:'trainer',owner:'x'}} onBuild={()=>{}} navigate={()=>{}}/>);
if(Q.get('open'))setTimeout(()=>{(document.querySelector('.resource-card .btn.primary') as HTMLElement)?.click();},800);
