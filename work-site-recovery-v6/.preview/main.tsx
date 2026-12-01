import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import ArenaChampionship from '../components/arena/ArenaChampionship';
const q=new URLSearchParams(location.search);
const phase=q.get('phase')||'answering',ar=q.get('lang')!=='en',role=q.get('role')||'display',sel=q.get('audience')==='1';
const now=Date.now();
const ladder=[100,200,300,500,1000,2000,4000,8000,16000,32000,64000,125000];
const show:any={phase,contestant:'p1',level:6,total:12,ladder,safeLevels:[6,10],lifelines:['fifty'],eliminatedChoices:[1,3],canWithdraw:true,
 question:{prompt:ar?'أي مستند يثبت بلد منشأ البضاعة للاستفادة من التعريفة التفضيلية؟':'Which document proves the origin of goods for a preferential tariff?',
 options:ar?['بوليصة الشحن','فاتورة تجارية','شهادة المنشأ','قائمة التعبئة']:['Bill of lading','Commercial invoice','Certificate of origin','Packing list']},
 audienceOpen:sel,audienceCount:40,audienceVotes:[4,2,26,8],attempts:[{id:'a1',player:'p2',status:'eliminated',earned:1000},{id:'a2',player:'p3',status:'withdrawn',earned:4000}],
 usedContestants:['p2','p3'],winner:'p1',lastCompleted:{player:'p1',earned:125000,status:'champion'},revealAt:now+2000};
const s:any={status:'question',players:[{uid:'p1',name:ar?'أحمد محمد':'Ahmed M.',approval:'approved'},{uid:'p2',name:'Sara',approval:'approved'},{uid:'p3',name:'Omar',approval:'approved'}],
 show,deadline:now+24000,clockNow:now,serverNow:now,mine:role==='actor'?{id:'p1',approval:'approved'}:null};
createRoot(document.getElementById('r')!).render(<div style={{padding:role==='actor'?8:20,maxWidth:role==='actor'?390:1240,margin:'0 auto',background:'#02071a'}}>
 <ArenaChampionship s={s} ar={ar} host={false} display={role==='display'} busy={false} onControl={()=>{}} onInteract={()=>{}}/></div>);
