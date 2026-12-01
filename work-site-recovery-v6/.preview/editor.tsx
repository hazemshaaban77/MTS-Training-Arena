import {createRoot} from 'react-dom/client';
import '../app/arena-system.css';import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import {ActivityEditor,newSessionActivity} from '../components/arena/Builder';
const q=new URLSearchParams(location.search);
const a=newSessionActivity(q.get('type')||'Wheel of Fortune','ar');
createRoot(document.getElementById('r')!).render(<ActivityEditor ar={true} activity={a} onCancel={()=>{}} onSave={()=>{}}/>);
const st=Number(q.get('step')||1),sel=Number(q.get('sel')||0);
setTimeout(()=>{(document.querySelectorAll('.editor-steps button')[st-1] as HTMLElement)?.click();setTimeout(()=>{(document.querySelectorAll('.studio-row')[sel] as HTMLElement)?.click();},300);},1500);
