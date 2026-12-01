import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import Session from '../components/arena/Session';
import {sample,types as TYPES} from '../lib/catalog';
import "../app/arena-system.css";
localStorage.setItem('arena-player-123456','tok');
const Q=new URLSearchParams(location.search);const mode=Q.get('m')||'lobby',qt=Q.get('t')||'quiz',vw=Q.get('v')||'play',ans=Q.get('a')!=='0';
const base={code:'123456',title:'رحلة الاستيراد | ساحة التعلّم',language:'ar',status:'lobby',current:-1,revision:3,teamMode:false,teamNames:['Lightning','Wave'],queue:Array.from({length:15},(_,i)=>({type:'Quiz',mainType:'Quiz',prompt:'سؤال '+(i+1),timer:30,group:i<7?0:i-6,step:i<7?i:0})),players:Array.from({length:12},(_,i)=>({uid:'u'+i,name:'متدرب '+i,approval:'approved',team:'Wave'})),mine:{employeeId:'e1',name:'Hazem Shaaban',score:0,approval:'approved',eligible:true},runtime:{},serverNow:Date.now()};
const act={type:'Quiz',mainType:'Quiz',prompt:'إيه أول خطوة قبل بدء رحلة الاستيراد؟',options:['إنشاء حساب','شحن البضائع','دفع الرسوم','لا شيء'],timer:30,section:'المرحلة الأولى',points:1000};
const match={type:'Match It',mainType:'Quiz',prompt:'وصّل كل مصطلح بالمعنى المناسب',left:['ACID','B/L','Invoice'],right:['فاتورة تجارية','رقم تعريفي للشحنة','بوليصة شحن'],pairs:[1,2,0],timer:45,points:1000};
const smp=Q.get('s');const sm:any=smp?{...sample(smp),timer:30,points:1000,mainType:TYPES.includes(smp)?smp:'Quiz'}:null;
const act0=sm||(qt==='match'?match:act);
const state:any={...base,...(mode==='lobby'?{}:{status:mode==='question'?'question':'results',current:2,deadline:Date.now()+20000,activity:mode==='question'?act0:qt==='match'?match:{...act,correct:0},keyRevealed:mode==='results',submitted:10,individual:[],teams:[],mine:{...base.mine,answered:ans,answer:qt==='match'?[1,0,2]:1,points:mode==='results'?0:null,correct:mode==='results'?false:null,eligible:true}})};
if(qt==='fin'){state.status='question';state.activity={type:'Ultimate Game Show',mainType:'Ultimate Game Show',showFormat:'championship',prompt:'التحدي الكبير',timer:30};state.mine={...state.mine,id:'e1'};state.players=state.players.map((p:any,i:number)=>i===0?{...p,uid:'e1',name:'Hazem Shaaban'}:p);const st=Q.get('st')||'win';state.show={phase:Q.get('ph')||'casting',winner:'e1',level:0,total:5,ladder:[100,200,300,500,1000],safeLevels:[],usedContestants:[],attempts:[],contestant:null,lastCompleted:{player:Q.get('who')==='other'?'u3':'e1',cleared:st==='win'?5:3,status:st==='win'?'champion':st==='out'?'eliminated':'withdrawn',earned:st==='win'?1000:300},question:null,lifelines:[],eliminatedChoices:[]};}
if(mode==='done'){state.status='completed';state.current=14;state.individual=Array.from({length:9},(_,i)=>({uid:i===3?'e1':'u'+i,id:i===3?'e1':'u'+i,name:i===3?'Hazem Shaaban':'متدرب '+i,score:9000-i*800,rank:i+1,correct:12-i}));state.mine={...state.mine,id:'e1',uid:'e1',score:6600};state.activity=null;state.teams=[];}
(window as any).fetch=async(u:any)=>{const s=String(u);const body=/branding/.test(s)?{}:/state/.test(s)?state:{};return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});};
createRoot(document.getElementById('r')!).render(<Session ar={true} view={vw as any} code="123456" navigate={()=>{}} toggleLanguage={()=>{}}/>);
setTimeout(()=>{const o:string[]=[];const sh=document.querySelector('.session-shell') as HTMLElement;
 o.push('win '+innerWidth+'x'+innerHeight+' docScroll '+document.documentElement.scrollHeight+' bodyScroll '+document.body.scrollHeight);
 const walk=(e:Element,d:number)=>{if(d>3)return;Array.from(e.children).forEach(c=>{const h=c as HTMLElement,r=h.getBoundingClientRect();o.push(' '.repeat(d)+h.tagName+'.'+String(h.className).slice(0,40)+' top'+Math.round(r.top)+' h'+Math.round(r.height)+' sh'+h.scrollHeight);walk(c,d+1);});};
 if(sh){o.push('shell h'+sh.getBoundingClientRect().height+' sh'+sh.scrollHeight);walk(sh,0);}
 const p=document.createElement('pre');p.id='metrics';p.textContent=o.join('\n');document.body.appendChild(p);},6000);
