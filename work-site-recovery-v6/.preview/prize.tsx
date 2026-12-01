import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import '../components/arena/ArenaHomeNeon.css';
import ArenaPrizeBoard from '../components/arena/ArenaPrizeBoard';
import ArenaVictory from '../components/arena/ArenaVictory';
const s={prizes:['سماعة لاسلكية','شهادة تقدير + هدية','شهادة تقدير'],teamMode:false,individual:[{name:'سارة أحمد',score:8400,rank:1},{name:'محمود علي',score:7200,rank:2},{name:'نور حسن',score:6100,rank:3}]};
createRoot(document.getElementById('r')!).render(<div className="arena-app" dir="rtl"><div className="final-stage"><ArenaPrizeBoard s={s} ar={true}/></div></div>);
