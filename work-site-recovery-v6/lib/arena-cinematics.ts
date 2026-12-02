/** Lightweight, backwards-compatible live scene cues.
 * Host uses the existing audited highlight action; no new API, schema, secret or Worker
 * deploy. Negative reserved values never collide with legitimate 0+ option highlights.
 * The cue is shown only while no round answer clock is running (lobby/results).
 */
export const ARENA_SCENE_OFFSET=100000;
export type ArenaSceneCue={index:number;key:string}|null;
export function introHighlight(index:number,nonce=0):number{
 if(!Number.isInteger(index)||index<0||index>=500)return NaN;
 return -(ARENA_SCENE_OFFSET+index*100000+Math.abs(Math.floor(nonce))%100000);
}
export function sceneFromHighlight(highlight:unknown,status:string,current:number,total:number):ArenaSceneCue{
 if(!['lobby','results'].includes(status)||!Number.isInteger(highlight)||typeof highlight!=='number')return null;
 const raw=-highlight-ARENA_SCENE_OFFSET;
 if(raw<0)return null;
 const index=Math.floor(raw/100000);
 if(!Number.isInteger(index)||index<0||index>=total||index!==current+1)return null;
 return {index,key:'scene:'+index+':'+highlight+':'+status};
}
export function canPreviewNext(status:string,current:number,total:number,queue?:any[]):boolean{
 if(!(['lobby','results'].includes(status)&&current+1<total))return false;
 // Next question of the SAME activity has no intro; only a different activity does.
 const cur=queue?.[current],next=queue?.[current+1];
 if(status==='results'&&cur&&next&&Number.isInteger(cur.group)&&cur.group===next.group)return false;
 return true;
}
export type ArenaCue='intro'|'stage'|'lock'|'reveal'|'correct'|'incorrect'|'tick'|'overtime'|'lead'|'victory'|'wheel'|'mystery'|'level'|'countdown'|'drumroll'|'burst'|'fanfare'|'spin';
export type ArenaMomentKind='champion'|'lead'|'streak'|'reveal';
export function stageAtmosphere(type:string):string{
 const map:Record<string,string>={
  'Quiz':'electric','Ultimate Game Show':'gold','Wheel of Fortune':'violet','Spin Wheel':'violet',
  'Escape Room':'teal','Open the Box':'rose','Meta Plan':'emerald','Categorize':'emerald',
  'Live Poll':'cyan','Order It':'blue','Flashcards':'indigo','Scenario Challenge':'amber'};
 return map[type]||'electric';
}
export function eligibleMoment(prev:any,next:any,view:'host'|'display'|'play'):ArenaMomentKind|null{
 if(!prev||!next||next.code!==prev.code)return null;
 if(prev.status!=='completed'&&next.status==='completed'&&next.individual?.length)return 'champion';
 if(view==='play')return null;
 if(prev.status!==next.status&&next.status==='results')return 'reveal';
 if(next.status==='results'&&prev.current===next.current&&prev.status===next.status){
  const previous=(prev.individual||[]).filter((p:any)=>p.rank===1).map((p:any)=>p.uid).sort().join(',');
  const current=(next.individual||[]).filter((p:any)=>p.rank===1).map((p:any)=>p.uid).sort().join(',');
  if(previous&&current&&previous!==current)return 'lead';
 }
 return null;
}

/** One intro per ACTIVITY. The server flattens a multi-question activity into rounds sharing a group id. */
export function introKey(code:string,queue:any[]|undefined,current:number):string{
 const x=queue?.[current];
 return code+':'+(Number.isInteger(x?.group)?'g'+x.group:'i'+current);
}
