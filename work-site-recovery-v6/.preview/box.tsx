import {createRoot} from 'react-dom/client';import {useEffect,useState} from 'react';
import '../app/globals.css';
import ArenaBoxVault3D from '../components/arena/ArenaBoxVault3D';
const q=new URLSearchParams(location.search);const delay=Number(q.get('delay')||3000),look=(q.get('look')||'scifi') as any,mode=q.get('mode')||'open',n=Number(q.get('n')||6);
function App(){const [active,setActive]=useState(mode==='done'?2:-1);useEffect(()=>{if(mode==='closed'||mode==='done')return;const t=setTimeout(()=>setActive(2),delay);return()=>clearTimeout(t);},[]);
 return <div style={{width:Number(q.get('w')||1000),margin:'0 auto',height:Number(q.get('h')||520)}}><ArenaBoxVault3D look={look} items={Array.from({length:n},(_,i)=>String(i+1))} used={mode==='closed'?[]:mode==='done'?[0,2]:[0]} active={active} canChoose={true} repeatable={false} onOpen={()=>{}} ar={true}/></div>;}
createRoot(document.getElementById('r')!).render(<App/>);
