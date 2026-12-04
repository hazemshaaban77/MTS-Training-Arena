import {analyzeReportActivities} from './report-insights';
import {questionAnswers} from './report-answers';

/* Client-side study sheets built only from the authorized /api/report response.
   No new server data. Only graded answers count as "missed". */
export type MissedQuestion={round:number;prompt:string;graded:number;missed:number;missRate:number};
export type TraineeSheet={id:string;name:string;team:string;answered:number;graded:number;correct:number;points:number;missed:{round:number;prompt:string}[]};

export function mostMissed(report:any,limit=5):MissedQuestion[]{
 return analyzeReportActivities(report)
  .filter(i=>i.gradedCount>0&&i.incorrectCount>0)
  .map(i=>({round:i.round,prompt:i.prompt,graded:i.gradedCount,missed:i.incorrectCount,missRate:Math.round(i.incorrectCount/i.gradedCount*100)}))
  .sort((a,b)=>b.missRate-a.missRate||b.missed-a.missed||a.round-b.round).slice(0,limit);
}

export function traineeSheets(report:any):TraineeSheet[]{
 const players=Array.isArray(report?.players)?report.players:[];
 const answers=Array.isArray(report?.answers)?report.answers:[];
 const events=Array.isArray(report?.events)?report.events:[];
 const prompts=analyzeReportActivities(report);
 const graded=(v:unknown)=>v===0||v===1||v===true||v===false;
 return players.filter((p:any)=>p.approval!=='rejected'&&p.approval!=='pending').map((p:any)=>{
  const mine=answers.filter((x:any)=>x.player===p.id&&x.round>=0);
  const g=mine.filter((x:any)=>graded(x.correct));
  const missed=g.filter((x:any)=>x.correct===0||x.correct===false).map((x:any)=>({round:x.round,prompt:prompts[x.round]?.prompt||'#'+(x.round+1)}));
  const points=answers.filter((x:any)=>x.player===p.id).reduce((n:number,x:any)=>n+(Number(x.points)||0),0)+events.filter((x:any)=>x.player===p.id).reduce((n:number,x:any)=>n+(Number(x.points)||0),0);
  return {id:String(p.id),name:String(p.name||''),team:String(p.team||''),answered:mine.length,graded:g.length,correct:g.length-missed.length,points,missed};
 }).sort((a:TraineeSheet,b:TraineeSheet)=>b.points-a.points);
}

const esc=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] as string));

/** Self-contained printable HTML (user saves as PDF from the print dialog). */
export function reportPrintHtml(report:any,ar:boolean,mode:'summary'|'trainees'='summary'):string{
 const t=(a:string,e:string)=>ar?a:e;
 const sheets=traineeSheets(report),missed=mostMissed(report,8);
 const head=`<h1>${esc(report?.title)}</h1><p class="m">${esc(t('تقرير ما بعد الجلسة','Post-session report'))} · ${esc(report?.code)} · ${sheets.length} ${esc(t('متدرب','trainees'))}</p>`;
 const missedHtml=`<h2>${esc(t('أكتر الأسئلة اللي اتغلط فيها: ركّز عليها المرة الجاية','Most-missed questions: focus on these next'))}</h2>`+(missed.length?`<ol>${missed.map(m=>`<li>${esc(m.prompt)} <b>${m.missRate}%</b> <span class="m">(${m.missed}/${m.graded})</span></li>`).join('')}</ol>`:`<p class="m">${esc(t('مفيش أسئلة اتغلط فيها بين الإجابات المصححة.','No graded question was missed.'))}</p>`);
 const table=`<h2>${esc(t('المشاركة','Participation'))}</h2><table><tr><th>${esc(t('الاسم','Name'))}</th><th>${esc(t('الفريق','Team'))}</th><th>${esc(t('الإجابات','Answers'))}</th><th>${esc(t('الصحيح','Correct'))}</th><th>${esc(t('النقاط','Points'))}</th></tr>${sheets.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.team||'-')}</td><td>${s.answered}</td><td>${s.graded?s.correct+'/'+s.graded:'-'}</td><td>${s.points}</td></tr>`).join('')}</table>`;
 const per=sheets.map(s=>`<section class="pg"><h2>${esc(s.name)}</h2><p class="m">${esc(t('نقاط','Points'))}: ${s.points} · ${esc(t('صحيح','Correct'))}: ${s.graded?s.correct+'/'+s.graded:'-'}</p>`+(s.missed.length?`<h3>${esc(t('راجع الأسئلة دي','Review these questions'))}</h3><ul>${s.missed.map(q=>`<li>${esc(q.prompt)}</li>`).join('')}</ul>`:`<p>${esc(s.graded?t('ممتاز: مفيش أسئلة محتاجة مراجعة.','Great work: nothing to review.'):t('مفيش أسئلة مصححة ليك في الجلسة دي.','No graded questions for you in this session.'))}</p>`)+`</section>`).join('');
 const css=`body{font-family:Cairo,Tahoma,Arial,sans-serif;color:#0b1330;margin:24px}h1{color:#0b1330;border-bottom:3px solid #c8a24a;padding-bottom:6px}h2{color:#a3173a}.m{color:#556}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd;padding:6px 8px;text-align:start}th{background:#0b1330;color:#fff}.pg{page-break-after:always}li{margin:4px 0}`;
 const qa=`<h2>${esc(t('إجابات كل سؤال','Every question and every answer'))}</h2>`+questionAnswers(report).map(q=>`<h3>${q.round+1}. ${esc(q.prompt)}</h3>`+(q.correctText?`<p class="m">${esc(t('الإجابة الصحيحة','Correct answer'))}: ${esc(q.correctText)}</p>`:'')+(q.rows.length?`<table><tr><th>${esc(t('الاسم','Name'))}</th><th>${esc(t('الإجابة','Answer'))}</th><th>${esc(t('النتيجة','Result'))}</th><th>${esc(t('النقاط','Points'))}</th></tr>${q.rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.text||'-')}</td><td>${r.correct===1?'✓':r.correct===0?'✗':'•'}</td><td>${r.points}</td></tr>`).join('')}</table>`:'')+(q.anonymous.length?`<p class="m">${esc(t('ردود مجهولة','Anonymous'))}: ${esc(q.anonymous.join(' · '))}</p>`:'')).join('');
 return `<!doctype html><html lang="${ar?'ar':'en'}" dir="${ar?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(report?.title)}</title><style>${css}</style></head><body>${mode==='summary'?head+missedHtml+table+qa:head+per}</body></html>`;
}

