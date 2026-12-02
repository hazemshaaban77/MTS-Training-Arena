'use client';
import AnswerRevealSettings from './AnswerRevealSettings';
import {packQuestions} from '../../lib/question-packs';
import {useState,useEffect,useRef} from 'react';
import {X,Plus,Zap,ArrowUp,ArrowDown,Trash2,Pencil,Check,Clock,Layers,Save,Copy,GripVertical,Play,Eye,Home,ChevronLeft} from 'lucide-react';
import {types,arTypes,colors,sample,activityLabel,type Activity} from '../../lib/catalog';
import {validateActivity,validateDeck} from '../../lib/domain.mjs';
import {api,errorText,uploadArenaMedia} from '../../lib/client';
import StageMedia from './StageMedia';
import ActivityArt from './ActivityArt';
import ArenaSimulator from './ArenaSimulator';
import QuestionStudio from './QuestionStudio';
import {isKnowledgeQuestionType} from '../../lib/question-authoring';
import {estimateSessionAgenda} from '../../lib/session-planning';
import {makeSessionStarter,sessionTemplateOptions,type SessionTemplateId} from '../../lib/session-templates';
/** Fresh Ultimate Game Shows start with the locked 12-level deck (server minimum stays 7).
 * Previously: a seven-rung championship deck.
 * Existing saved sessions remain untouched; they retain their original rules. */
