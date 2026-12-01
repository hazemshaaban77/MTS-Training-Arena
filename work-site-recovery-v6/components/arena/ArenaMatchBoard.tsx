'use client';
import {useLayoutEffect,useRef,useState} from 'react';
/** Two-column matching board. Tap an item on one side, then tap its match on the other:
 * a line connects them. Tap a connected item to remove the line. Grading stays on the server. */
const COLORS=['#f5c451','#37d6c5','#ff7a93','#8fb4ff','#b58cff','#7fe08a','#ffa45c','#5fd0ff'];
export default function ArenaMatchBoard({a,ar,mapping,setMapping,disabled,closed,mine}:any){
 const t=(x:string,e:string)=>ar?x:e;
 const left:string[]=a.left||[],right:string[]=a.right||[];
 const box=useRef<HTMLDivElement>(null),L=useRef<(HTMLElement|null)[]>([]),R=useRef<(HTMLElement|null)[]>([]);
 const [pick,setPick]=useState<{side:'l'|'r';i:number}|null>(null);
 const [geo,setGeo]=useState<{l:number[];r:number[];w:number;h:number;lx:number;rx:number}>({l:[],r:[],w:0,h:0,lx:0,rx:0});
 const answered=!!mine?.answered;
 const own:number[]=answered&&Array.isArray(mine?.answer)?mine.answer:mapping;
 const truth:number[]|null=closed&&Array.isArray(a.pairs)?a.pairs:null;
 const shown:number[]=truth||own;
 useLayoutEffect(()=>{
  const measure=()=>{const b=box.current;if(!b)return;const bb=b.getBoundingClientRect();
   const cy=(e:HTMLElement|null)=>e?e.getBoundingClientRect().top-bb.top+e.offsetHeight/2:0;
   const le=L.current[0]?.getBoundingClientRect(),re=R.current[0]?.getBoundingClientRect();
   if(!le||!re)return;
   const lSide=le.left<re.left?le.right-bb.left:le.left-bb.left,rSide=le.left<re.left?re.left-bb.left:re.right-bb.left;
   setGeo({l:left.map((_,i)=>cy(L.current[i])),r:right.map((_,i)=>cy(R.current[i])),w:bb.width,h:bb.height,lx:lSide,rx:rSide});};
  measure();const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
  if(ro&&box.current)ro.observe(box.current);window.addEventListener('resize',measure);
  return()=>{ro?.disconnect();window.removeEventListener('resize',measure);};
 },[left.length,right.length,JSON.stringify(shown),closed]);
 const canEdit=!disabled&&!closed&&!answered;
 const tap=(side:'l'|'r',i:number)=>{
  if(!canEdit)return;
  const next=[...mapping];
  if(!pick||pick.side===side){ // select, or remove an existing link by tapping the linked item again
   if(side==='l'&&next[i]>=0&&pick?.i===i&&pick.side==='l'){next[i]=-1;setMapping(next);setPick(null);return;}
   if(side==='r'&&next.includes(i)&&pick?.i===i&&pick.side==='r'){setMapping(next.map(v=>v===i?-1:v));setPick(null);return;}
   setPick({side,i});return;}
  const li=side==='r'?pick.i:i,ri=side==='r'?i:pick.i;
  setMapping(next.map((v,k)=>k===li?ri:v===ri?-1:v));setPick(null);};
 const colorOf=(li:number)=>COLORS[li%COLORS.length];
 const rightOwner=(j:number)=>shown.findIndex(v=>v===j);
 const lbl=(s:string)=>s||t('— بدون نص —','— empty —');
 return <div className={'match-board'+(closed?' is-closed':'')} ref={box} role="group" aria-label={t('وصّل كل عنصر بما يناسبه','Match each item')}>
  <p className="match-board__hint">{closed?t('الأخضر = الصحيح','Green = correct'):canEdit?(pick?t('دوس على العنصر اللي يقابله في العمود التاني','Now tap its match on the other side'):t('دوس على عنصر، وبعدها على اللي يناسبه','Tap an item, then tap its match')):t('الإجابة اتسجلت','Answer recorded')}</p>
  <div className="match-board__cols">
   <ol className="match-board__col">{left.map((x,i)=>{const linked=shown[i]!=null&&shown[i]>=0;
    const bad=closed&&answered&&truth&&own[i]!==truth[i];
    return <li key={i}><button type="button" ref={e=>{L.current[i]=e;}} disabled={!canEdit} onClick={()=>tap('l',i)}
     className={'match-item'+(pick?.side==='l'&&pick.i===i?' is-picked':'')+(linked?' is-linked':'')+(bad?' is-wrong':'')} style={linked?{['--mc' as any]:colorOf(i)}:undefined}>{lbl(x)}</button></li>;})}</ol>
   <ol className="match-board__col">{right.map((x,j)=>{const o=rightOwner(j);
    return <li key={j}><button type="button" ref={e=>{R.current[j]=e;}} disabled={!canEdit} onClick={()=>tap('r',j)}
     className={'match-item'+(pick?.side==='r'&&pick.i===j?' is-picked':'')+(o>=0?' is-linked':'')} style={o>=0?{['--mc' as any]:colorOf(o)}:undefined}>{lbl(x)}</button></li>;})}</ol>
  </div>
  <svg className="match-board__lines" width={geo.w} height={geo.h} aria-hidden="true">
   {shown.map((j,i)=>j>=0&&geo.l[i]!=null&&geo.r[j]!=null?<line key={i} x1={geo.lx} y1={geo.l[i]} x2={geo.rx} y2={geo.r[j]} stroke={closed&&truth?'#4ee28a':colorOf(i)} strokeWidth={4} strokeLinecap="round"/>:null)}
   {closed&&answered&&truth?own.map((j,i)=>j>=0&&j!==truth[i]&&geo.l[i]!=null&&geo.r[j]!=null?<line key={'w'+i} x1={geo.lx} y1={geo.l[i]} x2={geo.rx} y2={geo.r[j]} stroke="#ff6b87" strokeWidth={3} strokeDasharray="6 6" strokeLinecap="round"/>:null):null}
  </svg>
 </div>;
}
