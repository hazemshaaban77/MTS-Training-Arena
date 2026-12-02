'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {packQuestions} from '../../lib/question-packs';
import {importVerseQuestions} from '../../lib/importverse-question-bank';
import {knowledgeQuestionTypes,questionTypeLabel} from '../../lib/question-authoring';
import {api} from '../../lib/client';
import type {Activity} from '../../lib/catalog';

export type BankItem={id:string;title:string;payload:Activity;source?:string};
const embedded=():BankItem[]=>[
 ...packQuestions.map(q=>({id:q.id,title:q.title,payload:q.payload as Activity})),
 ...importVerseQuestions.map(q=>({id:q.id,title:`ImportVerse · EP${q.episode} · ${q.prompt}`,payload:q.activity as Activity,source:q.explanation}))];
/** One bank for every editor: the trainer's saved questions plus the built-in packs. */
export function useQuestionBank(){
 const [bank,setBank]=useState<BankItem[]>(embedded);
 const load=useCallback(()=>api('drafts?kind=question').then((r:any)=>{
  const saved:BankItem[]=Array.isArray(r?.items)?r.items:[];
  const keys=new Set(saved.map(x=>x.payload?.questionBankId).filter(Boolean));
  setBank([...saved,...embedded().filter(x=>!keys.has((x.payload as any)?.questionBankId))]);
 }).catch(()=>setBank(embedded())),[]);
 useEffect(()=>{load();},[load]);
 return {bank,reload:load};
}
/** The question itself, without the wrapper fields an activity carries. */
export function bankPayload(q:Activity):Activity{
 const {questions:_q,mainType:_m,questionBankId:_k,...rest}=structuredClone(q) as any;return rest;
}
export async function saveQuestionToBank(q:Activity){
 const payload=bankPayload(q);
 if(!String(payload.prompt||'').trim())throw new Error('EMPTY');
 await api('drafts',{title:String(payload.prompt).slice(0,100),kind:'question',visibility:'personal',payload});
}
export const answerText=(q:any)=>{
 if(Array.isArray(q?.options)&&Number.isInteger(q.correct))return String(q.options[q.correct]??'');
 if(Array.isArray(q?.accepted))return String(q.accepted[0]??'');
 return '';
};
type Props={ar:boolean;bank:BankItem[];onPick:(item:BankItem)=>void;
 /** Question types this editor can take. Defaults to all knowledge types. */
 types?:readonly string[];current?:string;label?:string;onPicked?:()=>void};
/** Bank picker split by question type: pick a type tab, search, click a question. */
export default function QuestionBankPicker({ar,bank,onPick,types=knowledgeQuestionTypes,current,label,onPicked}:Props){
 const t=(a:string,e:string)=>ar?a:e;
 const [open,setOpen]=useState(false),[q,setQ]=useState('');
 const usable=useMemo(()=>types.filter(x=>bank.some(b=>b.payload?.type===x)),[bank,types]);
 const [tab,setTab]=useState<string>('');
 const active=usable.includes(tab)?tab:(current&&usable.includes(current)?current:usable[0]||'');
 const rows=bank.filter(b=>b.payload?.type===active&&(!q.trim()||String(b.payload?.prompt||b.title||'').toLowerCase().includes(q.trim().toLowerCase())));
 if(!usable.length)return null;
 return <div className="qs1__bank-pick qbank">
  <button type="button" className="qs1__link" onClick={()=>setOpen(v=>!v)}>{open?t('إخفاء بنك الأسئلة','Hide question bank'):label||t('📚 اختار سؤال من بنك الأسئلة','📚 Pick a question from the bank')}</button>
  {open&&<div className="qs1__bank-panel">
   <div className="type-pills" role="tablist" aria-label={t('نوع السؤال في البنك','Bank question type')}>
    {usable.map(x=><button type="button" role="tab" aria-selected={x===active} key={x} className={x===active?'on':''} onClick={()=>setTab(x)}>{questionTypeLabel(x as any,ar)} ({bank.filter(b=>b.payload?.type===x).length})</button>)}</div>
   <input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('ابحث في بنك الأسئلة…','Search the question bank…')} aria-label={t('بحث في بنك الأسئلة','Search question bank')}/>
   <ul>{rows.slice(0,200).map(x=><li key={x.id}><button type="button" onClick={()=>{onPick(x);setOpen(false);onPicked?.();}}>{x.payload?.prompt||x.title}</button></li>)}
    {!rows.length&&<li className="muted">{t('مفيش أسئلة من النوع ده.','No questions of this type.')}</li>}</ul>
  </div>}
 </div>;
}