import {sessionChecks} from '../../lib/session-checks';
import {GRAND_CHALLENGE_PRIZES,GRAND_CHALLENGE_QUESTIONS,GRAND_CHALLENGE_SAFE_LEVELS} from '../../lib/grand-challenge-deck';
export function newSessionActivity(type:string,language:'ar'|'en'):Activity{
 const a=sample(type,language);
 if(type==='Open the Box')return {...a,swap:true};
 if(type!=='Ultimate Game Show')return a;
 const deck=GRAND_CHALLENGE_QUESTIONS;
 return {...a,showFormat:'championship',minimumLevels:7,participation:'individual',
  betEnabled:false,safeLevels:GRAND_CHALLENGE_SAFE_LEVELS,warmup:true,walkAwayFrom:6,timer:0,
  questions:GRAND_CHALLENGE_PRIZES.map((points,i)=>{const q=deck[i][language];return {
   type:'Quiz',prompt:q.prompt,timer:i<4?30:i<8?45:60,points,speed:false,options:q.options,correct:q.correct};})};
}
function EditorSteps({ar,step,setStep}:{ar:boolean;step:number;setStep:(n:number)=>void}){
 const labels=ar?['إعدادات اللعبة','الأسئلة والمهام','المراجعة']:['Game settings','Questions & tasks','Review'];
 return <nav className="editor-steps" aria-label={ar?'خطوات الإعداد':'Setup steps'}>{labels.map((l,i)=><button key={i} type="button" className={step===i+1?'on':step>i+1?'done':''} aria-current={step===i+1?'step':undefined} onClick={()=>setStep(i+1)}><b>{i+1}</b><span>{l}</span></button>)}</nav>;
}
type StudioItem={label:string;kind:string;points:number;detail:string;question?:Activity;multiplier?:number;repeatable?:boolean};
function ItemStudio({ar,d,put,putMany,box}:{ar:boolean;d:Activity;put:(k:string,v:any)=>void;putMany:(o:any)=>void;box:boolean}){
 const t=(a:string,e:string)=>ar?a:e,lang=ar?'ar':'en';
 const [sel,setSel]=useState(0),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[all,setAll]=useState(false);
 const list:StudioItem[]=box?(d.items||[]).map((label:string,i:number)=>{const b=d.boxes?.[i]||{kind:'challenge',points:0};return {label,kind:b.kind,points:b.points||0,detail:b.detail||'',question:b.question};}):(d.sectors||[]).map((x:any)=>({label:x.label,kind:x.kind,points:x.points||0,detail:x.detail||'',question:x.questions?.[0],multiplier:x.multiplier,repeatable:x.repeatable}));
 const idx=Math.min(sel,Math.max(0,list.length-1)),it=list[idx];
 function commit(next:StudioItem[]){
  if(box){putMany({items:next.map(x=>x.label),boxes:next.map(x=>{const o:any={kind:x.kind,points:x.points,detail:x.detail};if(x.question)o.question=x.question;return o;})});}
  else put('sectors',next.map(x=>{const o:any={label:x.label,kind:x.kind,points:x.points,detail:x.detail,repeatable:x.repeatable??false};if(x.multiplier)o.multiplier=x.multiplier;if(x.kind==='question')o.questions=[x.question||sample('Quiz',lang)];return o;}));
 }
 const makeQ=(k:string,text?:string):Activity=>{const base=sample('Quiz',lang);const q:Activity=k==='tf'?{...base,type:'True/False',options:ar?['صح','خطأ']:['True','False'],correct:0}:base;if(text)q.prompt=text;return q;};
 const short=(v:string)=>{const n=box?40:28;return v.length>n?v.slice(0,n-2)+'…':v;};
 const kindOf=(x:StudioItem)=>x.kind==='question'?(x.question?.type==='True/False'?'tf':'mcq'):x.kind==='challenge'?'task':x.kind==='penalty'?'penalty':'extra';
 const chip:Record<string,string>={mcq:t('اختيار من متعدد','Multiple choice'),tf:t('صح أو غلط','True/False'),task:t('مهمة عملية','Task'),extra:box?t('مفاجأة نقاط','Points surprise'):t('جائزة نقاط','Points prize'),penalty:t('خصم نقاط','Minus points')};
 const types=['mcq','tf','task','extra',...(box?[]:['penalty'])];
 function patch(ch:Partial<StudioItem>){commit(list.map((x,j)=>j===idx?{...x,...ch}:x));}
 function setType(k:string){
  const text=it.question?.prompt||it.detail||'';
  if(k==='mcq'||k==='tf'){const q:Activity=makeQ(k,text);if(it.question?.media)q.media=it.question.media;patch({kind:'question',question:q,label:short(q.prompt)});}
  else patch({kind:k==='task'?'challenge':k==='penalty'?'penalty':(box?'surprise':'prize'),question:undefined,detail:text,points:k==='penalty'?-Math.abs(it.points||50):Math.abs(it.points||0)});
 }
 function setText(v:string){if(it.question)patch({question:{...it.question,prompt:v},label:short(v)||it.label});else patch({detail:v,label:short(v)||it.label});}
 function setQ(ch:any){patch({question:{...(it.question as Activity),...ch}});}
 function add(k:string){const blank:StudioItem={label:t('سؤال جديد','New question'),kind:'question',points:0,detail:'',question:sample('Quiz',lang),repeatable:false};const q=makeQ(k);commit([...list,k==='task'?{...blank,kind:'challenge',question:undefined,label:t('مهمة جديدة','New task'),detail:t('اكتب المهمة هنا','Write the task here')}:{...blank,question:q,label:short(q.prompt)}]);setSel(list.length);}
 function move(dir:number){const j=idx+dir;if(j<0||j>=list.length)return;const n=[...list];[n[idx],n[j]]=[n[j],n[idx]];commit(n);setSel(j);}
 function remove(){if(list.length<=2)return;commit(list.filter((_,j)=>j!==idx));setSel(Math.max(0,idx-1));}
 async function onFile(e:any){const f=e.target.files?.[0];if(!f||!it.question)return;setBusy(true);setErr('');try{const m=await uploadArenaMedia(f);setQ({media:{...m,alt:it.question.media?.alt||''}});}catch(x:any){setErr(x.message||'MEDIA');}finally{setBusy(false);e.target.value='';}}
 if(!it)return <p className="muted">{t('أضف أول سؤال.','Add your first question.')}</p>;
 const q=it.question,k=kindOf(it);
 return <div className="studio">
  <aside className="studio-list studio-list--compact" aria-label={t('قائمة الأسئلة','Question list')}>
   <div className="studio-chips">{list.map((x,i)=><button type="button" key={i} className={'qs1__chip'+(i===idx?' on':'')+((x.question?.prompt||x.detail)?' done':'')} aria-current={i===idx?'step':undefined} onClick={()=>{setSel(i);setAll(false);}}>{i+1}</button>)}
    <button type="button" className="qs1__chip qs1__chip--add" aria-label={t('سؤال جديد','Add question')} onClick={()=>add('mcq')}>+</button>
    <button type="button" className="qs1__link" onClick={()=>add('task')}>+ {t('مهمة','Task')}</button>
    <button type="button" className="qs1__link" onClick={()=>setAll(v=>!v)}>{all?t('إخفاء القائمة','Hide list'):t('كل الأسئلة','All questions')} ({list.length})</button></div>
   {all&&list.map((x,i)=><button type="button" key={i} className={'studio-row'+(i===idx?' on':'')} onClick={()=>{setSel(i);setAll(false);}}><b>{i+1}</b><span>{x.question?.prompt||x.detail||x.label}</span><em>{chip[kindOf(x)]}</em></button>)}
  </aside>
  <div className="studio-card">
   <div className="studio-head"><h4>{box?t('صندوق','Box'):t('قطاع','Slice')} {idx+1}</h4><div><button type="button" className="icon-button" onClick={()=>move(-1)} disabled={idx===0} aria-label={t('أعلى','Up')}><ArrowUp size={16}/></button><button type="button" className="icon-button" onClick={()=>move(1)} disabled={idx===list.length-1} aria-label={t('أسفل','Down')}><ArrowDown size={16}/></button><button type="button" className="icon-button" onClick={remove} disabled={list.length<=2} aria-label={t('حذف','Delete')}><Trash2 size={16}/></button></div></div>
   <div className="studio-step"><h5><b>1</b>{t('نوع السؤال','Question type')}</h5><div className="type-pills">{types.map(x=><button type="button" key={x} className={x===k?'on':''} onClick={()=>x!==k&&setType(x)}>{chip[x]}</button>)}</div></div>
   <div className="studio-step"><h5><b>2</b>{k==='task'||k==='extra'||k==='penalty'?t('اكتب المهمة أو الرسالة','Write the task or message'):t('اكتب السؤال','Write the question')}</h5><textarea rows={3} value={q?.prompt??it.detail} placeholder={k==='task'?t('مثال: اشرح خطوة من إجراءات الاستيراد في دقيقة','Example: explain one import step in one minute'):t('مثال: أي مستند يصدره الخط الملاحي كإثبات للشحن؟','Example: Which document does the shipping line issue as proof of shipment?')} onChange={e=>setText(e.target.value)}/></div>
   {q&&<div className="studio-step"><h5><b>3</b>{t('صورة أو فيديو (اختياري)','Image or video (optional)')}</h5><div className="form-columns"><select value={q.media?.type||'image'} onChange={e=>setQ({media:{type:e.target.value,url:q.media?.url||'',alt:q.media?.alt||''}})}><option value="image">{t('صورة','Image')}</option><option value="video">{t('فيديو','Video')}</option></select><input dir="ltr" placeholder="https://..." value={q.media?.url||''} onChange={e=>setQ({media:{type:q.media?.type||'image',url:e.target.value,alt:q.media?.alt||''}})}/></div><input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" disabled={busy} onChange={onFile}/>{busy&&<span className="muted">{t('جاري الرفع…','Uploading…')}</span>}{err&&<span className="error-banner">{err}</span>}{q.media?.url&&<StageMedia media={q.media}/>}</div>}
   {q&&<div className="studio-step"><h5><b>4</b>{t('الاختيارات (علّم الإجابة الصحيحة)','Choices (mark the correct one)')}</h5>{(q.options||[]).map((o:string,i:number)=><label key={i} className="choice-row"><input type="radio" name="studio-correct" checked={(q.correct??0)===i} onChange={()=>setQ({correct:i})}/><input value={o} disabled={k==='tf'} placeholder={t('اختيار ','Choice ')+(i+1)} onChange={e=>setQ({options:q.options.map((x:string,j:number)=>j===i?e.target.value:x)})}/></label>)}{k==='mcq'&&<div className="choice-tools">{(q.options||[]).length<4&&<button type="button" className="text-button" onClick={()=>setQ({options:[...q.options,'']})}>+ {t('اختيار','Choice')}</button>}{(q.options||[]).length>2&&<button type="button" className="text-button danger" onClick={()=>setQ({options:q.options.slice(0,-1),correct:Math.min(q.correct??0,q.options.length-2)})}>− {t('حذف آخر اختيار','Remove last choice')}</button>}</div>}</div>}
   {q&&k!=='task'&&<details className="qs1__more"><summary>{t('شرح الإجابة (اختياري)','Answer explanation (optional)')}</summary><textarea rows={2} maxLength={500} value={(q as any).explanation||''} placeholder={t('ليه ده الصح؟ بيظهر بعد الإجابة','Why is it correct? Shown after the answer')} onChange={e=>setQ({explanation:e.target.value})}/></details>}
   <div className="studio-step"><h5><b>{q?5:3}</b>{t('النقاط','Points')}</h5><div className="form-columns"><label>{t('النقاط','Points')}<input type="number" min={-10000} max={10000} value={it.points} onChange={e=>patch({points:Number(e.target.value)})}/></label>{!box&&<label className="checkbox-label"><input type="checkbox" checked={Number(it.multiplier)>1} onChange={e=>patch({multiplier:e.target.checked?2:undefined})}/>{t('نقاط مضاعفة ×2','Double points ×2')}</label>}</div></div>
   <div className="studio-next"><button type="button" className="btn secondary" disabled={idx===0} onClick={()=>setSel(idx-1)}>{t('السابق','Back')}</button><button type="button" className="btn primary" onClick={()=>idx===list.length-1?add('mcq'):setSel(idx+1)}>{idx===list.length-1?t('+ سؤال جديد','+ New question'):t('السؤال التالي','Next question')}</button></div>
  </div></div>;
}
function BulkFill({ar,hint,onAdd}:{ar:boolean;hint:string;onAdd:(lines:string[])=>void}){
 const [text,setText]=useState('');
 const lines=text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,40);
 return <div className="bulk-fill"><p>{hint}</p><textarea value={text} onChange={e=>setText(e.target.value)} rows={4} placeholder={ar?'عرّف مصطلح ACI\nاقترح فكرة لتقليل الأخطاء\nاشرح خطوة من الإجراءات':'Define the term ACI\nSuggest one idea to cut errors\nExplain one step'}/><button type="button" className="btn secondary" disabled={!lines.length} onClick={()=>{onAdd(lines);setText('');}}>{ar?'إضافة '+lines.length+' عنصر':'Add '+lines.length+' items'}</button></div>;
}
export default function Builder({ar,initial,onClose,onCreated,onGoHome,source,live,owner}:{ar:boolean;initial:string;onClose:()=>void;onCreated:(c:string)=>void;onGoHome?:()=>void;source?:any;live?:any;owner?:string}){
 const t=(a:string,e:string)=>ar?a:e,seed=source||{};
 const [title,setTitle]=useState(seed.title||t('جلسة جديدة (مسودة)','New session (draft)')),[lang,setLang]=useState(seed.language||(ar?'ar':'en')),[teams,setTeams]=useState(!!seed.teams),[deck,setDeck]=useState<Activity[]>(seed.activities|| (initial==='all'?(source?types.map(type=>newSessionActivity(type,ar?'ar':'en')):[]):[newSessionActivity(initial,ar?'ar':'en')])),[settings,setSettings]=useState(seed.settings||{tie:'shared',progression:'manual',reveal:'auto',teamNames:['Lightning','Wave'],teamScoring:'sum'}),[survey,setSurvey]=useState<any>(seed.survey||null);
 const [surveyEditor,setSurveyEditor]=useState(false),[surveyDraft,setSurveyDraft]=useState<any>({title:ar?'تقييم الجلسة':'Session feedback',purpose:'feedback',anonymous:true,stage:'after-ceremony',questions:[{prompt:ar?'إزاي تقيّم الجلسة؟':'How would you rate the session?',kind:'rating'}]}),[edit,setEdit]=useState<number|null>(null),[adding,setAdding]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[layout,setLayout]=useState('timeline'),[review,setReview]=useState(false),[saved,setSaved]=useState(''),[preview,setPreview]=useState(false),[simulate,setSimulate]=useState<{activities:Activity[];index:number}|null>(null),[banks,setBanks]=useState<any[]>([]);
 const draft=useRef<{id?:string;version?:number}>({id:seed.draftId,version:seed.version}),saveFlight=useRef<Promise<void>|null>(null),payload=useRef<any>(null),dirty=useRef(false),drag=useRef<number|null>(null),mounted=useRef(false);
 const recoveryKey='arena-draft-recovery:'+(owner||'trainer');
 payload.current={title,language:lang,teams,activities:deck,settings,survey};
 useEffect(()=>{api('drafts?kind=survey').then(r=>setBanks(r.items)).catch(()=>{});},[]);
 useEffect(()=>{if(mounted.current){dirty.current=true;localStorage.setItem(recoveryKey,JSON.stringify(payload.current));}mounted.current=true;const timer=setTimeout(()=>{if(dirty.current&&!live)save();},1400);return()=>clearTimeout(timer);},[title,lang,teams,deck,settings,survey]);
 const templateRef=useRef<{id?:string;version?:number}>({});
 async function saveTemplate(){
  if(!window.confirm(t('هتتحفظ الجلسة دي كقالب وكل المدربين هيشوفوه في مكتبتي ← قوالب الجلسات. تكمل؟','This saves the session as a template that every trainer can see under Library > Session templates. Continue?')))return;
  setError('');
  try{const r=await api('drafts',{...templateRef.current,title,kind:'template',visibility:'shared',payload:structuredClone(payload.current)});templateRef.current={id:r.id,version:r.version};setSaved(t('✓ تم حفظ القالب. هتلاقيه في مكتبتي ← قوالب الجلسات، وكل المدربين يقدروا يشوفوه.','✓ Template saved. Find it under Library > Session templates; all trainers can see it.'));}
  catch(e:any){setError(e.message);}
 }
 async function saveDraftNow(){await save();if(!dirty.current)setSaved(t('✓ تم حفظ المسودة. هتلاقيها في مكتبتي ← المسودات (والحفظ بيتم تلقائي كمان).','✓ Draft saved. Find it under Library > Drafts (it also saves automatically).')+' · '+new Date().toLocaleTimeString(ar?'ar-EG':'en-GB'));}
 // All changes during an in-flight request are saved in a following pass.
 // A manual create waits for the queue; never report Saved for an old snapshot.
 async function save(kind='session',visibility='personal',required=false){
  if(live)return;
  if(saveFlight.current){
   await saveFlight.current;
   if(dirty.current||required)return save(kind,visibility,required);
   return;
  }
  const run=async()=>{
   let first=required;
   do{
    if(!first&&!dirty.current)break;
    first=false;
    const snapshot=structuredClone(payload.current);
    setSaved(t('جارٍ الحفظ…','Saving…'));
    const r=await api('drafts',{...draft.current,title:snapshot.title,kind,visibility,payload:snapshot});
    draft.current={id:r.id,version:r.version};
    dirty.current=JSON.stringify(payload.current)!==JSON.stringify(snapshot);
   }while(dirty.current);
   setSaved(t('تم الحفظ','Saved')+' · '+new Date().toLocaleTimeString(ar?'ar-EG':'en-GB'));
  };
  const flight=run();
  saveFlight.current=flight;
  try{await flight;}
  catch(e:any){
   dirty.current=true; // Keep the newest draft locally for a later retry.
   setSaved(errorText(e.message,ar));
   if(required)throw e;
  }finally{if(saveFlight.current===flight)saveFlight.current=null;}
 }
 async function saveInlineSurvey(){
  setBusy(true);setError('');
  try{
   if(!surveyDraft.title?.trim()||!surveyDraft.questions?.length||surveyDraft.questions.some((q:any)=>!q.prompt?.trim()))throw Error('SURVEY');
   const draft={...surveyDraft,title:surveyDraft.title.trim()};
   const result=await api('drafts',{title:draft.title,kind:'survey',visibility:'personal',payload:draft});
   const item={id:result.id,title:draft.title,payload:draft};
   setBanks(current=>[item,...current.filter(x=>x.id!==item.id)]);
   setSurvey({...draft,id:result.id});
   setSurveyEditor(false);
   setSaved(t('تم إنشاء الاستبيان وربطه بالجلسة','Survey created and attached to session'));
  }catch(e:any){setError(e.message==='DECK'?'SURVEY':e.message||'SURVEY');}
  finally{setBusy(false);}
 }
 function move(i:number,to:number){if(to<0||to>=deck.length)return;const n=[...deck];const [a]=n.splice(i,1);n.splice(to,0,a);setDeck(n);}
 async function create(){setBusy(true);setError('');try{validateDeck(deck);if(live){await api('control',{code:live.code,revision:live.revision,action:'editfuture',activities:deck});onCreated(live.code);return;}await save('session','personal',true);const r=await api('sessions',{...payload.current,title,review:true});localStorage.removeItem(recoveryKey);onCreated(r.code);}catch(e:any){setError(e.message);}finally{setBusy(false);}}
 function simulateSession(){if(!deck.length)return;setPreview(false);setSimulate({activities:structuredClone(deck),index:0});}
 function simulateActivity(i:number){if(!deck[i])return;setSimulate({activities:[structuredClone(deck[i])],index:0});}
 function changeStarterDeck(blank:boolean){
  if(live)return;
  if(deck.length&&!window.confirm(t('تغيير نقطة البداية هيستبدل الأنشطة الموجودة في المحرر. احفظ نسخة لو محتاجها. تكمل؟',
   'Changing the starter deck replaces the activities currently in the editor. Save a copy if needed. Continue?')))return;
  setDeck(blank?[]:types.map(type=>newSessionActivity(type,lang==='en'?'en':'ar')));
  setAdding(blank);
  setSaved(t('تم تحديث نقطة البداية. احفظ المسودة لو حابب تحتفظ بيها.','Starter deck updated. Save your draft to keep it.'));
 }
 function useSessionTemplate(template:SessionTemplateId){
  if(live)return;
  if(deck.length&&!window.confirm(t(
   'القالب هيستبدل الأنشطة الموجودة في المحرر. لو محتاجهم احفظ نسخة أولًا. تكمل؟',
   'This template replaces the current editor activities. Save a copy first if needed. Continue?')))return;
  setDeck(makeSessionStarter(template,lang==='en'?'en':'ar'));
  if(template==='importverse'){setTitle('ImportVerse — The Ultimate Import Challenge');setSettings((x:any)=>({...x,progression:'manual'}));}
  setAdding(false);
  setSaved(t('اتحمّل قالب البداية. راجع المحتوى والوقت وعدّله قبل إنشاء الجلسة.',
    'Starting template loaded. Review and edit all content and timings before creating the session.'));
 }
 const agenda=estimateSessionAgenda(deck);
 function leaveEditor(goHome:boolean){
  if(busy)return;
  // Both X and Home must protect unapplied changes to a live session.
  if(live&&dirty.current&&!window.confirm(t(
   'عندك تعديلات على الجلسة لسه ما اتطبقتش. تخرج من غير تطبيقها؟',
   'You have unapplied session edits. Leave without applying them?')))return;
  if(!live){
   // Recovery is independent of server saving and never modifies the live room.
   try{localStorage.setItem(recoveryKey,JSON.stringify(payload.current));}catch{}
  }
  if(goHome&&onGoHome)onGoHome();else onClose();
 }
 function leaveForHome(){if(onGoHome)leaveEditor(true);}
 function restore(){try{const x=JSON.parse(localStorage.getItem(recoveryKey)||'null');if(x){setTitle(x.title);setDeck(x.activities);setLang(x.language);setTeams(x.teams);setSettings(x.settings);setSurvey(x.survey);}}catch{}}
 return <div className="modal-backdrop"><section className="builder modal builder-v2" role="dialog" aria-modal="true" aria-labelledby="builder-title"><header className="modal-header"><div><span className="eyebrow">{live?'LIVE · FUTURE ACTIVITIES':'DIRECT YOUR NEXT EXPERIENCE'}</span><h2 id="builder-title">{review?t('راجع الرحلة قبل فتح الساحة','Review your journey'):t('استوديو تصميم الجلسة','Session studio')}</h2><small className="muted" role="status">{saved}</small></div><div className="trainer-builder-header-actions">{onGoHome&&<button type="button" className="trainer-home-button" onClick={leaveForHome} disabled={busy} aria-label={t('الرجوع للصفحة الرئيسية','Back to home')}><Home size={17}/><span>{t('الصفحة الرئيسية','Home')}</span></button>}<button className="icon-button" onClick={()=>leaveEditor(false)} aria-label={t('إغلاق','Close')}><X/></button></div></header>
 {review?<div className="review-session"><span className="review-symbol"><Layers size={50}/></span><h2>{title}</h2><p>{deck.length} {t('أنشطة · QR واحد · حتى 80 مشارك','activities · One QR · Up to 80 participants')}</p><p className="builder-plan-forecast">{t('زمن الأسئلة المؤقتة والانتقالات التقريبي: ','Approx. timed questions & transitions: ')}<b>{Math.ceil(agenda.totalSeconds/60)} {t('دقيقة','min')}</b><small> · {t('يشمل تقديرًا لوقت النقاش والتطبيق؛ المدة الفعلية حسب إدارتك','Includes assumed discussion and practice time; actual duration varies')}</small>{agenda.untimedSteps>0&&<small> · {agenda.untimedSteps} {t('خطوة بإيقاع المدرب غير محسوبة','trainer-paced steps not timed')}</small>}</p>{(()=>{const cs=sessionChecks(deck,ar);return <div className={'readiness '+(cs.some(c=>c.level==='error')?'bad':cs.length?'warn':'ok')} role="status"><b>{cs.length===0?t('الجلسة جاهزة للانطلاق ✓','Session is ready to launch ✓'):t(`${cs.length} ملاحظة قبل الانطلاق`,`${cs.length} note(s) before launch`)}</b>{cs.length>0&&<ul>{cs.map((c,i)=><li key={i} className={c.level}>{c.text}</li>)}</ul>}</div>;})()}<div className="review-metrics"><b>{teams?t('فرق','Teams'):t('أفراد','Individual')}</b><b>{settings.tie==='shared'?t('ترتيب مشترك عند التعادل','Shared ranks'):settings.tie==='correct'?t('الأكثر صحة أولًا','Most correct first'):t('الأسرع أولًا','Fastest first')}</b><b>{survey?t('استبيان ختامي مرتبط','End survey attached'):t('بدون استبيان','No end survey')}</b></div><ol>{deck.map((a,i)=><li key={i}><b>{activityLabel(a,ar)}</b><span>{a.prompt}</span><small>{a.questions?.length||a.rooms?.length||1} {(a.questions?.length||a.rooms?.length||1)===1?t('خطوة','step'):t('خطوات','steps')}</small></li>)}</ol><div className="arena-simulator-review-actions"><button className="btn secondary" onClick={()=>setReview(false)}><ChevronLeft size={18}/>{t('ارجع للتحرير','Back to editing')}</button><button className="btn primary" onClick={simulateSession}><Play size={17}/>{t('محاكاة الجلسة كاملة','Simulate full session')}</button></div></div>:<div className="builder-body"><div className="builder-settings"><label>{t('اسم الجلسة','Session name')}<input maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} disabled={!!live}/></label><div className="form-columns"><label>{t('اللغة الافتراضية','Default language')}<select value={lang} onChange={e=>setLang(e.target.value)} disabled={!!live}><option value="ar">العربية</option><option value="en">English</option></select></label><label>{t('المشاركة','Participation')}<select value={teams?'teams':'solo'} onChange={e=>setTeams(e.target.value==='teams')} disabled={!!live}><option value="solo">{t('أفراد','Individual')}</option><option value="teams">{t('فرق','Teams')}</option></select></label></div>{teams&&<label>{t('أسماء الفرق، كل فريق في سطر','Team names, one per line')}<textarea rows={3} disabled={!!live} value={settings.teamNames?.join('\n')} onChange={e=>setSettings({...settings,teamNames:e.target.value.split('\n')})}/></label>}
 <label>{t('حسم التعادل، يُثبَّت قبل الانطلاق','Tie rule, locked before launch')}<select disabled={!!live} value={settings.tie} onChange={e=>setSettings({...settings,tie:e.target.value})}><option value="shared">{t('نفس المركز للنقاط المتساوية','Share rank for equal scores')}</option><option value="correct">{t('الأكثر إجابات صحيحة','Most correct answers')}</option><option value="speed">{t('أقل زمن إجابة إجمالي','Lowest total response time')}</option></select></label><fieldset className="design-fieldset prize-fields"><legend>{t('جوائز المنصة (اختياري)','Podium prizes (optional)')}</legend>{[0,1,2].map(i=><label key={i}>{[t('جائزة المركز الأول','1st place prize'),t('جائزة المركز الثاني','2nd place prize'),t('جائزة المركز الثالث','3rd place prize')][i]}<input disabled={!!live} maxLength={80} value={settings.prizes?.[i]||''} placeholder={t('مثال: سماعة لاسلكية','e.g. Wireless headphones')} onChange={e=>{const prizes=[0,1,2].map(j=>j===i?e.target.value:(settings.prizes?.[j]||''));setSettings({...settings,prizes});}}/></label>)}</fieldset><label>{t('تقدم الجلسة','Session progression')}<select disabled={!!live} value={settings.progression} onChange={e=>setSettings({...settings,progression:e.target.value})}><option value="manual">{t('بقرار المدرب','Trainer controlled')}</option><option value="auto">{t('تلقائي بعد النتيجة مع تدخل المدرب','Automatic after results, trainer can intervene')}</option></select></label><label>{t('كشف الإجابات','Answer reveal')}<select disabled={!!live} value={settings.reveal} onChange={e=>setSettings({...settings,reveal:e.target.value})}><option value="auto">{t('بعد غلق الإجابات','After answers close')}</option><option value="manual">{t('عندما يختار المدرب','When trainer chooses')}</option></select></label>{teams&&<label>{t('تجميع نقاط الفرق','Team aggregation')}<select disabled={!!live} value={settings.teamScoring} onChange={e=>setSettings({...settings,teamScoring:e.target.value})}><option value="sum">{t('المجموع','Sum')}</option><option value="average">{t('المتوسط لكل عضو','Average per member')}</option></select></label>}
 <label>{t('الاستبيان الختامي','End-of-session survey')}<select disabled={!!live} value={survey?.id||''} onChange={e=>{const x=banks.find(x=>x.id===e.target.value);setSurvey(x?{...x.payload,id:x.id}:null);}}><option value="">{t('بدون استبيان','No survey')}</option>{banks.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>{!live&&<button type="button" className="btn secondary" onClick={()=>setSurveyEditor(!surveyEditor)}><Plus size={16}/>{surveyEditor?t('إغلاق محرر الاستبيان','Close survey editor'):t('إنشاء استبيان جديد من هنا','Create a survey here')}</button>}
 {surveyEditor&&!live&&<div className="inline-survey-designer"><h3>{t('صمم الاستبيان واربطه بالجلسة','Design and attach a survey')}</h3>
 <label>{t('عنوان الاستبيان','Survey title')}<input maxLength={100} value={surveyDraft.title} onChange={e=>setSurveyDraft({...surveyDraft,title:e.target.value})}/></label>
 <label>{t('الغرض','Purpose')}<select value={surveyDraft.purpose} onChange={e=>setSurveyDraft({...surveyDraft,purpose:e.target.value})}><option value="needs">{t('احتياجات تدريبية','Training needs')}</option><option value="feedback">{t('تقييم الجلسة','Session feedback')}</option><option value="impact">{t('قياس أثر التدريب','Training impact')}</option></select></label>
 <label>{t('خصوصية الإجابات','Response privacy')}<select value={surveyDraft.anonymous?'anonymous':'identified'} onChange={e=>setSurveyDraft({...surveyDraft,anonymous:e.target.value==='anonymous'})}><option value="anonymous">{t('مجهول الهوية','Anonymous')}</option><option value="identified">{t('باسم المتدرب','Identified')}</option></select></label>
 {surveyDraft.questions.map((q:any,i:number)=><fieldset key={i} className="design-fieldset"><legend>{t('السؤال','Question')} {i+1}</legend><input maxLength={400} value={q.prompt} onChange={e=>setSurveyDraft({...surveyDraft,questions:surveyDraft.questions.map((v:any,j:number)=>i===j?{...v,prompt:e.target.value}:v)})} placeholder={t('اكتب السؤال','Enter the question')}/>
 <select value={q.kind} onChange={e=>setSurveyDraft({...surveyDraft,questions:surveyDraft.questions.map((v:any,j:number)=>i===j?{...v,kind:e.target.value,options:v.options||[t('نعم','Yes'),t('لا','No')]}:v)})}><option value="rating">{t('تقييم من 1 إلى 5','Rating 1–5')}</option><option value="choice">{t('اختيارات','Multiple choice')}</option><option value="text">{t('نص حر','Free text')}</option></select>
 {q.kind==='choice'&&<label>{t('الاختيارات (كل سطر اختيار)','Choices, one per line')}<textarea rows={3} value={(q.options||[]).join('\n')} onChange={e=>setSurveyDraft({...surveyDraft,questions:surveyDraft.questions.map((v:any,j:number)=>i===j?{...v,options:e.target.value.split('\n')}:v)})}/></label>}
 <button type="button" className="text-button" disabled={surveyDraft.questions.length<=1} onClick={()=>setSurveyDraft({...surveyDraft,questions:surveyDraft.questions.filter((_:any,j:number)=>j!==i)})}><Trash2 size={14}/>{t('حذف السؤال','Remove question')}</button></fieldset>)}
 <button type="button" className="text-button" disabled={surveyDraft.questions.length>=100} onClick={()=>setSurveyDraft({...surveyDraft,questions:[...surveyDraft.questions,{prompt:'',kind:'rating'}]})}><Plus size={14}/>{t('إضافة سؤال','Add question')}</button>
 <button type="button" className="btn primary" disabled={busy} onClick={saveInlineSurvey}><Check size={16}/>{t('حفظ وربط الاستبيان','Save and attach survey')}</button>
 </div>}
 {survey&&<label>{t('توقيت الاستبيان','Survey timing')}<select value={survey.stage} onChange={e=>setSurvey({...survey,stage:e.target.value})}><option value="before-ceremony">{t('قبل التتويج','Before ceremony')}</option><option value="after-ceremony">{t('بعد التتويج','After ceremony')}</option></select></label>}
 <div className="builder-tip"><Zap size={20}/><p>{t('كل متدرب يختار لغته ويدخل مرة واحدة. المتأخر ينتظر موافقتك.','Each participant chooses a language and joins once. Late arrivals wait for your approval.')}</p></div>{!live&&<button className="text-button" onClick={restore}>{t('استرجاع آخر مسودة على الجهاز','Restore last device draft')}</button>}</div>
 <div className="builder-sequence">
 {!live&&<div className="builder-starter-panel">
   <div className="builder-starter-heading"><Layers size={20}/><b>{t('اختار طريقة تجهيز جلستك','CHOOSE YOUR SESSION START')}</b></div>
   <div className="builder-starter-actions">
    <button type="button" className="btn secondary" onClick={()=>changeStarterDeck(true)}><Plus size={16}/>{t('ابدأ بجلسة فاضية','Start with a blank session')}</button>
    <button type="button" className="btn secondary" onClick={()=>changeStarterDeck(false)}><Layers size={16}/>{t('حمّل نماذج الألعاب العشرة','Load all 10 game examples')}</button>
   </div>
   <div className="builder-session-templates" aria-label={t('قوالب مدة الجلسة','Session-duration starter templates')}>
    {sessionTemplateOptions.map(option=><button type="button" key={option.id}
      className="builder-session-template" onClick={()=>useSessionTemplate(option.id)}
      aria-label={ar?option.ar:option.en}>
      <Clock size={18}/><span><strong>{ar?option.ar:option.en}</strong><small>{ar?option.arDetail:option.enDetail}</small></span>
      <ChevronLeft size={17} className="builder-session-template__arrow"/>
    </button>)}
   </div>
   <p>{t('لو في أنشطة عندك بالفعل هنطلب تأكيد قبل استبدالها.','You will be asked to confirm before replacing an existing deck.')}</p>
  </div>}
 <div className="builder-planning-summary" role="status">
  <span><Clock size={18}/>{t('تقدير مبدئي للوقت','DRAFT TIME ESTIMATE')}</span>
  <strong>{Math.ceil(agenda.totalSeconds/60)} {t('دقيقة','min')}</strong>
  <small>{t('المدة تقديرية، وتشمل وقت الأنشطة المخطط والمناقشة والانتقالات؛ المدرب يتحكم في بدء كل نشاط.',
   'Estimated duration includes planned activities, discussion and transitions; trainer controls when each round starts.')}
   {agenda.untimedSteps>0&&<> · {agenda.untimedSteps} {t('خطوة بدون مؤقت','untimed steps')}</>}
  </small>
 </div>
 <div className="section-heading"><h3><Layers size={18}/>{t('مسار التجربة','Experience timeline')} <small>{deck.length}</small></h3><div className="segment">{['timeline','cards','list'].map(v=><button key={v} className={v===layout?'selected':''} onClick={()=>setLayout(v)}>{v==='timeline'?t('مسار','Timeline'):v==='cards'?t('بطاقات','Cards'):t('قائمة','List')}</button>)}</div></div><div className={'deck-list layout-'+layout}>{deck.map((a,i)=>{const started=live&&live.activities.slice(0,live.current+1).some((x:any)=>x.group===i);return <div className={'deck-row '+(started?'started':'')} key={i} draggable={!started} onDragStart={()=>drag.current=i} onDragOver={e=>e.preventDefault()} onDrop={()=>{if(drag.current!==null&&!started)move(drag.current,i);drag.current=null;}}><GripVertical size={17} className="muted"/><span className="sequence-number">{String(i+1).padStart(2,'0')}</span><ActivityArt activity={a} label={activityLabel(a,ar)} className="deck-cover"/><button className="deck-content" onClick={()=>setEdit(i)}><b>{activityLabel(a,ar)}</b><span>{a.prompt}</span><small>{a.questions?.length?`${a.questions.length} ${t('سؤال','questions')}`:a.rooms?.length?`${a.rooms.length} ${t('غرف','rooms')}`:a.type==='Meta Plan'?t('بدون توقيت أو نقاط','No timer or points'):a.timer?`${a.timer}s`:t('بإيقاع المدرب','Trainer paced')}</small></button><div className="deck-controls"><button className="icon-button arena-simulator-single" aria-label={t('جرّب النشاط','Try activity')} title={t('جرّب النشاط','Try activity')} onClick={()=>simulateActivity(i)}><Play size={15}/></button><button className="icon-button" aria-label={t('تعديل','Edit')} onClick={()=>setEdit(i)}><Pencil size={15}/></button><button className="icon-button" disabled={!!started||i===0} aria-label={t('لأعلى','Move up')} onClick={()=>move(i,i-1)}><ArrowUp size={15}/></button><button className="icon-button" disabled={!!started||i===deck.length-1} aria-label={t('لأسفل','Move down')} onClick={()=>move(i,i+1)}><ArrowDown size={15}/></button><button className="icon-button danger" disabled={!!started} aria-label={t('حذف','Remove')} onClick={()=>setDeck(deck.filter((_,n)=>n!==i))}><Trash2 size={15}/></button></div></div>;})}</div><button className="add-activity" onClick={()=>setAdding(!adding)}><Plus size={17}/>{t('أضف نشاطًا','Add activity')}</button>{adding&&<div className="type-picker">{types.map((type,i)=><button key={type} onClick={()=>{setDeck([...deck,newSessionActivity(type,lang==='en'?'en':'ar')]);setEdit(deck.length);setAdding(false);}}>{ar?arTypes[i]:type}<Plus size={14}/></button>)}</div>}
 <div className="builder-help">{t('اسحب الأنشطة لترتيبها. افتح كل نشاط لإضافة الأسئلة والمراحل وضبط وزنه في الترتيب العام.','Drag to reorder. Open activities to add questions and stages and set their overall scoring weight.')}</div></div></div>}
 {error&&<div className="error-banner">{errorText(error,ar)}</div>}<div className="modal-footer"><div className="hero-actions">{!live&&<><button className="text-button" title={t('بيحفظ شغلك كمسودة خاصة بيك في مكتبتي ← المسودات. الحفظ بيتم تلقائي كمان.','Saves your work as a private draft under Library > Drafts. It also auto-saves.')} onClick={saveDraftNow}><Save size={16}/>{t('حفظ مسودة','Save draft')}</button><button className="text-button" title={t('بيحفظ الجلسة كقالب يظهر لكل المدربين في مكتبتي ← قوالب الجلسات.','Saves the session as a template every trainer can see under Library > Session templates.')} onClick={saveTemplate}><Copy size={16}/>{t('حفظ كقالب لكل المدربين','Save template for all trainers')}</button>{!review&&<button className="text-button" title={t('بيعرض الرحلة كاملة للقراءة فقط، من غير لعب.','Shows the whole journey read-only, without playing.')} onClick={()=>setPreview(true)}><Eye size={16}/>{t('معاينة الرحلة','Preview journey')}</button>}{!review&&<button className="btn secondary arena-simulator-launch" title={t('بتلعب الجلسة كأنك متدرب، من غير ما تنشئ جلسة حقيقية.','Play the session as a learner would, without creating a real session.')} onClick={simulateSession} disabled={busy||!deck.length}><Play size={17}/>{t('محاكاة الجلسة','Simulate session')}</button>}</>}{saved&&<small className="footer-saved" aria-hidden="true">{saved}</small>}</div><button className="btn primary" disabled={busy||!deck.length} onClick={()=>live||review?create():setReview(true)}>{busy?<span className="loader"/>:<Zap size={18}/>} {live?t('حفظ المستقبل فقط','Save future activities'):review?t('إنشاء الجلسة وفتح الـQR','Create session and open QR'):t('مراجعة وانطلاق','Review & launch')}</button></div></section>
 {edit!==null&&<ActivityEditor ar={ar} activity={deck[edit]} onCancel={()=>setEdit(null)} onSave={a=>{setDeck(deck.map((old,i)=>i===edit?a:old));setEdit(null);}} onSimulate={activity=>setSimulate({activities:[structuredClone(activity)],index:0})}/>}{preview&&<div className="editor-backdrop"><section className="activity-editor modal"><header className="modal-header"><h2>{t('معاينة الرحلة','Journey preview')}</h2><button className="icon-button" onClick={()=>setPreview(false)}><X/></button></header><div className="editor-body">{deck.map((a,i)=><div className="preview-activity" key={i}><span className="eyebrow">{activityLabel(a,ar)}</span><h3>{a.prompt}</h3><p>{a.questions?.map((q:any)=>q.prompt).join(' • ')||a.rooms?.map((r:any)=>r.title).join(' → ')||a.options?.join(' · ')||a.items?.join(' · ')}</p></div>)}<p className="muted">{t('محاكاة آمنة داخل المتصفح، بدون إنشاء جلسة أو QR أو إضافة نقاط حقيقية.','Safe browser-only practice: no new session, QR or live scoring.')}</p><button className="btn primary" disabled={busy} onClick={simulateSession}><Play size={17}/>{t('جرّب الجلسة كاملة','Rehearse full session')}</button></div></section></div>}
 {simulate&&<ArenaSimulator ar={ar} activities={simulate.activities} initialIndex={simulate.index} title={title} onClose={()=>setSimulate(null)}/>}
 </div>;
}
export const puzzleKindMap:Record<string,[string,string]>={'Quiz':['اختيار من متعدد','Multiple choice'],'True/False':['صح أو خطأ','True / False'],'Dropdown':['قائمة منسدلة','Dropdown'],'Match It':['توصيل','Match'],'Order It':['ترتيب','Order'],'Fill Blank':['املأ الفراغ','Fill blank'],'Image Hotspot':['نقطة على صورة','Image hotspot']};
function puzzleKind(type:string,ar:boolean){const k=puzzleKindMap[type];return k?(ar?k[0]:k[1]):type;}
export function cleanMeta(d:Activity):Activity{
 const cats:string[]=(d.categories||[]).map((x:string)=>x.trim()),keepC=cats.map((x,i)=>x?i:-1).filter(i=>i>=0),cmap=new Map(keepC.map((o,n)=>[o,n]));
 const keepI=(d.items||[]).map((x:string,i:number)=>x.trim()?i:-1).filter((i:number)=>i>=0);
 return {...d,categories:keepC.map(i=>cats[i]),items:keepI.map((i:number)=>d.items[i].trim()),assignments:keepI.map((i:number)=>cmap.get(d.assignments?.[i]??0)??0)};
}
function MetaPlanEditor({ar,d,putMany}:{ar:boolean;d:Activity;putMany:(o:any)=>void}){
 const t=(a:string,e:string)=>ar?a:e,cats:string[]=d.categories||[],items:string[]=d.items||[],asg:number[]=d.assignments||[];
 const catName=(i:number)=>cats[i]?.trim()||t('تصنيف','Category')+' '+(i+1);
 const setCat=(i:number,v:string)=>putMany({categories:cats.map((x,j)=>j===i?v:x)});
 const addCat=()=>putMany({categories:[...cats,'']});
 const delCat=(i:number)=>putMany({categories:cats.filter((_,j)=>j!==i),assignments:items.map((_,k)=>{const x=asg[k]??0;return x===i?0:x>i?x-1:x;})});
 const setItem=(i:number,v:string)=>putMany({items:items.map((x,j)=>j===i?v:x)});
 const setAsg=(i:number,v:number)=>putMany({assignments:items.map((_,j)=>j===i?v:asg[j]??0)});
 const addItem=()=>putMany({items:[...items,''],assignments:[...items.map((_,k)=>asg[k]??0),0]});
 const delItem=(i:number)=>putMany({items:items.filter((_,j)=>j!==i),assignments:items.map((_,k)=>asg[k]??0).filter((_,j)=>j!==i)});
 return <div className="meta-editor">
  <section className="meta-block"><h4>{t('1. التصنيفات (الخانات)','1. Categories (the boxes)')}</h4>
   {cats.map((c,i)=><div className="meta-row" key={i}><input value={c} maxLength={80} placeholder={catName(i)} aria-label={catName(i)} onChange={e=>setCat(i,e.target.value)}/><button type="button" className="text-button" disabled={cats.length<=2} onClick={()=>delCat(i)} aria-label={t('احذف التصنيف','Remove category')}><Trash2 size={14}/></button></div>)}
   <button type="button" className="text-button" onClick={addCat}><Plus size={14}/>{t('أضف تصنيف','Add category')}</button>
   <small className="muted">{t('لازم تصنيفين على الأقل.','At least 2 categories.')}</small></section>
  <section className="meta-block"><h4>{t('2. العناصر اللي المتدرب هيصنفها + التصنيف الصحيح لكل عنصر','2. Items the trainee sorts + the correct category for each')}</h4>
   {items.map((it,i)=><div className="meta-row" key={i}><input value={it} maxLength={200} placeholder={t('اكتب العنصر','Type the item')} aria-label={t('عنصر','Item')+' '+(i+1)} onChange={e=>setItem(i,e.target.value)}/><select value={Math.min(asg[i]??0,Math.max(cats.length-1,0))} aria-label={t('التصنيف الصحيح','Correct category')} onChange={e=>setAsg(i,Number(e.target.value))}>{cats.map((_,j)=><option key={j} value={j}>{catName(j)}</option>)}</select><button type="button" className="text-button" disabled={items.length<=1} onClick={()=>delItem(i)} aria-label={t('احذف العنصر','Remove item')}><Trash2 size={14}/></button></div>)}
   <button type="button" className="text-button" onClick={addItem}><Plus size={14}/>{t('أضف عنصر','Add item')}</button>
   <small className="muted">{t('العناصر الفاضية والتصنيفات الفاضية بتتشال وقت الحفظ.','Blank items and categories are dropped on save.')}</small></section>
 </div>;
}
function ScenarioEditor({ar,d,putMany}:{ar:boolean;d:Activity;putMany:(o:any)=>void}){
 const t=(a:string,e:string)=>ar?a:e,nodes:any[]=d.nodes||[];
 const decisions=nodes.filter(n=>!n.ending),endings=nodes.filter(n=>n.ending);
 const label=(n:any)=>(n.ending?t('نهاية ','Ending ')+(endings.indexOf(n)+1):t('موقف ','Situation ')+(decisions.indexOf(n)+1))+(n.id===d.start?t(' (البداية)',' (start)'):'');
 const short=(n:any)=>label(n)+' · '+(n.text||'').slice(0,34);
 const setNodes=(nn:any[],extra:any={})=>putMany({nodes:nn,...extra});
 const patch=(id:string,o:any)=>setNodes(nodes.map(n=>n.id===id?{...n,...o}:n));
 const reaches=(from:string,target:string,seen=new Set<string>()):boolean=>{if(from===target)return true;if(seen.has(from))return false;seen.add(from);const n=nodes.find(x=>x.id===from);return !!n&&!n.ending&&(n.choices||[]).some((c:any)=>reaches(c.next,target,seen));};
 const targets=(n:any,cur:string)=>nodes.filter(x=>x.id!==n.id&&(x.id===cur||!reaches(x.id,n.id)));
 const firstEnd=()=>endings[0]?.id;
 const setChoice=(n:any,k:number,o:any)=>patch(n.id,{choices:n.choices.map((c:any,z:number)=>z===k?{...c,...o}:c)});
 const addChoice=(n:any)=>{const tg=targets(n,'').find(x=>x.ending)||targets(n,'')[0];if(tg)patch(n.id,{choices:[...n.choices,{label:'',next:tg.id,points:0}]});};
 const delChoice=(n:any,k:number)=>patch(n.id,{choices:n.choices.filter((_:any,z:number)=>z!==k),correctChoice:n.correctChoice===k?undefined:(n.correctChoice>k?n.correctChoice-1:n.correctChoice)});
 const delNode=(n:any)=>{const rest=nodes.filter(x=>x.id!==n.id);const fb=rest.find(x=>x.ending)?.id;setNodes(rest.map(x=>x.ending?x:{...x,choices:x.choices.map((c:any)=>c.next===n.id?{...c,next:fb}:c)}));};
 const addDecision=()=>{const e=firstEnd();if(e)setNodes([...nodes,{id:crypto.randomUUID(),text:'',choices:[{label:'',next:e,points:0}]}]);};
 const addEnding=()=>setNodes([...nodes,{id:crypto.randomUUID(),text:'',ending:true}]);
 return <div className="scenario-editor">
  <p className="info-banner">{t('تحدي المواقف = قصة متفرعة. تبدأ بموقف فيه اختيارات، وكل اختيار يوديك لموقف تاني أو لنهاية. اكتب المواقف، وحدد لكل اختيار هيودّي فين وكام نقطة. لازم يبقى فيه نهاية واحدة على الأقل.','A scenario is a branching story. Start with a situation that has choices; each choice leads to another situation or an ending. You need at least one ending.')}</p>
  <label>{t('أول موقف يظهر للمتدرب','First situation shown to learners')}<select value={d.start} onChange={e=>putMany({start:e.target.value})}>{decisions.map(n=><option key={n.id} value={n.id}>{short(n)}</option>)}</select></label>
  {nodes.map(n=><fieldset key={n.id} className={'design-fieldset scenario-node'+(n.ending?' is-end':'')}>
   <legend>{label(n)}</legend>
   <label>{n.ending?t('نص النهاية (اللي بيظهر في آخر القصة)','Ending text (shown at the end)'):t('نص الموقف (اللي المتدرب بيقراه)','Situation text (what the learner reads)')}<textarea rows={2} value={n.text||''} onChange={e=>patch(n.id,{text:e.target.value})}/></label>
   {n.ending?<label>{t('سؤال للنقاش بعد النهاية (اختياري)','Discussion question after the ending (optional)')}<input value={n.discussion||''} onChange={e=>patch(n.id,{discussion:e.target.value})}/></label>:<>
    {n.choices.map((c:any,k:number)=><div className="scenario-choice" key={k}>
     <b>{t('اختيار','Choice')} {k+1}</b>
     <label>{t('نص الاختيار','Choice text')}<input value={c.label||''} onChange={e=>setChoice(n,k,{label:e.target.value})}/></label>
     <div className="form-columns">
      <label>{t('بعد الاختيار ده يروح لـ','After this choice go to')}<select value={c.next} onChange={e=>setChoice(n,k,{next:e.target.value})}>{targets(n,c.next).map(x=><option key={x.id} value={x.id}>{short(x)}</option>)}</select></label>
      <label>{t('النقاط','Points')}<input type="number" min={-10000} max={10000} value={c.points||0} onChange={e=>setChoice(n,k,{points:Math.round(Number(e.target.value)||0)})}/></label>
     </div>
     <label>{t('اللي يظهر للمتدرب بعد ما يختار (اختياري)','Message shown after choosing (optional)')}<input value={c.consequence||''} onChange={e=>setChoice(n,k,{consequence:e.target.value})}/></label>
     <button type="button" className="text-button danger" disabled={n.choices.length<=1} onClick={()=>delChoice(n,k)}><Trash2 size={14}/>{t('احذف الاختيار','Remove choice')}</button>
    </div>)}
    {n.choices.length<6&&<button type="button" className="text-button" onClick={()=>addChoice(n)}><Plus size={14}/>{t('أضف اختيار','Add choice')}</button>}
    <label>{t('الاختيار الأفضل (اختياري، بيظهر في الخريطة النهائية)','Best choice (optional, shown in the final map)')}<select value={Number.isInteger(n.correctChoice)?n.correctChoice:''} onChange={e=>patch(n.id,{correctChoice:e.target.value===''?undefined:Number(e.target.value)})}><option value="">{t('غير محدد','Not set')}</option>{n.choices.map((c:any,k:number)=><option key={k} value={k}>{k+1} · {c.label||'...'}</option>)}</select></label></>}
   <button type="button" className="text-button danger" disabled={n.id===d.start||(n.ending&&endings.length<=1)} onClick={()=>delNode(n)}><Trash2 size={14}/>{n.ending?t('احذف النهاية','Remove ending'):t('احذف الموقف','Remove situation')}{n.id===d.start?t(' (مش ممكن، ده الموقف الأول)',' (not possible, it is the first situation)'):''}</button>
  </fieldset>)}
  <div className="hero-actions"><button type="button" className="btn secondary" onClick={addDecision}><Plus size={16}/>{t('موقف جديد','New situation')}</button><button type="button" className="btn secondary" onClick={addEnding}><Plus size={16}/>{t('نهاية جديدة','New ending')}</button></div>
 </div>;
}
export function ActivityEditor({ar,activity,onCancel,onSave,onSimulate,puzzle}:{ar:boolean;activity:Activity;onCancel:()=>void;onSave:(a:Activity)=>void;onSimulate?:(a:Activity)=>void;puzzle?:boolean}){
 const t=(a:string,e:string)=>ar?a:e,[d,setD]=useState<Activity>(structuredClone(activity)),[mediaBusy,setMediaBusy]=useState(false),[error,setError]=useState(''),[nested,setNested]=useState<{a:Activity;save:(a:Activity)=>void}|null>(null),[bank,setBank]=useState<any[]>([]),[step,setStep]=useState(1),guided=!puzzle,gridType=['Wheel of Fortune','Spin Wheel','Open the Box'].includes(activity.type);
 useEffect(()=>{const keys=(l:any[])=>new Set(l.map((x:any)=>x.payload?.questionBankId));api('drafts?kind=question').then(r=>{const k=keys(r.items);setBank([...r.items,...packQuestions.filter(x=>!k.has(x.payload.questionBankId))]);}).catch(()=>setBank(packQuestions));},[]);
 const put=(key:string,value:any)=>setD({...d,[key]:value}),putMany=(o:any)=>setD(cur=>({...cur,...o}));
 function lines(key:string,label:string){return <label>{label}<textarea rows={4} value={(d[key]||[]).join('\n')} onChange={e=>put(key,e.target.value.split('\n'))}/><small className="muted">{t('عنصر في كل سطر','One item per line')}</small></label>;}
 const questionTypes=['Quiz','True/False','Dropdown','Match It','Order It','Fill Blank','Image Hotspot'];
 function addQuestion(){const q={...sample('Quiz',ar?'ar':'en'),type:'Quiz',section:t('المرحلة الأولى','Stage 1'),points:d.type==='Ultimate Game Show'?1000*(1+(d.questions?.length||0)):1000,speed:true};const qs=d.questions||[{...d,questions:undefined,mainType:undefined}];put('questions',[...qs,q]);}
 async function onMediaFile(event:React.ChangeEvent<HTMLInputElement>){
  const file=event.currentTarget.files?.[0];if(!file)return;
  setMediaBusy(true);setError('');
  try{const media=await uploadArenaMedia(file);setD(old=>({...old,media:{...media,alt:old.media?.alt||''}}));}
  catch(e:any){setError(e.message||'MEDIA');}
  finally{setMediaBusy(false);event.currentTarget.value='';}
 }
 function save(){if(d.type==='Scenario Challenge'&&d.nodes&&d.nodes.some((n:any)=>!(n.text||'').trim()||(n.choices||[]).some((c:any)=>!(c.label||'').trim()))){setError('SCENARIO_BLANK');return;}try{const c=['Meta Plan','Categorize'].includes(d.type)?cleanMeta(d):d;validateActivity(c);onSave(c);}catch{setError('DECK');}}
 if(onSimulate&&['Quiz','Ultimate Game Show'].includes(d.type)&&(!d.questions||d.questions.every((q:Activity)=>isKnowledgeQuestionType(q.type)||q.type==='Ultimate Game Show')))return <QuestionStudio ar={ar} activity={d} onCancel={onCancel} onSave={onSave}/>;
 return <div className="editor-backdrop"><section className="activity-editor modal" role="dialog" aria-modal="true" aria-labelledby="edit-title"><header className="modal-header"><div><span className="eyebrow">{puzzle?t('لغز داخل غرفة الهروب','ESCAPE ROOM PUZZLE'):'ACTIVITY DESIGNER'}</span><h2 id="edit-title">{puzzle?t('تعديل اللغز','Edit puzzle'):activityLabel(d,ar)}</h2></div><button className="icon-button" onClick={onCancel} aria-label={t('إغلاق','Close')}><X/></button></header><div className={'editor-body'+(guided?' guided step-'+step:'')+(puzzle?' puzzle-mode':'')}>{guided&&<EditorSteps ar={ar} step={step} setStep={setStep}/>}{guided&&<p className="step-help ed-s1">{!gridType?t('ابدأ بالعنوان أو التعليمات اللي بيشوفها المتدرب. بعدها حدّد الوقت.','Start with the title or instructions the trainee sees, then set the time.'):d.type==='Open the Box'?t('ابدأ بالعنوان. ده اللي بيظهر للمتدرب فوق الصناديق. مثال: اختار صندوقك واكتشف المفاجأة.','Start with the title shown above the boxes. Example: Pick a box and discover the surprise.'):t('ابدأ بالعنوان. ده اللي بيظهر للمتدرب مع العجلة. مثال: لفّ العجلة واكتشف مهمتك.','Start with the title shown with the wheel. Example: Spin the wheel and find your task.')}</p>}<label className={guided?'ed-s1':undefined}>{puzzle?t('نص اللغز (اللي هيظهر للمتدرب)','Puzzle text (shown to the learner)'):['Meta Plan','Categorize','Escape Room'].includes(d.type)?t('التعليمات اللي بتظهر للمتدرب','Instructions the learner sees'):t(guided?'عنوان اللعبة':'العنوان أو التعليمات',guided?'Game title':'Title or instructions')}<textarea rows={guided?2:3} maxLength={2000} value={d.prompt} onChange={e=>put('prompt',e.target.value)}/></label>
 <details className="activity-media-editor ed-s1" open={!guided}><summary className="adv-sum">{t('صورة أو فيديو للنشاط (اختياري)','Activity image or video (optional)')}</summary><h3 hidden>{t('وسائط النشاط — صورة أو فيديو','Activity media — image or video')}</h3>
 <p className="muted small">{t('ارفع من الجهاز عبر Cloudinary بعد تفعيل الـUnsigned Preset. استخدم وسائط تدريب غير سرية فقط. الصور حتى 10 ميجابايت والفيديو حتى 50 ميجابايت.','Use Cloudinary Unsigned Upload after preset setup or a direct HTTPS link. Public training media only. Images up to 10 MB; videos up to 50 MB.')}</p>
 <label>{t('نوع الوسيط','Media type')}<select value={d.media?.type||'image'} onChange={e=>setD({...d,media:{type:e.target.value,url:d.media?.url||'',alt:d.media?.alt||''}})}><option value="image">{t('صورة','Image')}</option><option value="video">{t('فيديو','Video')}</option></select></label>
 <label>{t('رابط HTTPS مباشر','Direct HTTPS URL')}<input type="url" dir="ltr" value={d.media?.url||''} placeholder="https://..." onChange={e=>setD({...d,media:{type:d.media?.type||'image',url:e.target.value,alt:d.media?.alt||''}})}/></label>
 <label>{t('وصف للوسيط','Media description')}<input value={d.media?.alt||''} maxLength={200} onChange={e=>setD({...d,media:{type:d.media?.type||'image',url:d.media?.url||'',alt:e.target.value}})}/></label>
 <label>{t('رفع من الجهاز (صور 10 ميجابايت / فيديو 50 ميجابايت)','Upload from device (images 10MB / videos 50MB)')}<input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" disabled={mediaBusy} onChange={onMediaFile}/></label>
 {mediaBusy&&<span className="muted">{t('جاري رفع الوسيط…','Uploading media…')}</span>}
 {d.media?.url&&<StageMedia media={d.media}/>}
 {d.media&&<button type="button" className="text-button" onClick={()=>setD({...d,media:undefined})}><Trash2 size={14}/>{t('إزالة الوسيط','Remove media')}</button>}
 </details>
 {puzzle?null:guided?<details className="ed-s3 activity-media-editor"><summary className="adv-sum">{t('خيارات متقدمة: كشف الإجابات','Advanced: answer reveal')}</summary><AnswerRevealSettings ar={ar} activity={d} onChange={changes=>setD(current=>({...current,...changes}))}/></details>:<div><AnswerRevealSettings ar={ar} activity={d} onChange={changes=>setD(current=>({...current,...changes}))}/></div>}
 {!['Meta Plan','Escape Room','Flashcards','Wheel of Fortune','Open the Box'].includes(d.type)&&!d.nodes&&<div className="form-columns ed-s1"><label>{t('الوقت بالثواني','Time in seconds')}<input type="number" min={5} max={3600} value={d.timer} onChange={e=>put('timer',Number(e.target.value))}/></label><label>{t('اسم القسم / المرحلة','Section / stage')}<input value={d.section||''} onChange={e=>put('section',e.target.value)}/></label></div>}
 {!['Live Poll','Meta Plan','Flashcards'].includes(d.type)&&<div className={'form-columns'+(guided||puzzle?' ed-s3':'')}><label>{t('وزن النشاط في الترتيب العام','Overall scoring weight')}<input type="number" min={0} max={10} step={.1} value={d.weight??1} onChange={e=>put('weight',Number(e.target.value))}/></label><label>{t('النقاط الأساسية','Base points')}<input type="number" min={0} max={10000} value={d.points??1000} onChange={e=>put('points',Number(e.target.value))}/></label></div>}
 {['Quiz','Ultimate Game Show'].includes(d.type)&&<><div className="form-columns"><label>{t('احتساب السرعة','Speed scoring')}<select value={d.speed===false?'off':'on'} onChange={e=>put('speed',e.target.value==='on')}><option value="on">{t('نعم · 50–100% من النقاط','On · 50–100% of points')}</option><option value="off">{t('نقاط ثابتة','Fixed points')}</option></select></label>{d.type==='Ultimate Game Show'&&<><label>{t('مشاركة المرحلة','Stage participation')}<select value={d.participation||'all'} onChange={e=>put('participation',e.target.value)}><option value="all">{t('كل المشاركين','Everyone')}</option><option value="individual">{t('متسابق واحد','One contestant')}</option><option value="head-to-head">{t('مواجهة بين متسابقين','Head to head')}</option><option value="team">{t('فريق أو مجموعة يختارها المدرب','Trainer-selected team/group')}</option></select></label><label>{t('خصم الإجابة الخاطئة','Wrong-answer penalty')}<input type="number" min={0} max={10000} value={d.wrongPenalty||0} onChange={e=>put('wrongPenalty',Number(e.target.value))}/></label><label>{t('رهان قبل السؤال','Commit bet before question')}<select value={d.betEnabled?'on':'off'} onChange={e=>put('betEnabled',e.target.value==='on')}><option value="off">{t('بدون رهان','Off')}</option><option value="on">{t('تفعيل من الرصيد المتاح','On, from available balance')}</option></select></label></>}</div>{!puzzle&&<button className="add-activity" onClick={addQuestion}><Plus size={17}/>{t('إضافة سؤال / مرحلة','Add question / stage')}</button>}{d.questions&&<div className="nested-list">{d.questions.map((q:Activity,i:number)=><div key={i}><span>{i+1}. {q.section} · {q.prompt}</span><button className="icon-button" onClick={()=>setNested({a:q,save:a=>put('questions',d.questions.map((x:any,j:number)=>i===j?a:x))})}><Pencil size={15}/></button><button className="icon-button" onClick={()=>put('questions',d.questions.filter((_:any,j:number)=>i!==j))}><Trash2 size={15}/></button></div>)}</div>}{bank.length>0&&<label>{t('إضافة من بنك الأسئلة','Add from question bank')}<select value="" onChange={e=>{const x=bank.find(x=>x.id===e.target.value);if(x)put('questions',[...(d.questions||[]),x.payload]);}}><option value="">{t('اختر سؤالًا','Select question')}</option>{bank.map(x=><option value={x.id} key={x.id}>{x.title}</option>)}</select></label>}</>}
<div className="ed-s2"> {!d.questions&&questionTypes.includes(d.type)&&<label>{t('نوع السؤال','Question type')}<select value={d.type} onChange={e=>{const type=e.target.value;const s=sample(type,ar?'ar':'en');setD({...s,type,prompt:d.prompt,section:d.section,weight:d.weight,points:d.points,speed:d.speed,...(type==='True/False'?{options:ar?['صح','خطأ']:['True','False'],correct:0}:type==='Fill Blank'?{options:undefined,accepted:[t('الإجابة','Answer')]}:type==='Image Hotspot'?{options:undefined,image:'',regions:[{x:.5,y:.5,r:.15}]}:{})});}}>{questionTypes.map(x=><option key={x} value={x}>{({'Quiz':t('اختيار من متعدد','Multiple choice'),'True/False':t('صح أو غلط','True/False'),'Dropdown':t('قائمة منسدلة','Dropdown'),'Match It':t('توصيل','Match'),'Order It':t('ترتيب','Order'),'Fill Blank':t('أكمل الفراغ','Fill the blank'),'Image Hotspot':t('اضغط على الصورة','Image hotspot')} as any)[x]||x}</option>)}</select></label>}
 {!d.questions&&d.options&&<>{lines('options',t('الاختيارات · 2 إلى 4 للسؤال','Options · 2–4 for a scored question'))}{d.type!=='Live Poll'&&<label>{t('إجابة صحيحة واحدة','Exactly one correct answer')}<select value={d.correct??0} onChange={e=>put('correct',Number(e.target.value))}>{d.options.map((v:string,i:number)=><option key={i} value={i}>{v||i+1}</option>)}</select></label>}{d.type!=='Live Poll'&&<label>{t('ليه ده الصح؟ (اختياري، بيظهر بعد الإجابة)','Why is it correct? (optional, shown after the answer)')}<textarea rows={2} maxLength={500} value={d.explanation||''} onChange={e=>put('explanation',e.target.value)}/></label>}</>}
 {!d.questions&&!guided&&d.items&&lines('items',t('العناصر','Items'))}{d.type==='Order It'&&<label>{t('الترتيب الصحيح: اكتب أرقام العناصر مفصولة بفاصلة (مثال 2,1,3)','Correct order: item numbers separated by commas (example 2,1,3)')}<input dir="ltr" value={d.order?.map((x:number)=>x+1).join(',')||''} onChange={e=>put('order',e.target.value.split(',').map(x=>Number(x)-1))}/></label>}
 {d.type==='Match It'&&<><div className="form-columns">{lines('left',t('العمود الأول','First column'))}{lines('right',t('العمود الثاني','Second column'))}</div>{d.left.map((v:string,i:number)=><label key={i}>{v}<select value={d.pairs?.[i]??0} onChange={e=>put('pairs',d.left.map((_:any,j:number)=>j===i?Number(e.target.value):d.pairs?.[j]??0))}>{d.right.map((v:string,j:number)=><option key={j} value={j}>{v}</option>)}</select></label>)}</>}
 {['Meta Plan','Categorize'].includes(d.type)&&<><MetaPlanEditor ar={ar} d={d} putMany={putMany}/><label>{t('غلق التصنيف','Close classification')}<select value={d.autoClose?'auto':'manual'} onChange={e=>put('autoClose',e.target.value==='auto')}><option value="manual">{t('يدويًا بعد النقاش','Trainer closes')}</option><option value="auto">{t('بعد إرسال كل المشاركين المؤهلين','After all eligible submissions')}</option></select></label><p className="info-banner">{t('نشاط تدريبي بدون مؤقت أو نقاط أو ترتيب.','Training activity without a timer, score, or leaderboard.')}</p></>}
 {d.type==='Fill Blank'&&lines('accepted',t('الإجابات المحددة المقبولة','Predefined accepted answers'))}
 {d.type==='Image Hotspot'&&<><label>{t('رابط الصورة','Image URL')}<input dir="ltr" value={d.image} onChange={e=>put('image',e.target.value)}/></label>{d.image&&<div className="hotspot-editor" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();put('regions',[{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,r:d.regions?.[0]?.r||.15}]);}}><img src={d.image} alt={d.prompt}/><i style={{left:`${(d.regions?.[0]?.x||0)*100}%`,top:`${(d.regions?.[0]?.y||0)*100}%`}}>◎</i></div>}<label>{t('نطاق القبول من عرض الصورة','Acceptance radius as fraction of image')}<input type="number" min={.02} max={.5} step={.01} value={d.regions?.[0]?.r||.15} onChange={e=>put('regions',[{...d.regions?.[0],r:Number(e.target.value)}])}/></label></>}
 {d.type==='Live Poll'&&<><label>{t('نوع التصويت','Poll format')}<select value={d.pollKind||'choice'} onChange={e=>put('pollKind',e.target.value)}><option value="choice">{t('اختيار واحد','Single choice')}</option><option value="rating">{t('تقييم من 1 إلى 5','Rating 1–5')}</option><option value="word">{t('سحابة كلمات','Word cloud')}</option><option value="priority">{t('ترتيب الأولويات','Prioritization')}</option></select></label>{[['anonymous',t('مجهول الهوية','Anonymous')],['allowChanges',t('السماح بتغيير التصويت','Allow vote changes')],['liveResults',t('إظهار النتائج أثناء التصويت','Show results while voting')]].map(([k,l])=><label className="checkbox-label" key={k}><input type="checkbox" checked={!!d[k]} onChange={e=>put(k,e.target.checked)}/>{l}</label>)}</>}
 {d.type==='Flashcards'&&<>
 <div className="design-fieldset flashcard-permissions">
  <h4>{t('نوع نشاط البطاقات','Flashcard training mode')}</h4>
  <label><input type="radio" name="flashMode" checked={(d.trainingMode||'practice')==='practice'} onChange={()=>put('trainingMode','practice')}/>
  {t('مراجعة تدريبية — بدون نقاط','Practice — unscored learning')}</label>
  <label><input type="radio" name="flashMode" checked={d.trainingMode==='challenge'} onChange={()=>setD({...d,trainingMode:'challenge',flipPermission:'host',scored:true})}/>
  {t('تحدّي تقييمي — المدرب يدي درجة من 10 قبل كشف الإجابة','Scored challenge — trainer grades out of 10 before revealing')}</label>
 </div>
 <div className="design-fieldset flashcard-permissions">
  <h4>{t('مين يقدر يقلب الكارت؟','Who can flip knowledge cards?')}</h4>
  <label><input type="radio" name="flashFlipPermission" checked={(d.flipPermission||'learner')==='host'}
   onChange={()=>put('flipPermission','host')}/>
   {t('المدرب فقط — الطلاب يشوفوا الكشف لما المدرب يقلب','Trainer only — learners see the card after trainer reveal')}</label>
  <label><input type="radio" name="flashFlipPermission" checked={(d.flipPermission||'learner')==='learner'} disabled={d.trainingMode==='challenge'}
   onChange={()=>put('flipPermission','learner')}/>
   {t('المتدرب — كل متدرب يقدر يقلب كروته بنفسه','Learners — each learner may flip their own cards')}</label>
 </div>
 <div className="form-columns">{lines('fronts',t('وجه البطاقات','Card fronts'))}{lines('backs',t('ظهر البطاقات بنفس الترتيب','Card backs in the same order'))}</div>
 </>}
