import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../app/arena-system.css';
import StageSplash from '../components/arena/StageSplash';
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('r')!).render(<StageSplash type={q.get('t')||'Quiz'} label={q.get('l')||'ساحة المعرفة'} ar={q.get('en')?false:true} onComplete={()=>{}} durationMs={600000} preview/>);
