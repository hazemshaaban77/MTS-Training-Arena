import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import {OpenBoxExperience} from '../components/arena/ArenaDiscoveryGames';
const a:any={type:'Open the Box',items:['1','2','3','4','5','6'],swap:true,repeatable:false};
const g:any={used:[0],pick:{index:2,swapped:false},swapEnabled:true,target:'p1'};
createRoot(document.getElementById('r')!).render(<div dir="rtl" style={{width:1000,margin:'0 auto'}}><OpenBoxExperience a={a} ar={true} host={true} actor="" usable={true} closed={false} busy={false} g={g} mine={null} s={{players:[{uid:'p1',name:'Ahmed'}]}} onControl={()=>{}} send={()=>{}} questionSlot={null}/></div>);
