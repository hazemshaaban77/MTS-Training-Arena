import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import TrainerReadiness from '../components/arena/TrainerReadiness';
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('r')!).render(<div style={{padding:20,background:'#06102a',minHeight:'100vh'}}><TrainerReadiness ar={true} status="ready" players={[]} activityCount={15} connectionOk={true} transport="live" nextActivity="ساحة المعرفة" onRefresh={()=>{}}/></div>);
if(q.get('chk'))setTimeout(()=>{document.querySelectorAll<HTMLInputElement>('.trainer-readiness__check input').forEach((i,n)=>{if(n<Number(q.get('chk')))i.click();});},800);