</div> {['Wheel of Fortune','Spin Wheel'].includes(d.type)&&<><div className="form-columns ed-s3"><label>{t('عدد الجولات','Rounds')}<input type="number" min={1} max={50} value={d.rounds||1} onChange={e=>put('rounds',Number(e.target.value))}/></label><label>{t('مدة اللف 4–12 ثانية','Spin duration 4–12 seconds')}<input type="number" min={4} max={12} value={d.spinDuration||6} onChange={e=>put('spinDuration',Number(e.target.value))}/></label></div><div className="ed-s2"><h3 className="step-title">{t('اكتب الأسئلة والمهام','Write the questions and tasks')}</h3><details className="quick-add"><summary className="adv-sum">{t('إضافة سريعة: اكتب عدة أسئلة أو مهام دفعة واحدة (اختياري)','Quick add: paste many questions or tasks at once (optional)')}</summary><BulkFill ar={ar} hint={t('اكتب الأسئلة والمهام، واحدة في كل سطر. كل سطر يصبح قطاعًا على العجلة.','Type your questions and tasks, one per line. Each line becomes a wheel slice.')} onAdd={lines=>put('sectors',[...(d.sectors||[]),...lines.map(l=>({label:l.length>28?l.slice(0,26)+'…':l,kind:'challenge',points:0,detail:l,repeatable:false}))])}/></details>{(()=>{const n=(d.sectors||[]).length,bad=(d.sectors||[]).filter((x:any)=>x.kind==='penalty'||(x.points||0)<0).length;return bad>Math.max(2,Math.floor(n/6))?<p className="builder-warning" role="alert">{t('عدد القطاعات السالبة كبير. الأفضل ألا يزيد عن 2 من كل 12.','Too many minus slices. Keep them to about 2 in 12.')}</p>:null;})()}<ItemStudio ar={ar} d={d} put={put} putMany={putMany} box={false}/></div></>}
 {d.type==='Open the Box'&&<><label className="checkbox-label ed-s3"><input type="checkbox" checked={d.swap===true} onChange={e=>put('swap',e.target.checked)}/>{t('السماح بتبديل الصندوق مرة واحدة قبل الفتح','Allow one swap with the trainer\'s box before opening')}</label><div className="ed-s2"><h3 className="step-title">{t('اكتب الأسئلة والمهام (الصناديق)','Write the questions and tasks (boxes)')}</h3><details className="quick-add"><summary className="adv-sum">{t('إضافة سريعة: اكتب عدة أسئلة أو مهام دفعة واحدة (اختياري)','Quick add: paste many questions or tasks at once (optional)')}</summary><BulkFill ar={ar} hint={t('اكتب الأسئلة والمهام، واحدة في كل سطر. كل سطر يصبح صندوقًا مخفيًا؛ المتدرب يختار الرقم فقط ولا يرى السؤال قبل الفتح.','Type your questions and tasks, one per line. Each line becomes a hidden box. The trainee only picks a number and never sees it before opening.')} onAdd={lines=>{const items=[...(d.items||[]),...lines.map(l=>l.length>40?l.slice(0,38)+'…':l)];const boxes=[...(d.items||[]).map((_:any,j:number)=>d.boxes?.[j]||{kind:'challenge',points:0}),...lines.map(l=>({kind:'challenge',points:0,detail:l}))];putMany({items,boxes});}}/></details>{(()=>{const n=(d.items||[]).length,bad=(d.boxes||[]).filter((x:any)=>x?.kind==='surprise'&&(x.points||0)<0).length;return bad>Math.max(1,Math.floor(n/8))?<p className="builder-warning" role="alert">{t('الصناديق ذات النقاط السالبة يجب أن تكون نادرة. الأفضل أن يعطي الصندوق السيئ مهمة طريفة.','Minus-point boxes should be rare. A bad box is better as a fun task.')}</p>:null;})()}</div></>}
 {d.type==='Open the Box'&&<div className="ed-s2"><ItemStudio ar={ar} d={d} put={put} putMany={putMany} box={true}/></div>}
