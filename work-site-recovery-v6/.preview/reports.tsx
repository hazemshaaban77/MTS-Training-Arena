import {createRoot} from 'react-dom/client';
import '../app/globals.css';import '../components/arena/ArenaPrizeBoard.css';
import MyReport from '../components/arena/MyReport';
import ReportFocus from '../components/arena/ReportFocus';
const mine={title:'ورشة الاستيراد',points:3000,player:{name:'منى',team:'البرق'},rounds:[
 {round:0,type:'Quiz',prompt:'ما هو الـ HS Code؟',options:['كود جمركي','رقم فاتورة','اسم ميناء'],correctIndex:0,answer:0,correct:1,points:1000},
 {round:1,type:'Quiz',prompt:'أي مستند يثبت شحن البضاعة؟',options:['بوليصة الشحن','إيصال','عقد'],correctIndex:0,answer:2,correct:0,points:0,explanation:'بوليصة الشحن هي المستند اللي بيثبت استلام الناقل للبضاعة.'},
 {round:2,type:'Quiz',prompt:'ما هي الفاتورة التجارية؟',options:['أ','ب'],correctIndex:1,answer:1,correct:1,points:2000}]};
const mk=(q:string,rounds:number[][])=>({title:'ورشة الاستيراد',code:'123456',players:[{id:'a',name:'منى',approval:'approved'},{id:'b',name:'كريم',approval:'approved'}],activities:[{type:'Quiz',prompt:'ما هو الـ HS Code؟',options:['a','b'],correct:0},{type:'Quiz',prompt:'أي مستند يثبت شحن البضاعة؟',options:['a','b'],correct:0}],
 answers:[{round:0,player:'a',correct:1,points:1000,answer:'0'},{round:0,player:'b',correct:0,points:0,answer:'1'},{round:1,player:'a',correct:0,points:0,answer:'1'},{round:1,player:'b',correct:0,points:0,answer:'1'}],events:[],anonymous:[]});
(window as any).fetch=async()=>new Response(JSON.stringify(mine),{status:200,headers:{'Content-Type':'application/json'}});
createRoot(document.getElementById('r')!).render(<><ReportFocus ar={true} report={mk('',[])}/><MyReport code="123456" token="t" ar={true}/></>);
setTimeout(()=>(document.querySelector('.my-report button') as HTMLElement)?.click(),800);
