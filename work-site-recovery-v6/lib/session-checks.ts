import type {Activity} from './catalog';
export type Check={level:'error'|'warn';index:number;text:string};
const blank=(v:any)=>typeof v!=='string'||v.trim()==='';
/** Pre-launch readiness checks. Pure: used by the builder review screen. Errors block nothing by themselves; the server still validates. */
export function sessionChecks(deck:Activity[],ar=true):Check[]{
 const t=(a:string,e:string)=>ar?a:e,out:Check[]=[];
 const add=(level:'error'|'warn',index:number,text:string)=>out.push({level,index,text});
 if(!deck.length){add('error',-1,t('الجلسة فاضية. أضف نشاط واحد على الأقل.','The session is empty. Add at least one activity.'));return out;}
 const choices=(q:any,i:number,where:string)=>{
  if(blank(q?.prompt))add('error',i,t(`${where}: نص السؤال فاضي.`,`${where}: the question text is empty.`));
  if(Array.isArray(q?.options)){
   const o:string[]=q.options.map((x:any)=>String(x??'').trim());
   if(o.some(x=>x===''))add('error',i,t(`${where}: فيه اختيار فاضي.`,`${where}: a choice is empty.`));
   if(new Set(o.map(x=>x.toLowerCase())).size<o.length)add('warn',i,t(`${where}: اختياران متشابهان.`,`${where}: two choices are identical.`));
   if(q.type!=='Live Poll'&&!(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<o.length))add('error',i,t(`${where}: ما اتحددتش الإجابة الصحيحة.`,`${where}: no correct answer is marked.`));
  }
 };
 deck.forEach((a:any,i:number)=>{
  const n=`${i+1}`;
  if(a.type==='Wheel of Fortune'||a.type==='Spin Wheel'){
   const s:any[]=a.sectors||[];
   if(s.length<6)add('warn',i,t(`العجلة ${n}: عدد القطاعات قليل (${s.length}). 6 أو أكتر أفضل عشان ما يتكررش نفس القطاع.`,`Wheel ${n}: only ${s.length} slices. Use 6 or more so slices do not repeat.`));
   if(!s.some(x=>x.kind==='question'||x.kind==='challenge'))add('warn',i,t(`العجلة ${n}: مفيهاش أسئلة ولا مهام.`,`Wheel ${n}: no questions or tasks on it.`));
   const bad=s.filter(x=>x.kind==='penalty'||(x.points||0)<0).length;
   if(bad>Math.max(2,Math.floor(s.length/6)))add('warn',i,t(`العجلة ${n}: قطاعات الخصم كتير. خليها نادرة.`,`Wheel ${n}: too many minus slices. Keep them rare.`));
   if(s.some(x=>x.kind==='challenge'&&blank(x.detail)&&blank(x.label)))add('error',i,t(`العجلة ${n}: فيه مهمة من غير نص.`,`Wheel ${n}: a task has no text.`));
   s.forEach((x,j)=>{if(x.kind==='question')(x.questions||[]).forEach((q:any)=>choices(q,i,t(`العجلة ${n} قطاع ${j+1}`,`Wheel ${n} slice ${j+1}`)));});
   if(new Set(s.map(x=>String(x.label).trim())).size<s.length)add('warn',i,t(`العجلة ${n}: فيه قطاعات بنفس الاسم.`,`Wheel ${n}: some slices share a name.`));
  }else if(a.type==='Open the Box'){
   const it:string[]=a.items||[];
   if(it.length<4)add('warn',i,t(`الصناديق ${n}: عدد قليل (${it.length}). 4 أو أكتر أفضل.`,`Boxes ${n}: only ${it.length} boxes. Use 4 or more.`));
   (a.boxes||[]).forEach((b:any,j:number)=>{
    if(b.kind==='question')choices(b.question,i,t(`الصناديق ${n} صندوق ${j+1}`,`Boxes ${n} box ${j+1}`));
    else if(blank(b.detail)&&blank(it[j]))add('error',i,t(`الصناديق ${n}: صندوق ${j+1} من غير نص.`,`Boxes ${n}: box ${j+1} has no text.`));
   });
  }else if(a.type==='Flashcards'){
   if((a.fronts||[]).length!==(a.backs||[]).length)add('error',i,t(`البطاقات ${n}: عدد الوجوه مختلف عن عدد الظهور.`,`Flashcards ${n}: fronts and backs do not match in number.`));
  }else if(a.type==='Ultimate Game Show'||(a.type==='Quiz'&&Array.isArray(a.questions))){
   (a.questions||[]).forEach((q:any,j:number)=>choices(q,i,t(`النشاط ${n} سؤال ${j+1}`,`Activity ${n} question ${j+1}`)));
  }else if(['Quiz','True/False','Dropdown','Live Poll'].includes(a.type)){
   choices(a,i,t(`النشاط ${n}`,`Activity ${n}`));
  }else if(blank(a.prompt))add('error',i,t(`النشاط ${n}: العنوان فاضي.`,`Activity ${n}: the title is empty.`));
 });
 return out;
}
