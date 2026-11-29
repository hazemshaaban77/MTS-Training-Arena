'use client';
import './ArenaPrizeBoard.css';
import {Crown,Gift,Medal,Trophy} from 'lucide-react';

/** Final podium: the very last thing on the projector. Read-only, uses the
 * server-confirmed ranking (s.teams / s.individual). It invents no prizes. */
export default function ArenaPrizeBoard({s,ar}:{s:any;ar:boolean}){
 const t=(a:string,e:string)=>ar?a:e;
 const teams=Array.isArray(s?.teams)?s.teams:[],people=Array.isArray(s?.individual)?s.individual:[];
 const rows=(s?.teamMode&&teams.length?teams:people).filter((r:any)=>Number.isFinite(Number(r?.score))).slice(0,3);
 if(!rows.length)return null;
 const order=[1,0,2].filter(i=>rows[i]);
 const names=[t('المركز الأول','1ST PLACE'),t('المركز الثاني','2ND PLACE'),t('المركز الثالث','3RD PLACE')];
 return <section className="prize-board" aria-label={t('منصة التتويج النهائية','Final winners podium')}>
  <h2 className="prize-board__title"><Trophy size={30}/>{t('منصة التتويج','WINNERS PODIUM')}<Trophy size={30}/></h2>
  <div className="prize-board__stage">
   {order.map(i=>{const r=rows[i];return <div key={i} className={'prize-board__spot prize-board__spot--'+(i+1)} style={{'--rise':i===0?'0s':i===1?'.5s':'1s'} as React.CSSProperties}>
    <span className="prize-board__medal">{i===0?<Crown size={34}/>:<Medal size={30}/>}</span>
    <b className="prize-board__name">{String(r.name||r.team||'').slice(0,40)||names[i]}</b>
    <strong className="prize-board__score">{Number(r.score).toLocaleString(ar?'ar-EG':'en-US')}<small>{t('نقطة','PTS')}</small></strong>
    {s?.prizes?.[i]&&<span className="prize-board__prize"><Gift size={16}/>{String(s.prizes[i])}</span>}<span className="prize-board__block"><em>{i+1}</em><i>{names[i]}</i></span>
   </div>;})}
  </div>
 </section>;
}
