import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import {ActivityEditor} from '../components/arena/Builder';
import {sample} from '../lib/catalog';
const base:any=sample('Quiz','ar');
const mk=(p:string,c:number)=>({...base,type:'Quiz',prompt:p,options:['أ','ب','ج','د'],correct:c,timer:30,points:1000});
const act:any={...base,questions:[mk('س1',0),mk('س2',1),mk('س3',2)]};
const out=(m:string)=>{document.title+=m+' | ';};
function Host(){return <ActivityEditor ar={true} activity={act} onCancel={()=>{}} onSimulate={()=>{}} onSave={(a:any)=>{out('SAVED questions='+(a.questions?.length)+' prompts='+(a.questions||[]).map((x:any)=>x.prompt).join(','));}}/>;}
createRoot(document.getElementById('r')!).render(<Host/>);
const click=(sel:string,i=0)=>(document.querySelectorAll(sel)[i] as HTMLElement)?.click();
const type=(v:string)=>{const el=document.querySelector('.qs1__card textarea') as HTMLTextAreaElement;const s=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
setTimeout(()=>{type('تعديل 1');click('.qs1__foot .btn.primary');},1000);
setTimeout(()=>{type('تعديل 2');click('.qs1__foot .btn.primary');},1400);
setTimeout(()=>{type('تعديل 3');},1800);
setTimeout(()=>{click('.qs1__save');out('err='+(document.querySelector('.error-banner')?.textContent||'none'));},2200);
