'use client';
import {Download,CheckCircle2,XCircle,Minus} from 'lucide-react';
import {questionAnswers,questionAnswersCsv} from '../../lib/report-answers';

/** Every question with what each participant answered. Trainer report only. */
export default function ReportAnswers({report,ar}:{report:any;ar:boolean}){
 const t=(a:string,e:string)=>ar?a:e;
 const qs=questionAnswers(report);
 function exportCsv(){const url=URL.createObjectURL(new Blob([questionAnswersCsv(report)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`MTS-Answers-${report.code}.csv`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1200);}
 return <section className="report-answers" aria-label={t('إجابات كل سؤال','Answers by question')}>
  <div className="section-heading"><h3>{t('إجابات كل سؤال','Every question and every answer')}</h3>
   <button type="button" className="btn secondary" onClick={exportCsv}><Download size={16}/>{t('تحميل كل الإجابات CSV','Download all answers CSV')}</button></div>
  {qs.length===0?<p className="muted">{t('لسه مفيش إجابات مسجلة.','No answers recorded yet.')}</p>:qs.map(q=>
   <details key={q.round} className="report-answers__q" open={qs.length<=3}>
    <summary><span className="report-insights__round">{String(q.round+1).padStart(2,'0')}</span> <b>{q.prompt}</b> <small>{q.type} · {q.rows.length+q.anonymous.length} {t('إجابة','answers')}</small></summary>
    {q.correctText&&<p className="report-answers__correct">{t('الإجابة الصحيحة: ','Correct answer: ')}<b>{q.correctText}</b></p>}
    {q.rows.length>0&&<div className="table-scroll"><table><thead><tr><th>{t('الاسم','Name')}</th><th>{t('الرقم الوظيفي','Employee ID')}</th><th>{t('الإجابة','Answer')}</th><th>{t('النتيجة','Result')}</th><th>{t('النقاط','Points')}</th></tr></thead>
     <tbody>{q.rows.map(r=><tr key={r.player}><td>{r.name}</td><td dir="ltr">{r.employeeId}</td><td dir="auto">{r.text||'—'}</td>
      <td>{r.correct===1?<span className="ok"><CheckCircle2 size={15}/> {t('صح','Correct')}</span>:r.correct===0?<span className="no"><XCircle size={15}/> {t('غلط','Wrong')}</span>:<Minus size={15}/>}</td><td>{r.points}</td></tr>)}</tbody></table></div>}
    {q.anonymous.length>0&&<p className="muted small">{t('ردود مجهولة (غير مرتبطة بأسماء): ','Anonymous responses (not linked to names): ')}{q.anonymous.join(' · ')}</p>}
    {q.events.length>0&&<p className="muted small">{t('نقاط اللعبة: ','Game points: ')}{q.events.map(e=>`${e.name} ${e.points>0?'+':''}${e.points} (${e.kind})`).join(' · ')}</p>}
    {q.noAnswerNames.length>0&&<p className="muted small">{t('ما جاوبوش: ','No answer: ')}{q.noAnswerNames.join('، ')}</p>}
   </details>)}
 </section>;
}
