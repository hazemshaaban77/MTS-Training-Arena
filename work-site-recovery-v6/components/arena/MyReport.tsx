'use client';
import {useState} from 'react';
import {CheckCircle2,Download,XCircle,Minus} from 'lucide-react';
import {api} from '../../lib/client';
import {printMyReport} from '../../lib/report-summary';

/** The trainee's own answers. The server only ever returns the signed-in trainee's rows. */
export default function MyReport({code,token,ar}:{code:string;token?:string;ar:boolean}){
 const t=(a:string,e:string)=>ar?a:e;
 const [r,setR]=useState<any>(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 async function load(){setBusy(true);setErr('');try{setR(await api(`my-report?code=${code}`,undefined,token,{publicRequest:true}));}catch(e:any){setErr(t('التقرير مش جاهز لسه. جرّب بعد قفل الجولة.','Your report is not ready yet.'));}finally{setBusy(false);}}
 if(!token)return null;
 const rows:any[]=r?.rounds||[],bonuses:any[]=r?.bonuses||[];
 const kindLabel=(k:string)=>({wheel:t('عجلة الحظ','Wheel'),box:t('صندوق الهدايا','Gift box'),boxquiz:t('صندوق الهدايا','Gift box'),escape:t('غرفة الهروب','Escape room'),scenario:t('السيناريو','Scenario'),mini:t('لعبة سريعة','Mini game'),bet:t('رهان','Bet'),flashjudge:t('تقييم المدرب','Trainer judging'),team:t('نقاط الفريق','Team points'),championship:t('التحدي الكبير','Big Challenge')} as Record<string,string>)[k.split(':')[0]]||t('نقاط لعبة','Game points');
 const ans=(x:any)=>x.options&&Number.isInteger(x.answer)?x.options[x.answer]:typeof x.answer==='string'?x.answer:'';
 return <section className="my-report">
  {!r?<button type="button" className="btn primary" disabled={busy} onClick={load}>{busy?t('جاري التحميل…','Loading…'):t('شوف تقريري وإجاباتي','View my report and answers')}</button>
  :<>
   <header><h3>{t('تقريري','My report')}</h3><span>{t('نقاط','Points')}: <b>{r.points}</b> · <CheckCircle2 size={14}/> {rows.filter(x=>x.correct===1).length} · <XCircle size={14}/> {rows.filter(x=>x.correct===0).length}</span>
    <button type="button" className="btn secondary" onClick={()=>printMyReport(r,ar)}><Download size={16}/>{t('تحميل PDF','Download PDF')}</button></header>
   <ol>{rows.map(x=><li key={x.round} className={x.correct===1?'ok':x.correct===0?'no':''}>
    <span className="my-report__mark">{x.correct===1?<CheckCircle2 size={18}/>:x.correct===0?<XCircle size={18}/>:<Minus size={18}/>}</span>
    <div><strong>{x.prompt}</strong>{ans(x)&&<p>{t('إجابتي: ','My answer: ')}{ans(x)}</p>}
     {x.correct===0&&x.options&&Number.isInteger(x.correctIndex)&&<p>{t('الصحيح: ','Correct: ')}{x.options[x.correctIndex]}</p>}
     {x.explanation&&<p className="my-report__why">{x.explanation}</p>}</div><b>{x.points}</b></li>)}{bonuses.map((x,i)=><li key={'b'+i} className={x.points>0?'ok':''}><span className="my-report__mark"><Minus size={18}/></span><div><strong>{kindLabel(x.kind)}</strong>{x.prompt&&<p>{x.prompt}</p>}</div><b>{x.points}</b></li>)}</ol>
  </>}
  {err&&<p className="my-report__err">{err}</p>}
 </section>;
}