<div className="ed-s2"> {d.type==='Escape Room'&&<><p className="info-banner">{t('غرفة الهروب = غرف متتالية. كل غرفة فيها ألغاز (أسئلة بأنواع مختلفة)، والمتدرب لازم يحل عدد معين منها عشان الباب يفتح وينتقل للغرفة اللي بعدها. اكتب قصة كل غرفة، وأضف ألغازها، وحدد كام لغز يفتح الباب.','An escape room is a series of rooms. Each room has puzzles (questions of different types). Learners must solve a set number to unlock the door to the next room.')}</p><label>{t('نمط المهمة (مين بيلعب؟)','Mission mode (who plays?)')}<select value={d.mode||'individual'} onChange={e=>put('mode',e.target.value)}><option value="individual">{t('فردي','Individual')}</option><option value="team">{t('تعاون كل فريق','Team collaboration')}</option><option value="collaborative">{t('تعاون جميع الحاضرين','Whole group collaboration')}</option></select></label>{d.rooms.map((r:any,i:number)=><fieldset className="design-fieldset" key={i}><legend>{t('غرفة','Room')} {i+1}</legend>{['title','narrative','hint'].map(k=><label key={k}>{k==='title'?t('عنوان الغرفة','Room title'):k==='hint'?t('التلميح','Hint'):t('القصة','Narrative')}<textarea rows={2} value={r[k]||''} onChange={e=>put('rooms',d.rooms.map((x:any,j:number)=>i===j?{...r,[k]:e.target.value}:x))}/></label>)}<label>{t('سياسة الإجابة الخطأ','Wrong-answer policy')}<select value={r.wrongPolicy||'retry'} onChange={e=>put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...r,wrongPolicy:e.target.value}:x))}><option value="retry">{t('إعادة محاولة اللغز','Retry puzzle')}</option><option value="restart-room">{t('إعادة ألغاز الغرفة','Restart room puzzles')}</option></select></label><div className="form-columns"><label>{t('توقيت الغرفة بالثواني، صفر لإلغائه','Room seconds, 0 for no timer')}<input type="number" min={0} max={3600} value={r.seconds||0} onChange={e=>put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...r,seconds:Number(e.target.value)}:x))}/></label><label>{t('عدد الألغاز اللازمة لفتح الباب','Puzzles needed to unlock')}<input type="number" min={1} max={r.puzzles.length} value={r.unlockAfter||r.puzzles.length} onChange={e=>put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...r,unlockAfter:Number(e.target.value)}:x))}/></label></div><h4 className="room-puzzles-title">{t('ألغاز الغرفة','Room puzzles')} <small>{r.puzzles.length}</small></h4>{r.puzzles.map((q:Activity,n:number)=><div className="puzzle-row" key={n}><button type="button" className="text-button" onClick={()=>setNested({a:q,save:a=>put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...x,puzzles:x.puzzles.map((v:any,k:number)=>k===n?a:v)}:x))})}><Pencil size={14}/><b>{t('لغز','Puzzle')} {n+1}</b> · {puzzleKind(q.type,ar)} · {(q.prompt||'').slice(0,60)||t('(بدون نص)','(no text)')} <em>{t('اضغط للتعديل','Tap to edit')}</em></button><button type="button" className="text-button danger" disabled={r.puzzles.length<=1} aria-label={t('احذف اللغز','Remove puzzle')} onClick={()=>put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...x,puzzles:x.puzzles.filter((_:any,k:number)=>k!==n),unlockAfter:Math.min(x.unlockAfter||x.puzzles.length,x.puzzles.length-1)}:x))}><Trash2 size={14}/></button></div>)}<button type="button" className="text-button" onClick={()=>{const np=sample('Quiz',ar?'ar':'en');put('rooms',d.rooms.map((x:any,j:number)=>j===i?{...x,puzzles:[...x.puzzles,np]}:x));const at=r.puzzles.length;setNested({a:np,save:a=>setD(cur=>({...cur,rooms:cur.rooms.map((x:any,j:number)=>j===i?{...x,puzzles:x.puzzles.map((v:any,k:number)=>k===at?a:v)}:x)}))});}}><Plus size={14}/>{t('إضافة لغز','Add puzzle')}</button><button className="text-button danger" onClick={()=>put('rooms',d.rooms.filter((_:any,j:number)=>j!==i))}>{t('حذف الغرفة','Remove room')}</button></fieldset>)}{d.rooms.length<5&&<button className="add-activity" onClick={()=>put('rooms',[...d.rooms,{title:t('غرفة جديدة','New room'),narrative:'',hint:'',puzzles:[sample('Quiz',ar?'ar':'en')]}])}>+ {t('غرفة','Room')}</button>}</>}
 {d.type==='Scenario Challenge'&&d.nodes&&<ScenarioEditor ar={ar} d={d} putMany={putMany}/>}
