import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../app/arena-system.css';
import GamePlay from '../components/arena/GamePlay';
const q=new URLSearchParams(location.search);const ar=q.get('lang')!=='en';
// Owner's case: sectors authored with nothing but numbers. The reveal must still
// carry a question or a task, never points alone.
const sectors=[
 {label:'1',kind:'prize',points:200},
 {label:'2',kind:'question',questions:[{type:'Quiz',prompt:ar?'ما أول خطوة في عملية البيع؟':'What is the first step of a sale?',options:['A','B'],correct:0,timer:30}]},
 {label:'3',kind:'challenge'},
 {label:'4',kind:'penalty',points:-100},
 {label:'5',kind:'mystery',points:300},
 {label:'6',kind:'prize',points:150},
 {label:'7',kind:'challenge'},
 {label:'8',kind:'prize',points:250}
];
const idx=Number(q.get('i')||0);
const s:any={
 status:'question',serverNow:Date.now(),clockNow:Date.now(),
 activity:{type:'Wheel of Fortune',prompt:'',sectors,rounds:3},
 players:[{uid:'p1',name:ar?'هدى':'Hoda'}],
 mine:{id:'p1',eligible:true},
 runtime:{phase:'answering'},
 game:{version:1,turn:1,rounds:3,target:'p1',spinTarget:'p1',used:[],
  spin:{id:'s1',startsAt:0,stopsAt:0,revealAt:0,revealed:true,index:idx},
  outcome:{label:sectors[idx].label,kind:sectors[idx].kind,points:sectors[idx].points,detail:undefined}}
};
createRoot(document.getElementById('r')!).render(<GamePlay s={s} ar={ar} host={!!q.get('host')} display={!q.get('host')}
 canAnswer={false} busy={false} onSubmit={()=>{}} onInteract={()=>{}} onControl={()=>{}}/>);
