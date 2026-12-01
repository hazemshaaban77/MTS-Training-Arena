import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import {ActivityEditor,newSessionActivity} from '../components/arena/Builder';
// @ts-ignore
import {validateActivity} from '../lib/domain.mjs';
const type=new URLSearchParams(location.search).get('type')||'Wheel of Fortune';
let saved:any=null;
createRoot(document.getElementById('r')!).render(<ActivityEditor ar={true} activity={newSessionActivity(type,'ar')} onCancel={()=>{}} onSave={a=>{saved=a;}}/>);
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
function setVal(el:any,v:string){const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));}
const $=(s:string)=>document.querySelector(s) as any,$$=(s:string)=>Array.from(document.querySelectorAll(s)) as any[];
(async()=>{const log:string[]=[];try{
 await wait(1200);$$('.editor-steps button')[1].click();await wait(300);
 const n0=$$('.studio-row').length;
 $$('.studio-add button')[0].click();await wait(300);log.push('rows '+n0+'->'+$$('.studio-row').length);
 $$('.type-pills button').find(b=>b.textContent==='صح أو غلط')?.click();await wait(200);
 setVal($('.studio-step textarea'),'هل الفاتورة التجارية يصدرها البائع؟');await wait(200);
 const radios=$$('input[name="studio-correct"]');radios[0]?.click();await wait(200);
 $$('.studio-add button')[1].click();await wait(300);
 setVal($('.studio-step textarea'),'اشرح خطوة من إجراءات الاستيراد');await wait(200);
 log.push('rows now '+$$('.studio-row').length);
 $$('.editor-steps button')[2].click();await wait(300);
 $$('.modal-footer button').find(b=>/حفظ النشاط/.test(b.textContent))?.click();await wait(500);
 if(!saved)log.push('NOT SAVED '+($('.error-banner')?.textContent||''));
 else{log.push('saved '+saved.type);const s=saved.sectors||[];const last=s.slice(-2);log.push(JSON.stringify(last.map((x:any)=>({k:x.kind,label:x.label,q:x.questions?.[0]?.type,opts:x.questions?.[0]?.options,c:x.questions?.[0]?.correct}))));try{validateActivity(structuredClone(saved));log.push('server validateActivity: OK');}catch(e:any){log.push('server validate FAIL '+e.message);}}
 }catch(e:any){log.push('ERR '+e.message);}
 document.getElementById('out')!.textContent='RESULT\n'+log.join('\n');})();
