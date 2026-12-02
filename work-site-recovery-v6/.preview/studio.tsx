import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import QuestionStudio from '../components/arena/QuestionStudio';
import {sample} from '../lib/catalog';
const q=new URLSearchParams(location.search);
const base:any=sample(q.get('type')||'Quiz','ar');
const mk=(p:string,o:string[],c:number)=>({...base,type:'Quiz',prompt:p,options:o,correct:c,timer:30,points:1000});
const act={...base,questions:[mk('ما هو الـ HS Code؟',['كود جمركي','رقم فاتورة','اسم ميناء','نوع شحنة'],0),mk('أي مستند يثبت شحن البضاعة؟',['بوليصة الشحن','إيصال','عقد','شهادة'],0),mk('ما هي الفاتورة التجارية؟',['أ','ب','ج','د'],1)]};
createRoot(document.getElementById('r')!).render(<QuestionStudio ar={true} activity={act} onCancel={()=>{}} onSave={()=>{}}/>);
const click=(sel:string,i=0)=>(document.querySelectorAll(sel)[i] as HTMLElement)?.click();
if(q.get('do')==='next')setTimeout(()=>click('.qs1__foot .btn.primary'),1200);
if(q.get('do')==='new')setTimeout(()=>{click('.qs1__foot .btn.primary');setTimeout(()=>click('.qs1__foot .btn.primary'),300);setTimeout(()=>click('.qs1__foot .btn.primary'),600);},1200);
if(q.get('do')==='list')setTimeout(()=>click('.qs1__link'),1200);
if(q.get('do')==='act')setTimeout(()=>click('.qs1__act summary'),1200);
if(q.get('do')==='bank')setTimeout(()=>click('.qs1__bank-pick .qs1__link'),1500);
if(q.get('do')==='bankpick'){setTimeout(()=>click('.qs1__bank-pick .qs1__link'),1500);setTimeout(()=>click('.qs1__bank-panel li button',2),2200);}
if(q.get('do')==='newbank'){setTimeout(()=>{click('.qs1__foot .btn.primary');setTimeout(()=>click('.qs1__foot .btn.primary'),300);setTimeout(()=>click('.qs1__foot .btn.primary'),600);setTimeout(()=>click('.qs1__bank-pick .qs1__link'),1000);setTimeout(()=>click('.qs1__bank-panel li button',1),1500);},1200);}
if(q.get('do')==='actscroll'){setTimeout(()=>click('.qs1__act summary'),1200);setTimeout(()=>{(document.querySelector('.qs1__scroll') as HTMLElement).scrollTop=520;},1800);}
if(q.get('pick'))setTimeout(()=>{(document.querySelector('[class*=qs1] li button') as HTMLElement)?.click();setTimeout(()=>{(document.querySelector('.qs1__link') as HTMLElement)?.click();setTimeout(()=>{const i=document.querySelector('.qs1__bank-panel input') as HTMLInputElement;if(i){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(i,q.get('pick'));i.dispatchEvent(new Event('input',{bubbles:true}));}},300)},400)},1200);