export function printReport(report:any,ar:boolean,mode:'summary'|'trainees'){
 const w=window.open('','_blank');if(!w)return false;
 w.document.open();w.document.write(reportPrintHtml(report,ar,mode));w.document.close();
 w.focus();window.setTimeout(()=>w.print(),400);return true;
}

/* ---- Trainee's own report (data from /api/my-report, which is server-limited to that trainee) ---- */
const mark=(c:number|null)=>c===1?'✓':c===0?'✗':'•';
export function myReportPrintHtml(r:any,ar:boolean):string{
 const t=(a:string,e:string)=>ar?a:e;
 const rows=(Array.isArray(r?.rounds)?r.rounds:[]);
 const ans=(x:any)=>x.options&&Number.isInteger(x.answer)?x.options[x.answer]??'':typeof x.answer==='string'?x.answer:'';
 const right=rows.filter((x:any)=>x.correct===1).length,wrong=rows.filter((x:any)=>x.correct===0).length;
 const body=`<h1>${esc(r?.title)}</h1><p class="m">${esc(r?.player?.name)}${r?.player?.team?' · '+esc(r.player.team):''} · ${esc(t('نقاط','Points'))}: ${Number(r?.points)||0}</p><p>${esc(t('صح','Right'))}: <b>${right}</b> · ${esc(t('غلط','Wrong'))}: <b>${wrong}</b></p>`+
 (wrong?`<h2>${esc(t('راجع الأسئلة دي','Review these'))}</h2><ul>${rows.filter((x:any)=>x.correct===0).map((x:any)=>`<li>${esc(x.prompt)}${x.options&&Number.isInteger(x.correctIndex)?`<br><span class="m">${esc(t('الإجابة الصحيحة','Correct answer'))}: ${esc(x.options[x.correctIndex])}</span>`:''}${x.explanation?`<br><span class="m">${esc(x.explanation)}</span>`:''}</li>`).join('')}</ul>`:'')+
 `<h2>${esc(t('كل إجاباتي','All my answers'))}</h2><table><tr><th>#</th><th>${esc(t('السؤال','Question'))}</th><th>${esc(t('إجابتي','My answer'))}</th><th></th><th>${esc(t('النقاط','Points'))}</th></tr>${rows.map((x:any)=>`<tr><td>${x.round+1}</td><td>${esc(x.prompt)}</td><td>${esc(ans(x))}</td><td>${mark(x.correct)}</td><td>${x.points}</td></tr>`).join('')}${(Array.isArray(r?.bonuses)?r.bonuses:[]).map((x:any)=>`<tr><td>${x.round+1}</td><td>${esc(x.prompt||x.kind)}</td><td>${esc(t('نقاط لعبة','Game points'))}: ${esc(String(x.kind).split(':')[0])}</td><td>•</td><td>${x.points}</td></tr>`).join('')}</table>`;
 const css=`body{font-family:Cairo,Tahoma,Arial,sans-serif;color:#0b1330;margin:20px}h1{border-bottom:3px solid #c8a24a;padding-bottom:6px}h2{color:#a3173a}.m{color:#556}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd;padding:6px 8px;text-align:start}th{background:#0b1330;color:#fff}li{margin:6px 0}`;
 return `<!doctype html><html lang="${ar?'ar':'en'}" dir="${ar?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${esc(r?.title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}
export function printMyReport(r:any,ar:boolean){
 const w=window.open('','_blank');if(!w)return false;
 w.document.open();w.document.write(myReportPrintHtml(r,ar));w.document.close();w.focus();window.setTimeout(()=>w.print(),400);return true;
}
