'use client';
import AnswerRevealSettings from './AnswerRevealSettings';
import {packQuestions} from '../../lib/question-packs';
import {useEffect,useRef,useState} from 'react';
import {importVerseQuestions} from '../../lib/importverse-question-bank';
import {ArrowDown,ArrowUp,Check,Copy,Plus,ShieldCheck,Trash2,X} from 'lucide-react';
import QuestionTypeFields from './QuestionTypeFields';
import QuestionMediaPicker,{type QuestionMedia} from './QuestionMediaPicker';
import {changeKnowledgeQuestionType,isKnowledgeQuestionType,knowledgeQuestionTypes,newKnowledgeQuestion,normalizeKnowledgeQuestion,questionTypeLabel,type KnowledgeQuestionType} from '../../lib/question-authoring';
import type {Activity} from '../../lib/catalog';
import {sample} from '../../lib/catalog';
import {validateActivity} from '../../lib/domain.mjs';
import {api} from '../../lib/client';

type Props={ar:boolean;activity:Activity;onCancel:()=>void;onSave:(a:Activity)=>void};
const prizes=[100,250,500,1000,2000,3000,5000,7500,9000,10000];
function initialQuestions(a:Activity):Activity[]{
 if(Array.isArray(a.questions)&&a.questions.length)return a.questions.map(q=>({...q,type:q.type==='Ultimate Game Show'?'Quiz':q.type,questions:undefined}));
 if(a.type==='Ultimate Game Show'&&!a.questions?.length){
  const values=[100,250,500,1000,2000,3000,5000];
  return values.map((points,i)=>({
   ...a,type:'Quiz',showFormat:undefined,questions:undefined,mainType:undefined,
   prompt:(a.prompt||'Championship question')+' · '+(i+1),
   options:Array.isArray(a.options)&&a.options.length===4?[...a.options]:['A','B','C','D'],
   correct:Number.isInteger(a.correct)?a.correct:0,
   section:'Level '+(i+1),speed:false,points,timer:30
  }));
 }

 return [{...a,type:a.type==='Ultimate Game Show'?'Quiz':a.type,questions:undefined,mainType:undefined}];
}
export default function QuestionStudio({ar,activity,onCancel,onSave}:Props){
 const t=(a:string,e:string)=>ar?a:e;
 const game=activity.type==='Ultimate Game Show';
 const [mode,setMode]=useState<'ladder'|'classic'>(game&&(activity.showFormat==='championship'||!activity.questions?.length)?'ladder':'classic');
 const [questions,setQuestions]=useState<Activity[]>(()=>initialQuestions(activity));
 const [active,setActive]=useState(0);
 const [nextType,setNextType]=useState<KnowledgeQuestionType>('Quiz');
 const [safety,setSafety]=useState<number[]>(()=>Array.isArray(activity.safeLevels)?activity.safeLevels:[3]);
 const [title,setTitle]=useState(activity.prompt);
 const [error,setError]=useState(''),[listOpen,setListOpen]=useState(false);
 const [ladderAvailable,setLadderAvailable]=useState(false);
 const embeddedBank=[...packQuestions.map(q=>({id:q.id,title:q.title,payload:q.payload,visibility:'shared',source:''})),...importVerseQuestions.map(q=>({id:q.id,title:`ImportVerse · EP${q.episode} · ${q.prompt}`,payload:q.activity,visibility:'shared',source:q.explanation}))];
 const [bank,setBank]=useState<any[]>(embeddedBank),formRef=useRef<HTMLDivElement|null>(null);
 useEffect(()=>{api('drafts?kind=question').then((r:any)=>{const saved=Array.isArray(r?.items)?r.items:[];const savedKeys=new Set(saved.map((x:any)=>x.payload?.questionBankId));setBank([...saved,...embeddedBank.filter(x=>!savedKeys.has(x.payload.questionBankId))]);}).catch(()=>{setBank(embeddedBank)});},[]);
 useEffect(()=>{formRef.current?.scrollTo({top:0});},[active]);
 useEffect(()=>{let active=true;api('branding').then((value:any)=>{if(active)setLadderAvailable(value?.showRulesVersion===2);}).catch(()=>{if(active)setLadderAvailable(false);});return()=>{active=false;};},[]);
 const index=Math.min(active,Math.max(0,questions.length-1)),q=questions[index];
 const patch=(changes:Record<string,unknown>)=>{
  setQuestions(prev=>prev.map((item,i)=>i===index?{...item,...changes}:item));setError('');
 };
 const makeQuestion=(number:number,type:KnowledgeQuestionType='Quiz'):Activity=>{
  const q=newKnowledgeQuestion(game&&mode==='ladder'?'Quiz':type,ar,number);
  return {...q,timer:30,points:game?prizes[Math.min(number,prizes.length-1)]:1000,
   speed:!game,section:game?t('المستوى ','Level ')+(number+1):''};
 };
 function add(type:KnowledgeQuestionType=nextType){
  if(game&&mode==='ladder'&&questions.length>=10){
   setError(t('الحد الأقصى 10 مستويات للبطولة.','Maximum ten championship levels.'));return;
  }
  if(questions.length>=500){setError(t('وصلت للحد الأقصى 500 سؤال.','Maximum 500 questions.'));return;}
  setQuestions(old=>[...old,inherit(makeQuestion(old.length,type))]);setActive(questions.length);setError('');
 }
 function loadSevenLevels(){
  if(questions.length&&typeof window!=='undefined'&&!window.confirm(t(
   'ده هيستبدل الأسئلة الموجودة بسبع مستويات. احفظ نسخة لو محتاجها. تكمل؟',
   'This replaces the existing questions with seven levels. Save a copy first if needed. Continue?')))return;
  setMode('ladder');setSafety([3]);setQuestions(Array.from({length:7},(_,i)=>makeQuestion(i)));
  setActive(0);setError('');
 }
 const SHARED=['revealMode','revealDelay','revealFx','revealSound','learningMode','powerUps','confidencePoints'];
 const inherit=(x:any)=>{const base:any=questions[0]||{};const out={...x};for(const k of SHARED){if(base[k]!==undefined)out[k]=base[k];}if(base.learningMode!==undefined)out.speed=base.speed;return out;};
 const patchAll=(changes:Record<string,unknown>)=>{setQuestions(prev=>prev.map(item=>({...item,...changes})));setError('');};
 const [bankOpen,setBankOpen]=useState(false),[bankQ,setBankQ]=useState('');
 function importFromBank(id:string,fillCurrent=false){
  const item=bank.find(x=>x.id===id),source=item?.payload;
  if(!source||!isKnowledgeQuestionType(source.type)){
   setError(t('نوع السؤال ده مش مدعوم داخل تحدي المعرفة.',
    'This question type is not supported in the knowledge quiz.'));return;
  }
  if(game&&mode==='ladder'&&(source.type!=='Quiz'||source.options?.length!==4)){
   setError(t('طريق البطولة بيقبل فقط سؤال اختيار من متعدد بأربع إجابات.',
    'Championship accepts only four-choice multiple-choice questions.'));return;
  }
  if(game&&mode==='ladder'&&questions.length>=10){setError(t('الحد الأقصى 10 مستويات.','Maximum 10 levels.'));return;}
  const {questions:unused,mainType:unusedMain,...copy0}=structuredClone(source);
  const copy=inherit(copy0);
  if(fillCurrent&&q&&!String(q.prompt||'').trim()){setQuestions(old=>old.map((x,i)=>i===index?copy:x));setError('');return;}
  setQuestions(old=>[...old,copy]);
  setActive(questions.length);setError('');
 }
 function duplicate(){if(!q)return;setQuestions(old=>[...old.slice(0,index+1),structuredClone(q),...old.slice(index+1)]);setActive(index+1);setError('');}
 function move(delta:number,from=index){const to=from+delta;if(to<0||to>=questions.length)return;const next=[...questions];[next[from],next[to]]=[next[to],next[from]];setQuestions(next);setActive(to);}
 function remove(){if(questions.length===1){setError(t('لازم تسيب سؤال واحد على الأقل.','At least one question is required.'));return;}
  setQuestions(old=>old.filter((_,i)=>i!==index));setActive(Math.max(0,index-1));}
 function chooseMode(value:'ladder'|'classic'){
  if(value==='ladder'&&mode!=='ladder'&&questions.some(q=>q.type!=='Quiz'||q.options?.length!==4)){
   setError(t('نظام البطولة يتطلب أسئلة اختيار من متعدد بأربع اختيارات. غيّر الأنواع الأول أو استخدم قالب 7 مستويات؛ مش هنمسح أسئلتك تلقائيًا.',
    'Championship requires four-choice multiple-choice questions. Change incompatible questions or use the 7-level template; existing questions will not be erased automatically.'));return;
  }
  if(value==='ladder'&&mode!=='ladder'){
   const next=questions.map((x,i)=>({...x,points:prizes[Math.min(i,prizes.length-1)],speed:false,
    timer:x.timer||30,participation:'individual',betEnabled:false,
    section:t('المستوى ','Level ')+(i+1)}));
   setQuestions(next);
  }
  setMode(value);setError('');
 }
 const initialJson=useRef(JSON.stringify(questions));
 function requestCancel(){
  if(JSON.stringify(questions)!==initialJson.current&&typeof window!=='undefined'&&!window.confirm(t('عندك تعديلات ما اتحفظتش. لو قفلت دلوقتي هتضيع. تقفل؟','You have unsaved edits. Closing now will lose them. Close anyway?')))return;
  onCancel();
 }
 const isBlank=(x:any)=>!String(x.prompt||'').trim()&&[x.options,x.accepted,x.left,x.right,x.items].every((a:any)=>!Array.isArray(a)||a.every((v:any)=>!String(v??'').trim()));
 function save(){
  if(game&&mode==='ladder'&&!ladderAvailable){
   setError(t('نظام البطولة على السيرفر غير متاح حاليًا، ومش هنحفظ لعبة بقواعد غير مفعّلة.',
    'Championship server rules are not yet available, so this game cannot be saved in that mode.'));return;
  }
  if(game&&mode==='classic'&&questions.length<7){
   setError(t('التحدي الكبير لازم يحتوي على 7 أسئلة على الأقل.','Ultimate Game Show needs at least seven questions.'));return;
  }
  if(game&&mode==='ladder'&&(questions.length<7||questions.length>10)){
   setError(t('البطولة تحتاج من 7 إلى 10 مستويات.','A championship needs 7–10 levels.'));return;
  }
  const kept=questions.filter(x=>!isBlank(x));
  const src=!(game&&mode==='ladder')&&kept.length?kept:questions;
  if(src.length<questions.length){setQuestions(src);setActive(a=>Math.min(a,src.length-1));}
  const copy:Activity[]=[];
  for(let i=0;i<src.length;i++){
   try{
    const q=normalizeKnowledgeQuestion(src[i],game&&mode==='ladder');
    if(game&&mode==='ladder'){
     if(q.type!=='Quiz'||q.options.length!==4||q.timer<5||q.timer>300)throw Error('CHAMPIONSHIP');
     q.points=Number(src[i].points);
     if(i>0&&q.points<=copy[i-1].points)throw Error('PRIZES');
    }
    if(game&&mode==='ladder')q.section=t('المستوى ','Level ')+(i+1);
    copy.push(q);
   }catch(e:any){
    setActive(i);
    const details:Record<string,[string,string]>={
     CHOICES:['كل الاختيارات لازم تكون مكتوبة.','All choices must contain text.'],
     ANSWER:['اكتب إجابة صحيحة واحدة على الأقل.','Add at least one accepted answer.'],
     PAIRS:['اكتب كل العناصر ومعانيها.','Fill in all matching items.'],
     ORDER:['اكتب كل خطوات الترتيب.','Fill in every ordering step.'],
     PRIZES:['نقاط كل مستوى لازم تكون أعلى من المستوى اللي قبله.','Each level must award more points than the previous.'],
     CHAMPIONSHIP:['البطولة تحتاج أربع اختيارات ووقت 5–300 ثانية.','Championship needs four options and 5–300 seconds.']
    };
    const reason=details[e?.message]||[
     'راجع تفاصيل السؤال حسب نوعه (الاختيارات أو الإجابات أو الربط أو الصورة).',
     'Review the fields for this question type (options, answers, pairs or image).'];
    setError(t('راجع السؤال ','Check question ')+(i+1)+': '+reason[ar?0:1]);
    return;
   }
  }
  try{
   const final={...activity,prompt:title.trim()||copy[0].prompt,questions:copy,
    showFormat:game&&mode==='ladder'?'championship':undefined,
    minimumLevels:game?7:undefined,
    safeLevels:game&&mode==='ladder'?safety.filter(x=>x<=copy.length).sort((a,b)=>a-b):undefined,
    participation:game&&mode==='ladder'?'individual':activity.participation,
    betEnabled:game&&mode==='ladder'?false:activity.betEnabled};
   validateActivity(structuredClone(final));
   onSave(final);
  }catch{setError(t('راجع عنوان المسابقة وإعدادات الأسئلة، بعض القيم غير صالحة.',
    'Check the quiz title and question settings; some values are invalid.'));}
 }
 if(!q)return null;
 
 const filled=(x:Activity)=>!!String(x.prompt||'').trim();
 const lastQ=index===questions.length-1;
 const ladder=game&&mode==='ladder';
 const qNo=(i:number)=>ladder?t('المستوى ','Level ')+(i+1):t('سؤال ','Question ')+(i+1);
 function goNext(){
  if(!lastQ){setActive(index+1);setError('');return;}
  if(!filled(q)){setError(t('اكتب نص السؤال الأول قبل ما تضيف سؤال جديد.','Write this question before adding another.'));return;}
  add(ladder?'Quiz':(q.type as KnowledgeQuestionType));
 }
 return <div className="editor-backdrop">
 <section className="activity-editor modal question-studio qs1" role="dialog" aria-modal="true"
  aria-label={game?t('استوديو برنامج المسابقات','Competition studio'):t('استوديو أسئلة الكويز','Quiz question studio')}>
  <header className="modal-header qs1__head">
   <div><h2>{game?t('برنامج المسابقات','Competition'):t('أسئلة الكويز','Quiz questions')}</h2>
    <p>{t('سؤال واحد في كل مرة. خلّص السؤال وبعدين التالي.','One question at a time. Finish it, then go next.')}</p></div>
   <button className="icon-button" onClick={requestCancel} aria-label={t('إغلاق','Close')}><X/></button>
  </header>
  <div className="qs1__scroll">
  <details className="qs1__act"><summary>{t('إعدادات النشاط كله (بتنطبق على كل الأسئلة)','Whole-activity settings (apply to every question)')}</summary>
    <label className="question-studio__title">{t('عنوان النشاط','Activity title')}<input maxLength={2000} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    {game&&<div className="question-studio__rules"><div className="question-studio__mode">
      <button type="button" className={mode==='ladder'?'chosen':''} aria-pressed={mode==='ladder'} onClick={()=>chooseMode('ladder')}>{t('طريق البطولة','Championship')}</button>
      <button type="button" className={mode==='classic'?'chosen':''} aria-pressed={mode==='classic'} onClick={()=>chooseMode('classic')}>{t('جولات حرة','Open rounds')}</button></div>
     {mode==='ladder'&&!ladderAvailable&&<p role="status">{t('جاري التحقق من دعم قواعد المسابقة على السيرفر.','Checking server support for competition rules.')}</p>}</div>}
    {ladder&&<fieldset className="question-studio__safety"><legend>{t('مستويات الأمان (حتى 3)','Safe levels (up to 3)')}</legend>
     <div>{questions.map((_,i)=><label key={i}><input type="checkbox" checked={safety.includes(i+1)}
      onChange={e=>setSafety(old=>e.target.checked?[...old,i+1].sort((a,b)=>a-b):old.filter(v=>v!==i+1))}
      disabled={!safety.includes(i+1)&&safety.length>=3}/>{i+1}</label>)}</div></fieldset>}
    {!game&&<fieldset className="arena-learning-tools"><legend>{t('قواعد التعلم لكل الأسئلة','Learning rules for all questions')}</legend>
     <label>{t('وضع اللعب','Play mode')}<select value={q.learningMode||(q.speed===false?'classic':'speed')} onChange={e=>patchAll({learningMode:e.target.value,speed:e.target.value==='speed',...(e.target.value==='practice'?{timer:0,powerUps:false,confidencePoints:false}:{})})}><option value="classic">{t('كلاسيكي — نقاط ثابتة','Classic — fixed points')}</option><option value="speed">{t('سباق — نقاط حسب السرعة','Speed — timed points')}</option><option value="practice">{t('تدريب — بدون نقاط أو مؤقت','Practice — no points or timer')}</option></select></label>
     <label className="qs1__check"><input type="checkbox" disabled={q.learningMode==='practice'} checked={!!q.powerUps} onChange={e=>patchAll({powerUps:e.target.checked})}/>{t('مضاعفة ودرع — كل مساعدة مرة واحدة لكل متدرب في الجلسة','Double and shield — each once per trainee per session')}</label>
     <label className="qs1__check"><input type="checkbox" disabled={q.learningMode==='practice'} checked={!!q.confidencePoints} onChange={e=>patchAll({confidencePoints:e.target.checked})}/>{t('نقاط الثقة','Confidence points')}</label>
    </fieldset>}
    <AnswerRevealSettings ar={ar} activity={q} onChange={changes=>patchAll(changes)}/>
  </details>
  <nav className="qs1__progress" aria-label={t('تقدّم الأسئلة','Question progress')}>
   <div className="qs1__chips">{questions.map((item,i)=><button type="button" key={i} aria-current={index===i?'step':undefined}
     className={'qs1__chip'+(index===i?' on':'')+(filled(item)?' done':'')} onClick={()=>{setActive(i);setError('');setListOpen(false);}}
     title={item.prompt||qNo(i)}>{i+1}</button>)}
    <button type="button" className="qs1__chip qs1__chip--add" onClick={()=>add(ladder?'Quiz':(q.type as KnowledgeQuestionType))} aria-label={t('سؤال جديد','New question')}><Plus size={15}/></button></div>
   <button type="button" className="qs1__link" onClick={()=>setListOpen(v=>!v)}>{listOpen?t('ارجع للسؤال','Back to question'):t('كل الأسئلة','All questions')} ({questions.length})</button>
  </nav>
  {listOpen?<div className="qs1__list" aria-label={t('قائمة الأسئلة','Question list')}>
   {questions.map((item,i)=><div key={i} className={'qs1__row'+(index===i?' on':'')}>
    <button type="button" className="qs1__row-main" onClick={()=>{setActive(i);setListOpen(false);}}>
     <b>{i+1}</b><span>{item.prompt||t('سؤال فاضي','Empty question')}</span><small>{questionTypeLabel(item.type,ar)}</small></button>
    <span className="qs1__row-actions">
     <button type="button" aria-label={t('حرك لأعلى','Move up')} disabled={i===0} onClick={()=>{setActive(i);move(-1,i);}}><ArrowUp size={15}/></button>
     <button type="button" aria-label={t('حرك لأسفل','Move down')} disabled={i===questions.length-1} onClick={()=>{setActive(i);move(1,i);}}><ArrowDown size={15}/></button>
    </span></div>)}
   {bank.length>0&&<label className="qs1__bank">{t('أضف من بنك الأسئلة','Add from question bank')}
    <select aria-label={t('اختر سؤالًا من البنك','Pick a bank question')} value="" onChange={e=>{if(e.target.value){importFromBank(e.target.value);setListOpen(false);}}}>
     <option value="">{t('اختار سؤال','Select question')}</option>{bank.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
   {game&&<button type="button" className="qs1__link" onClick={loadSevenLevels}>{t('جهّز مسابقة من 7 مستويات','Start a 7-level show')}</button>}
  </div>:
  <div className="qs1__card" ref={formRef}>
   <div className="qs1__card-head"><h3>{qNo(index)}</h3>
    <span className="qs1__tools">
     <button type="button" title={t('انسخ السؤال','Duplicate')} aria-label={t('انسخ السؤال','Duplicate')} onClick={duplicate}><Copy size={16}/></button>
     <button type="button" title={t('احذف السؤال','Delete')} aria-label={t('احذف السؤال','Delete')} disabled={questions.length===1} onClick={remove}><Trash2 size={16}/></button></span></div>
   {!ladder&&<div className="type-pills" role="group" aria-label={t('نوع السؤال','Question type')}>
    {knowledgeQuestionTypes.map(type=><button type="button" key={type} className={(isKnowledgeQuestionType(q.type)?q.type:'Quiz')===type?'on':''}
      onClick={()=>{setQuestions(old=>old.map((item,i)=>i===index?changeKnowledgeQuestionType(item,type,ar):item));setError('');}}>{questionTypeLabel(type,ar)}</button>)}</div>}
   {bank.length>0&&<div className="qs1__bank-pick">
    <button type="button" className="qs1__link" onClick={()=>setBankOpen(v=>!v)}>{bankOpen?t('إخفاء بنك الأسئلة','Hide question bank'):t('📚 اختار سؤال من بنك الأسئلة','📚 Pick a question from the bank')}</button>
    {bankOpen&&<div className="qs1__bank-panel"><input type="search" value={bankQ} onChange={e=>setBankQ(e.target.value)} placeholder={t('ابحث في بنك الأسئلة…','Search the question bank…')} aria-label={t('بحث في بنك الأسئلة','Search question bank')}/>
     <ul>{bank.filter(x=>!bankQ.trim()||String(x.title||x.payload?.prompt||'').toLowerCase().includes(bankQ.trim().toLowerCase())).slice(0,200).map(x=><li key={x.id}><button type="button" onClick={()=>{importFromBank(x.id,true);setBankOpen(false);}}>{x.payload?.prompt||x.title}</button></li>)}</ul></div>}
   </div>}
   <label>{t('نص السؤال','Question')}
    <textarea rows={3} maxLength={2000} placeholder={t('اكتب السؤال اللي هيظهر للمتدرب…','What the learner will see…')}
     value={q.prompt} onChange={e=>patch({prompt:e.target.value})}/></label>
   <QuestionTypeFields ar={ar} q={q} onPatch={patch}/>
   <div className="qs1__fields">
    <label>{ladder?t('جائزة المستوى','Level prize'):t('النقاط','Points')}<input type="number" min={0} max={10000} value={q.points??1000} onChange={e=>patch({points:Number(e.target.value)})}/></label>
    <label>{t('الوقت بالثواني','Seconds')}<input type="number" min={0} max={3600} disabled={q.learningMode==='practice'||q.videoCheckpoint!=null} value={q.timer} onChange={e=>patch({timer:Number(e.target.value)})}/></label></div>
   <details className="qs1__more" open={!!((q as any).explanation||q.media)}><summary>{t('صورة أو فيديو · شرح الإجابة (اختياري)','Image or video · answer explanation (optional)')}</summary>
    <QuestionMediaPicker ar={ar} value={q.media} onError={setError}
     onChange={(media:QuestionMedia|undefined)=>patch(
      q.type==='Image Hotspot'&&media?.type==='image'?{media,image:media.url,videoCheckpoint:undefined}:{media,videoCheckpoint:media?.type==='video'?q.videoCheckpoint:undefined}
     )}/>
    <label>{t('ليه ده الصح؟ (بيظهر بعد الإجابة)','Why is it correct? (shown after the answer)')}
     <textarea rows={2} maxLength={500} value={(q as any).explanation||''} onChange={e=>patch({explanation:e.target.value})}/></label>
   </details>
   {q.media?.type==='video'&&/\.(mp4|webm)(\?|$)/i.test(q.media.url||'')&&<details className="qs1__more" open><summary>{t('فيديو: إيقاف عند ثانية معينة','Video: pause at a second')}</summary>
     {q.media?.type==='video'&&/\.(mp4|webm)(\?|$)/i.test(q.media.url||'')&&<label>{t('إيقاف الفيديو وظهور السؤال عند الثانية (فارغ = فيديو عادي)','Pause video and show question at second (blank = regular video)')}<input type="number" min={0} max={3600} value={q.videoCheckpoint??''} onChange={e=>patch({videoCheckpoint:e.target.value===''?undefined:Number(e.target.value),timer:0,speed:false,learningMode:q.learningMode==='speed'?'classic':q.learningMode})}/><small>{t('بدون مؤقت. نقطة تفاعل للمشاهدة وليست إثبات مشاهدة محميًا.','Untimed interaction; this is not protected proof of viewing.')}</small></label>}
   </details>}
  </div>}
  </div>
  {error&&<p className="error-banner qs1__error" role="alert">{error}</p>}
  <footer className="modal-footer qs1__foot">
   <button type="button" className="btn secondary" onClick={()=>{setActive(Math.max(0,index-1));setError('');setListOpen(false);}} disabled={index===0}>{t('السابق','Back')}</button>
   <button type="button" className="btn primary" onClick={goNext}>{lastQ?t('+ سؤال جديد','+ New question'):t('السؤال التالي','Next question')}</button>
   <button type="button" className="btn qs1__save" onClick={save}><Check size={18}/>{t('خلّصت · احفظ','Done · Save')}</button>
  </footer>
 </section></div>;
}
