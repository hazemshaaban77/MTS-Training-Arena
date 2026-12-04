/* Per-question answer detail for the trainer report. Built only from the
   authorized /api/report response (answers, anonymous, events, activities).
   No backend change. Anonymous responses are never linked to a name. */
export type AnswerCell={player:string;name:string;employeeId:string;team:string;text:string;correct:number|null;points:number};
export type EventCell={name:string;kind:string;points:number};
export type QuestionAnswers={round:number;type:string;prompt:string;correctText:string;rows:AnswerCell[];anonymous:string[];events:EventCell[];noAnswerNames:string[]};

const parse=(x:unknown):any=>{if(typeof x!=='string')return x;try{return JSON.parse(x);}catch{return x;}};
const lab=(list:any,i:any)=>{const v=Array.isArray(list)?list[i]:undefined;return typeof v==='string'?v:v&&typeof v==='object'?String(v.text??v.label??v.name??JSON.stringify(v)):String(i);};

/** Human-readable answer text for one activity. Never throws. */
export function formatAnswer(a:any,raw:unknown):string{
 const v=parse(raw);
 if(v===null||v===undefined||v==='')return '';
 try{
  if(a?.type==='Live Poll'&&a.pollKind==='rating')return String(v)+' / '+(a.scale??5);
  if(a?.type==='Live Poll'&&a.pollKind==='priority'&&Array.isArray(v))return v.map((i:number)=>lab(a.options,i)).join(' > ');
  if(Array.isArray(a?.options)&&Number.isInteger(v))return lab(a.options,v);
  if(a?.order&&Array.isArray(v))return v.map((i:number)=>lab(a.items,i)).join(' > ');
  if(a?.pairs&&Array.isArray(v))return v.map((r:number,i:number)=>lab(a.left,i)+' = '+lab(a.right,r)).join(' | ');
  if(a?.assignments&&Array.isArray(v))return v.map((c:number,i:number)=>lab(a.items,i)+' → '+lab(a.categories,c)).join(' | ');
  if(a?.type==='Image Hotspot'&&v&&typeof v==='object')return 'x '+Math.round(Number(v.x)*100)+'%, y '+Math.round(Number(v.y)*100)+'%';
  if(typeof v==='string')return v;
  if(typeof v==='number'||typeof v==='boolean')return String(v);
  return JSON.stringify(v);
 }catch{return String(raw);}
}

/** The correct answer as text, when the activity has one. */
export function correctAnswerText(a:any):string{
 try{
  if(a?.type==='Live Poll')return '';
  if(Array.isArray(a?.options)&&Number.isInteger(a.correct))return lab(a.options,a.correct);
  if(a?.type==='Fill Blank'&&Array.isArray(a.accepted))return a.accepted.join(' / ');
  if(a?.order)return formatAnswer(a,a.order);
  if(a?.pairs)return formatAnswer(a,a.pairs);
  if(a?.assignments)return formatAnswer(a,a.assignments);
 }catch{/* fall through */}
 return '';
}

export function questionAnswers(report:any):QuestionAnswers[]{
 const acts:any[]=Array.isArray(report?.activities)?report.activities:[];
 const players:any[]=Array.isArray(report?.players)?report.players:[];
 const answers:any[]=Array.isArray(report?.answers)?report.answers:[];
 const anonymous:any[]=Array.isArray(report?.anonymous)?report.anonymous:[];
 const events:any[]=Array.isArray(report?.events)?report.events:[];
 const byId=new Map(players.map(p=>[p.id,p]));
 const nameOf=(id:any)=>String(byId.get(id)?.name||'?');
 const active=players.filter(p=>p.approval!=='rejected'&&p.approval!=='pending');
 return acts.map((a,round)=>{
  const rows=answers.filter(r=>r.round===round).map(r=>{const p=byId.get(r.player)||{};
   return {player:String(r.player),name:String(p.name||'?'),employeeId:String(p.employee_id||''),team:String(p.team||''),
    text:formatAnswer(a,r.answer),correct:r.correct===null||r.correct===undefined?null:Number(r.correct),points:Number(r.points)||0};});
  const answered=new Set(rows.map(r=>r.player));
  return {round,type:String(a?.mainType||a?.type||'Activity'),prompt:String(a?.prompt||a?.section||a?.type||''),
   correctText:correctAnswerText(a),rows,
   anonymous:anonymous.filter(r=>r.round===round).map(r=>formatAnswer(a,r.answer)),
   events:events.filter(e=>e.round===round&&(Number(e.points)||0)!==0).map(e=>({name:nameOf(e.player),kind:String(e.kind||'').split(':')[0],points:Number(e.points)||0})),
   noAnswerNames:rows.length?active.filter(p=>!answered.has(p.id)).map(p=>String(p.name)):[]};
 }).filter(q=>q.rows.length||q.anonymous.length||q.events.length);
}

const cell=(v:unknown)=>{const raw=String(v??''),safe=/^[\s\uFEFF]*[=+@\-\t\r]/.test(raw)?"'"+raw:raw;return '"'+safe.replace(/"/g,'""')+'"';};
/** One row per participant answer. Spreadsheet formula prefixes are neutralised. */
export function questionAnswersCsv(report:any):string{
 const head=['Question #','Activity type','Question','Correct answer','Name','Employee ID','Team','Answer','Result','Points'];
 const lines:unknown[][]=[head];
 for(const q of questionAnswers(report)){
  for(const r of q.rows)lines.push([q.round+1,q.type,q.prompt,q.correctText,r.name,r.employeeId,r.team,r.text,r.correct===1?'correct':r.correct===0?'wrong':'ungraded',r.points]);
  for(const x of q.anonymous)lines.push([q.round+1,q.type,q.prompt,'','(anonymous)','','',x,'ungraded',0]);
 }
 return '\ufeff'+lines.map(r=>r.map(cell).join(',')).join('\r\n');
}
