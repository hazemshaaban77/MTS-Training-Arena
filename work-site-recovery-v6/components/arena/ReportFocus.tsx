'use client';
import {Printer,Target,Users} from 'lucide-react';
import {mostMissed,printReport} from '../../lib/report-summary';

export default function ReportFocus({report,ar}:{report:any;ar:boolean}){
 const t=(a:string,e:string)=>ar?a:e;
 const missed=mostMissed(report,5);
 return <section className="report-focus" aria-label={t('ركّز على إيه','What to focus on')}>
  <header><Target size={22}/><h3>{t('ركّز على إيه المرة الجاية','What to focus on next')}</h3></header>
  {missed.length?<ol>{missed.map(m=><li key={m.round}><span>{m.prompt}</span>
   <div className="report-focus__bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={m.missRate}><i style={{width:m.missRate+'%'}}/></div>
   <b>{m.missRate}%</b><small>{m.missed}/{m.graded} {t('غلط','missed')}</small></li>)}</ol>
   :<p>{t('مفيش أسئلة اتغلط فيها بين الإجابات المصححة لحد دلوقتي.','No graded question has been missed so far.')}</p>}
  <div className="report-focus__actions">
   <button type="button" className="btn secondary" onClick={()=>printReport(report,ar,'summary')}><Printer size={16}/>{t('ملخص الجلسة PDF','Session summary PDF')}</button>
   <button type="button" className="btn secondary" onClick={()=>printReport(report,ar,'trainees')}><Users size={16}/>{t('ورقة مراجعة لكل متدرب PDF','Per-trainee review sheets PDF')}</button>
  </div>
  <small className="report-focus__note">{t('هتفتح نافذة طباعة: اختار "حفظ كـ PDF".','A print window opens: choose "Save as PDF".')}</small>
 </section>;
}
