import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import {ActivityEditor,newSessionActivity} from '../components/arena/Builder';
const q=new URLSearchParams(location.search);
const a=newSessionActivity('Escape Room','ar');
createRoot(document.getElementById('r')!).render(<ActivityEditor ar={true} activity={a} onCancel={()=>{}} onSave={()=>{}}/>);
setTimeout(()=>{(document.querySelectorAll('.editor-steps button')[1] as HTMLElement)?.click();setTimeout(()=>{
 const act=q.get('act');
 if(act==='add'){const b=[...document.querySelectorAll('button')].find(x=>x.textContent?.includes('إضافة لغز')) as HTMLElement;b?.click();}
 if(act==='edit'){(document.querySelector('.puzzle-row button') as HTMLElement)?.click();}
 if(act==='scroll'){(document.querySelector('.room-puzzles-title') as HTMLElement)?.scrollIntoView();}
},400);},1500);