</div> {['Escape Room','Scenario Challenge'].includes(d.type)&&<label className="checkbox-label ed-s3"><input type="checkbox" checked={d.scored!==false} onChange={e=>put('scored',e.target.checked)}/>{t('إدخال النشاط في ترتيب المنافسة','Include this activity in competition scoring')}</label>}{!['Live Poll','Flashcards','Meta Plan'].includes(d.type)&&<label className={guided||puzzle?'ed-s3':undefined}>{t('شرح بعد الكشف','Explanation after reveal')}<textarea rows={2} value={d.explanation||''} onChange={e=>put('explanation',e.target.value)}/></label>}{guided&&<div className="ed-s4"><h3 className="step-title">{t('راجع قبل الحفظ','Review before saving')}</h3>{gridType?<ol className="step-review">{(d.type==='Open the Box'?(d.items||[]):(d.sectors||[]).map((x:any)=>x.label)).map((x:string,i:number)=><li key={i}>{x}</li>)}</ol>:<p className="step-review"><b>{activityLabel(d,ar)}</b><br/>{d.prompt}{d.timer?<><br/>{t('الوقت: ','Time: ')}{d.timer}{t(' ثانية',' s')}</>:null}</p>}<p className="muted">{t('اضغط "جرّب النشاط" تحت عشان تشوف اللعبة بنفسك، وبعدها احفظ.','Press Try activity below to see the game, then save.')}</p></div>}{error&&<div className="error-banner">{error==='SCENARIO_BLANK'?t('في موقف أو نهاية أو اختيار نصه فاضي. اكتب النص أو احذفه.','A situation, ending or choice has no text. Write it or remove it.'):errorText(error,ar)}</div>}</div><div className="modal-footer">{onSimulate&&<button className="btn secondary" onClick={()=>onSimulate(structuredClone(d))}><Play size={17}/>{t('جرّب النشاط','Try activity')}</button>}<button className="text-button" onClick={async()=>{try{validateActivity(d);await api('drafts',{title:d.prompt.slice(0,100),kind:'question',visibility:'personal',payload:d});setError('SAVED');}catch{setError('DECK');}}}><Save size={16}/>{t('احفظ في بنك الأسئلة','Save to question bank')}</button><button className="btn primary" onClick={save}><Check size={18}/>{puzzle?t('حفظ اللغز','Save puzzle'):t('حفظ النشاط','Save activity')}</button></div></section>{nested&&<ActivityEditor puzzle ar={ar} activity={nested.a} onCancel={()=>setNested(null)} onSave={a=>{nested.save(a);setNested(null);}}/>}</div>;
}
