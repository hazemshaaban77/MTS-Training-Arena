import {TEST_SESSION_CODES} from '../lib/test-sessions';
import {interact as hInteract} from './harness';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {service,ApiError} from '../lib/service';
import {sample} from '../lib/catalog';
const types=['Quiz','Live Poll','Order It','Match It','Categorize','Spin Wheel','Open the Box','Flashcards','Ultimate Game Show','Scenario Challenge','Dropdown'];
const oldSample=(type:string,lang='en')=>type==='Scenario Challenge'?{type,prompt:'Choose the best decision',options:['Review','Ignore'],correct:0,timer:30,speed:false}:{...sample(type,lang),speed:false};
import {publicActivity} from '../lib/domain.mjs';
// SQLite adapter executes the same statements as D1. No network or production data.
function database(){
 const sql=new DatabaseSync(':memory:');for(const e of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries)sql.exec(readFileSync('drizzle/'+e.tag+'.sql','utf8'));
 const adapter:any={sql,prepare(q:string){return {bind(...args:any[]){return {async run(){const r=sql.prepare(q).run(...args);return {meta:{changes:Number(r.changes)}}},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}}};}};},async batch(statements:any[]){sql.exec('BEGIN');try{const r=[];for(const st of statements)r.push(await st.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};return adapter;
}
function call(db:any,path:string,body?:any,token?:string,owner:string|null='trainer'){return service(db,new Request('https://arena.test/api/'+path,{method:body?'POST':'GET',headers:token?{'X-Player-Token':token}:{},body:body?JSON.stringify(body):undefined}),owner);}
let employeeCounter=0;
function enroll(db:any,body:any){return call(db,'join',{employeeId:'TEST-'+(++employeeCounter),confirmed:true,...body});}
async function room(db:any,activities:any[]=types.map(type=>oldSample(type,'en')),teams=false){return (await call(db,'sessions',{title:'Test arena',activities,teams,language:'en'}) as any).code;}
async function state(db:any,code:string,token?:string,host=false){return call(db,`state?code=${code}${host?'&role=host':''}`,undefined,token) as Promise<any>;}
async function control(db:any,code:string,action:string,index?:number){const s=await state(db,code,undefined,true);return call(db,'control',{code,revision:s.revision,action,index});}
function correct(a:any){if(a.options)return a.correct??0;if(a.order)return a.order;if(a.pairs)return a.pairs;if(a.assignments)return a.assignments;return null;}
test('complete all 11 activities, one room token, deterministic individual/team results',async()=>{
 const db=database(),deck=types.map(type=>oldSample(type,'en')),code=await room(db,deck,true),p:any=await enroll(db,{code,name:'Hazem',team:'Lightning'}),q:any=await enroll(db,{code,name:'Mona',team:'Wave'});
 await control(db,code,'start');let total=0;
 for(let round=0;round<deck.length;round++){
  const a=deck[round],live=await state(db,code,p.token);assert.equal(live.current,round);assert.equal(live.code,code);assert.equal(live.mine.id,p.id);assert.equal(live.activity.correct,undefined);assert.equal(live.activity.backs,undefined);
  if(['Spin Wheel','Open the Box','Flashcards'].includes(a.type)){await control(db,code,'reveal',0);const shown=await state(db,code,p.token);assert.ok(shown.activity.revealed);assert.equal(shown.individual.find((x:any)=>x.uid===p.id).score,total);}
  else {await call(db,'answer',{code,round,answer:correct(a)},p.token);await call(db,'answer',{code,round,answer:correct(a)},q.token);if(!['Live Poll','Categorize'].includes(a.type))total+=1000;const before=await state(db,code,p.token);assert.equal(before.mine.points,null);assert.equal(before.mine.correct,null);assert.equal(before.tally,null);}
  if((await state(db,code)).status==='question')await control(db,code,'close');const after=await state(db,code,p.token);assert.equal(after.individual.find((x:any)=>x.uid===p.id).score,total);assert.equal(after.individual[0].rank,1);assert.equal(after.individual[1].rank,1);assert.equal(after.teams[0].score,total);
  if(round<deck.length-1)await control(db,code,'next');
 }
 await control(db,code,'finish');const done=await state(db,code,p.token);assert.equal(done.status,'completed');assert.equal(total,6000);assert.equal(done.mine.id,p.id);db.sql.close();
});
test('80 concurrent answers, duplicate retry and stale trainer command do not inflate scores',async()=>{
 const db=database(),code=await room(db,[sample('Quiz','en')]),people=await Promise.all(Array.from({length:80},(_,i)=>enroll(db,{code,name:'Player '+i}) as any));
 await assert.rejects(()=>enroll(db,{code,name:'Overflow'}),{message:'FULL'});const lobby=await state(db,code,undefined,true);await control(db,code,'start');
 await assert.rejects(()=>call(db,'control',{code,revision:lobby.revision,action:'start'}),{message:'STALE'});
 await Promise.all(people.map(p=>call(db,'answer',{code,round:0,answer:0},p.token)));
 await assert.rejects(()=>call(db,'answer',{code,round:0,answer:0},people[0].token),{message:'ALREADY_ANSWERED'});
 assert.equal((await state(db,code)).submitted,80);await control(db,code,'close');const result=await state(db,code);assert.equal(result.individual.length,80);assert.equal(result.individual.reduce((n:any,p:any)=>n+p.score,0),80000);
 await assert.rejects(()=>control(db,code,'close'),{message:'STATE'});assert.equal((await state(db,code)).individual[0].score,1000);db.sql.close();
});
test('host authorization, token isolation and active answer keys stay private',async()=>{
 const db=database(),code=await room(db,[sample('Quiz')]);await assert.rejects(()=>call(db,'sessions',undefined,undefined,null),{message:'SIGN_IN'});
 await assert.rejects(()=>call(db,`state?code=${code}&role=host`,undefined,undefined,'intruder'),{message:'FORBIDDEN'});
 const s=await state(db,code);await assert.rejects(()=>call(db,'control',{code,revision:s.revision,action:'start'},undefined,'intruder'),{message:'FORBIDDEN'});
 const p:any=await enroll(db,{code,name:'One'});await control(db,code,'start');await assert.rejects(()=>call(db,'answer',{code,round:0,answer:0},'fake-token'),{message:'PLAYER'});
 await call(db,'answer',{code,round:0,answer:0},p.token);assert.equal((await state(db,code)).mine,null);assert.equal((await state(db,code,p.token)).activity.correct,undefined);assert.ok((await state(db,code,undefined,true)).activities);db.sql.close();
});
test('late join waits for next round; pause, resume and deadlines enforced on server',async()=>{
 const db=database(),code=await room(db,[sample('Quiz'),sample('Quiz')]);await control(db,code,'start');const p:any=await enroll(db,{code,name:'Late'});
 assert.equal((await state(db,code,p.token)).mine.eligible,false);await assert.rejects(()=>call(db,'answer',{code,round:0,answer:0},p.token),{message:'PENDING'});
 await control(db,code,'close');const approval=await state(db,code,undefined,true);await call(db,'control',{code,revision:approval.revision,action:'approve',player:p.id});await control(db,code,'next');assert.equal((await state(db,code,p.token)).mine.eligible,true);
 await control(db,code,'pause');await assert.rejects(()=>call(db,'answer',{code,round:1,answer:0},p.token),{message:'CLOSED'});const paused=await state(db,code);assert.ok(paused.remaining>0);await control(db,code,'resume');
 await assert.rejects(()=>call(db,'answer',{code,round:0,answer:0},p.token),{message:'CLOSED'});
 db.sql.prepare('UPDATE sessions SET deadline=? WHERE code=?').run(Date.now()-10,code);await assert.rejects(()=>call(db,'answer',{code,round:1,answer:0},p.token),{message:'CLOSED'});assert.equal((await state(db,code)).status,'results');await control(db,code,'finish');await assert.rejects(()=>enroll(db,{code,name:'Ended'}),{message:'ENDED'});db.sql.close();
});
test('malformed activity keys and forged score values rejected or ignored',async()=>{
 const db=database();await assert.rejects(()=>room(db,[{...sample('Quiz'),correct:50}]),{message:'DECK'});const a=sample('Match It');const code=await room(db,[a]),p:any=await enroll(db,{code,name:'Player'});await control(db,code,'start');await assert.rejects(()=>call(db,'answer',{code,round:0,answer:[0,0,0]},p.token),{message:'ANSWER'});await call(db,'answer',{code,round:0,answer:a.pairs,points:9999999},p.token);await control(db,code,'close');assert.equal((await state(db,code)).individual[0].score,1000);db.sql.close();
});
test('all public snapshots strip answer keys until result reveal',()=>{
 for(const type of types){const a=sample(type),p=publicActivity(a);for(const key of ['correct','order','pairs','assignments','backs'])assert.equal(p[key],undefined);}
});

test('required employee identity, confirmation, duplicates and public privacy',async()=>{
 const db=database(),code=await room(db,[sample('Quiz')]);
 await assert.rejects(()=>call(db,'join',{code,name:'Person',confirmed:true}),{message:'EMPLOYEE_ID'});
 await assert.rejects(()=>call(db,'join',{code,name:'Person',employeeId:'30000650'}),{message:'CONFIRM_IDENTITY'});
 const p:any=await call(db,'join',{code,name:'Person',employeeId:'٣٠٠٠٠٦٥٠',confirmed:true});
 await assert.rejects(()=>call(db,'join',{code,name:'Duplicate',employeeId:'30000650',confirmed:true}),{message:'ALREADY_REGISTERED'});
 const pub=await state(db,code);assert.equal(pub.players[0].employeeId,undefined);assert.equal(JSON.stringify(pub).includes('30000650'),false);assert.equal(JSON.stringify(pub).includes('recovery'),false);
 assert.equal((await state(db,code,p.token)).mine.employeeId,'30000650');assert.equal((await state(db,code,undefined,true)).players[0].employeeId,'30000650');db.sql.close();
});
test('recovery rotates codes with idempotent lost-response retry, preserving score and identity',async()=>{
 const db=database(),code=await room(db,[sample('Quiz'),sample('Quiz')]),
  p:any=await call(db,'join',{code,name:'Person',employeeId:'EMP-123',confirmed:true});
 await control(db,code,'start');
 await call(db,'answer',{code,round:0,answer:0},p.token);
 await control(db,code,'close');
 const firstAttempt=crypto.randomUUID();
 await assert.rejects(()=>call(db,'recover',{code,employeeId:'EMP-123',recoveryCode:p.recoveryCode}),
  {message:'RECOVERY_ATTEMPT'},'An omitted retry ID must not consume a code');
 await assert.rejects(()=>call(db,'recover',{code,employeeId:'EMP-123',recoveryCode:'wrong',attemptId:firstAttempt}),
  {message:'RECOVERY'});
 const original={code,employeeId:'emp-123',recoveryCode:p.recoveryCode,attemptId:firstAttempt};
 const restored:any=await call(db,'recover',original);
 assert.notEqual(restored.token,p.token);
 assert.match(restored.recoveryCode,/^[A-F0-9]{5}(?:-[A-F0-9]{5}){3}$/);
 assert.notEqual(restored.recoveryCode,p.recoveryCode,'The next recovery code must be rotated');
 assert.equal((await state(db,code,p.token)).mine,null);
 assert.equal((await state(db,code,restored.token)).mine.id,p.id);
 assert.equal((await state(db,code,restored.token)).individual[0].score,1000);
 const retry:any=await call(db,'recover',original);
 assert.deepEqual(retry,restored,'The same lost-response retry produces identical credentials');
 await assert.rejects(()=>call(db,'recover',{...original,attemptId:crypto.randomUUID()}),
  {message:'RECOVERY'},'A used code cannot authorize a different recovery attempt');
 const secondAttempt=crypto.randomUUID();
 const transferred:any=await call(db,'recover',{code,employeeId:'EMP-123',
  recoveryCode:restored.recoveryCode,attemptId:secondAttempt});
 assert.notEqual(transferred.token,restored.token);
 assert.notEqual(transferred.recoveryCode,restored.recoveryCode);
 assert.equal((await state(db,code,restored.token)).mine,null);
 await assert.rejects(()=>call(db,'recover',original),{message:'RECOVERY'},
  'An obsolete retry cannot re-enable a token after another successful transfer');
 assert.equal((await state(db,code,transferred.token)).mine.id,p.id);
 await control(db,code,'next');
 await assert.rejects(()=>call(db,'answer',{code,round:1,answer:0},p.token),{message:'PLAYER'});
 await assert.rejects(()=>call(db,'answer',{code,round:1,answer:0},restored.token),{message:'PLAYER'});
 await call(db,'answer',{code,round:1,answer:0},transferred.token);
 await control(db,code,'close');
 assert.equal((await state(db,code)).individual[0].score,2000);
 assert.equal((await state(db,code)).players.length,1);
 db.sql.close();
});
test('two concurrent device recoveries cannot consume one code twice',async()=>{
 const db=database(),code=await room(db,[sample('Quiz')]),
  p:any=await call(db,'join',{code,name:'Person',employeeId:'EMP-124',confirmed:true});
 const original={code,employeeId:'EMP-124',recoveryCode:p.recoveryCode};
 const settled=await Promise.allSettled([
  call(db,'recover',{...original,attemptId:crypto.randomUUID()}),
  call(db,'recover',{...original,attemptId:crypto.randomUUID()})
 ]);
 assert.equal(settled.filter(x=>x.status==='fulfilled').length,1,'Exactly one device must win');
 assert.equal(settled.filter(x=>x.status==='rejected'&&(x.reason as Error).message==='RECOVERY').length,1,
  'The losing transfer must not take over the rotated code');
 const winner:any=(settled.find(x=>x.status==='fulfilled') as PromiseFulfilledResult<any>).value;
 assert.equal((await state(db,code,winner.token)).mine.id,p.id);
 assert.equal((await state(db,code,p.token)).mine,null);
 db.sql.close();
});

test('an existing pre-identity participant can add their ID without losing their record or points',async()=>{
 const db=database(),code=await room(db,[sample('Quiz')]),p:any=await enroll(db,{code,name:'Existing'});
 await control(db,code,'start');await call(db,'answer',{code,round:0,answer:0},p.token);await control(db,code,'close');
 db.sql.prepare('UPDATE players SET employee_id=NULL,employee_key=NULL,recovery_hash=NULL WHERE session=? AND id=?').run(code,p.id);
 const upgraded:any=await call(db,'join',{code,name:'Existing',employeeId:'LEGACY-1',confirmed:true},p.token);
 assert.equal(upgraded.id,p.id);assert.equal(upgraded.token,p.token);const s=await state(db,code,p.token);assert.equal(s.players.length,1);assert.equal(s.individual[0].score,1000);assert.equal(s.mine.employeeId,'LEGACY-1');db.sql.close();
});


test('championship: independent attempts, lifelines, audience, safe prizes and server ledger',async()=>{
 const db=database();
 const a:any={...sample('Ultimate Game Show','en'),showFormat:'championship',
  participation:'individual',betEnabled:false,safeLevels:[2],
  questions:[100,200,500].map((points,i)=>({...sample('Quiz','en'),type:'Quiz',prompt:'Championship question '+(i+1),
   options:['True','False','Maybe','None'],correct:0,timer:30,points,speed:false}))};
 const code=await room(db,[a]);
 const p:any=await enroll(db,{code,name:'First'}),q:any=await enroll(db,{code,name:'Second'}),
  z:any=await enroll(db,{code,name:'Champion'});
 await control(db,code,'start');
 const current=await state(db,code,p.token);
 assert.equal(current.status,'question');
 assert.equal(current.queue.length,1,'Entire contest is one activity');
 assert.equal(current.show.phase,'casting');
 assert.equal(current.show.question,null);
 assert.equal(current.activity.questions,undefined,'No answer key leaks');
 async function cast(id:string){const s=await state(db,code,undefined,true);
  return call(db,'control',{code,revision:s.revision,action:'showcast',player:id});}
 const answer=async(token:string,value:number)=>{
  await call(db,'interact',{code,round:0,action:'showanswer',answer:value},token);
  const suspense=await state(db,code,token);
  assert.equal(suspense.show.phase,'suspense');
  assert.notEqual(suspense.show.lastReveal?.level,suspense.show.level,'The current level answer stays hidden');
  db.sql.prepare('UPDATE sessions SET deadline=? WHERE code=?').run(Date.now()-100,code);
  await state(db,code,token);
 };
 const interact=(token:string,action:string,extra:any={})=>call(db,'interact',{code,round:0,action,...extra},token);
 await cast(p.id);
 await assert.rejects(()=>control(db,code,'close'),{message:'SHOW_STATE'});
 let playerState=await state(db,code,p.token);
 assert.equal(playerState.show.level,0);
 assert.equal(playerState.show.canAnswer,true);
 assert.equal((await state(db,code,q.token)).show.canAnswer,false);
 await assert.rejects(()=>answer(q.token,0),{message:'SHOW_CONTESTANT'});
 await interact(p.token,'showlifeline',{kind:'fifty'});
 await assert.rejects(()=>interact(p.token,'showlifeline',{kind:'fifty'}),{message:'SHOW_LIFELINE'});
 playerState=await state(db,code,p.token);assert.equal(playerState.show.eliminatedChoices.length,2);
 assert.equal((await state(db,code,q.token)).show.eliminatedChoices.length,0,'Private elimination never leaks');
 await interact(p.token,'showlifeline',{kind:'audience'});
 await interact(q.token,'showaudience',{choice:1});
 assert.equal((await state(db,code,z.token)).show.audienceVotes[1],1);
 await assert.rejects(()=>interact(q.token,'showaudience',{choice:0}),{message:'SHOW_AUDIENCE'});
 await answer(p.token,0);await answer(p.token,0);await answer(p.token,1);
 const first=await state(db,code,undefined,true);
 assert.equal(first.show.phase,'casting');
 assert.equal(first.show.lastCompleted.earned,200,'Last safe checkpoint only');
 assert.equal(first.individual.find((r:any)=>r.uid===p.id).score,200);
 await assert.rejects(()=>cast(p.id),{message:'SHOW_CAST'});
 await cast(q.id);
 await answer(q.token,0);
 await interact(q.token,'showwithdraw');
 const second=await state(db,code,q.token);
 assert.equal(second.show.lastCompleted.status,'withdrawn');
 assert.equal(second.show.lastCompleted.earned,100);
 await cast(z.id);
 await answer(z.token,0);await answer(z.token,0);await answer(z.token,0);
 const won=await state(db,code,z.token);
 assert.equal(won.show.phase,'completed');
 assert.equal(won.show.winner,z.id);
 assert.equal(won.show.lastCompleted.earned,500);
 assert.equal(won.individual.find((r:any)=>r.uid===z.id).score,500);
 const hostState=await state(db,code,undefined,true);
 await call(db,'control',{code,revision:hostState.revision,action:'showfinish'});
 const completed=await state(db,code);
 assert.equal(completed.status,'results');
 const all=await db.sql.prepare("SELECT player,points,kind FROM events WHERE session=? AND kind='show-championship'").all(code);
 assert.equal(all.length,3,'Each contestant receives precisely one final award');
 assert.equal(all.reduce((sum:any,x:any)=>sum+x.points,0),800);
 db.sql.close();
});

test('championship: warm-up forgiven, walk-away threshold, reserve questions for the next contestant',async()=>{
 const {showCommand,showStart,activeQuestion}=await import('../lib/championship.mjs');
 const q=(i:number,c=0)=>({type:'Quiz',timer:30,prompt:'Q'+i,options:['A','B','C','D'],correct:c,points:(i+1)*100,speed:false});
 const a:any={type:'Ultimate Game Show',showFormat:'championship',participation:'individual',betEnabled:false,minimumLevels:7,
  safeLevels:[],warmup:true,walkAwayFrom:3,questions:[0,1,2,3,4,5,6].map(i=>q(i)),reserve:[[q(10,1)]]};
 let show:any=showStart(),now=1000;
 show=showCommand(a,show,'cast',{player:'p1',attemptId:'a1'},now,null).show;
 assert.equal(activeQuestion(a,show).prompt,'Q0');
 show=showCommand(a,show,'answer',{player:'p1',answer:3},now,now+5000).show;
 show=showCommand(a,show,'resolve',{},now+3000,now+2000).show;
 assert.equal(show.lastCompleted.status,'warmup-missed');
 assert.equal(show.lastCompleted.earned,0);
 assert.equal(show.usedContestants.includes('p1'),false,'warm-up miss may be recast');
 show=showCommand(a,show,'cast',{player:'p2',attemptId:'a2'},now,null).show;
 assert.equal(activeQuestion(a,show).prompt,'Q10','next contestant gets the reserve question');
 assert.equal(show.current.variant,1);
 assert.throws(()=>showCommand(a,{...show,current:{...show.current,cleared:2}},'withdraw',{player:'p2'},now,now+5000),{message:'SHOW_WITHDRAW'});
 const out:any=showCommand(a,{...show,current:{...show.current,cleared:3}},'withdraw',{player:'p2'},now,now+5000);
 assert.equal(out.payout.points,300);
});

test('open the box: optional single swap, then open',async()=>{
 const db=database();
 const a:any={...sample('Open the Box'),swap:true,rounds:3,items:['one','two','three','four']};
 const code=await room(db,[a]),p:any=await enroll(db,{code,name:'Boxer'});
 await control(db,code,'start');
 const first=await state(db,code,undefined,true);
 await call(db,'control',{code,revision:first.revision,action:'box',index:1});
 let st=await state(db,code,undefined,true);
 assert.equal(st.game.pick.index,1);assert.ok(!st.game.box,'a pick alone does not open the box');
 await call(db,'control',{code,revision:st.revision,action:'boxswap'});
 st=await state(db,code,undefined,true);
 assert.equal(st.game.pick.swapped,true);assert.notEqual(st.game.pick.index,1);
 await assert.rejects(()=>call(db,'control',{code,revision:st.revision,action:'boxswap'}),{message:'STATE'});
 const swapped=st.game.pick.index;
 await call(db,'control',{code,revision:st.revision,action:'box',confirm:true});
 st=await state(db,code,undefined,true);
 assert.equal(st.game.box.index,swapped);assert.equal(st.game.pick,null);
 db.sql.close();
});

test('championship: expired round ends only the attempt and never double-pays',async()=>{
 const db=database();
 const a:any={...sample('Ultimate Game Show'),showFormat:'championship',
  participation:'individual',betEnabled:false,safeLevels:[1],
  questions:[100,250].map((points,i)=>({...sample('Quiz'),type:'Quiz',timer:30,
   prompt:'Question '+i,options:['A','B','C','D'],correct:0,points,speed:false}))};
 const code=await room(db,[a]),p:any=await enroll(db,{code,name:'Timed'});
 await control(db,code,'start');
 const before=await state(db,code,undefined,true);
 await call(db,'control',{code,revision:before.revision,action:'showcast',player:p.id});
 await call(db,'interact',{code,round:0,action:'showanswer',answer:0},p.token);
 const suspense=await state(db,code,p.token);
 assert.equal(suspense.show.phase,'suspense');
 await assert.rejects(()=>call(db,'interact',{code,round:0,action:'showanswer',answer:0},p.token),{message:'SHOW_STATE'});
 db.sql.prepare('UPDATE sessions SET deadline=? WHERE code=?').run(Date.now()-150,code);
 const revealed=await state(db,code,p.token);
 assert.equal(revealed.show.level,1);
 assert.equal(revealed.show.phase,'answering');
 db.sql.prepare('UPDATE sessions SET deadline=? WHERE code=?').run(Date.now()-1500,code);
 const graceState=await state(db,code,p.token);
 assert.equal(graceState.show.phase,'answering','A 3 second grace keeps the round open after the clock reaches zero');
 db.sql.prepare('UPDATE sessions SET deadline=? WHERE code=?').run(Date.now()-3500,code);
 const settled=await state(db,code);
 assert.equal(settled.status,'question','Timeout must not close the whole event');
 assert.equal(settled.show.phase,'casting');
 assert.equal(settled.show.lastCompleted.status,'timed-out');
 assert.equal(settled.show.lastCompleted.earned,100);
 await state(db,code);await state(db,code);
 const paid=db.sql.prepare("SELECT COUNT(*) AS n,SUM(points) AS points FROM events WHERE session=? AND kind='show-championship'").get(code) as any;
 assert.equal(paid.n,1);assert.equal(paid.points,100);
 await assert.rejects(()=>call(db,'interact',{code,round:0,action:'showanswer',answer:0},p.token),{message:'SHOW_CONTESTANT'});
 db.sql.close();
});

test('live poll: trainer and projector see live counts even when phones do not',async()=>{
 const db=database();
 const a:any={...sample('Live Poll','en'),pollKind:'choice',liveResults:false,timer:0};
 const code=await room(db,[a]),p:any=await enroll(db,{code,name:'Voter'});
 await control(db,code,'start');
 await call(db,'answer',{code,round:0,answer:1},p.token);
 const host:any=await state(db,code,undefined,true),phone:any=await state(db,code,p.token);
 assert.ok(Array.isArray(host.tally),'host receives live tally');
 assert.equal(host.tally[1],1);
 assert.equal(phone.tally,null,'phones stay hidden while voting');
 const projector:any=await state(db,code);
 assert.equal(projector.tally[1],1,'the public projector view has no player token and gets the counts');
 db.sql.close();
});

test('trainer-only counts: flashcard ratings and scenario room choices, never names',async()=>{
 const db=database();
 const fc:any={...sample('Flashcards','en')},sc:any={...sample('Scenario Challenge','en')};
 const code=await room(db,[fc,sc]),p:any=await enroll(db,{code,name:'Rater'}),q:any=await enroll(db,{code,name:'Other'});
 await control(db,code,'start');
 await hInteract(db,code,0,p.token,'flip',{index:0});await hInteract(db,code,0,q.token,'flip',{index:0});
 await hInteract(db,code,0,p.token,'selfassess',{index:0,known:true});
 await hInteract(db,code,0,q.token,'selfassess',{index:0,known:false});
 const h:any=await state(db,code,undefined,true),ph:any=await state(db,code,p.token);
 assert.equal(h.game?.flashInsight?.cards?.[0]?.known??h.flashInsight?.cards?.[0]?.known,1);
 assert.equal(JSON.stringify(ph).includes('flashInsight'),false,'phones never get the insight');
 await control(db,code,'close');await control(db,code,'next');
 await hInteract(db,code,1,p.token,'decision',{choice:0});
 await hInteract(db,code,1,q.token,'decision',{choice:0});
 const h2:any=await state(db,code,undefined,true),room2=h2.game?.scenarioRoom??h2.scenarioRoom;
 assert.equal(room2[0].choices[0].count,2);
 assert.equal(JSON.stringify(room2).includes(p.id),false);
 const proj:any=await state(db,code),projRoom=proj.game?.scenarioRoom??proj.scenarioRoom;
 assert.equal(projRoom[0].choices[0].count,2,'projector shows the room tally');
 assert.equal(JSON.stringify(projRoom).includes(p.id),false);
 assert.equal(JSON.stringify(await state(db,code,p.token)).includes('scenarioRoom'),false,'phones never get the tally');
 await assert.rejects(()=>call(db,'control',{code,revision:h2.revision,action:'discard-test'}),{message:'FORBIDDEN'});
 TEST_SESSION_CODES.push(code);
 await call(db,'control',{code,revision:h2.revision,action:'discard-test'});
 for(const t of ['sessions','players','answers','progress','audits'])assert.equal((await db.prepare('SELECT COUNT(*) n FROM '+t+(t==='sessions'?' WHERE code=?':' WHERE session=?')).bind(code).first()).n,0,t+' emptied');
 TEST_SESSION_CODES.pop();
 db.sql.close();
});

test('E2 learning points are authoritative, private until reveal, single-use and atomic',async()=>{
 const db=database(),a:any={...sample('Quiz','en'),speed:false,powerUps:true,confidencePoints:true,wrongPenalty:200};
 const code=await room(db,[a,a,a]),p:any=await enroll(db,{code,name:'Learning'});
 await control(db,code,'start');
 await assert.rejects(()=>call(db,'answer',{code,round:0,answer:a.correct,powerUp:'double',confidence:9},p.token),{message:'CONFIDENCE'});
 await call(db,'answer',{code,round:0,answer:a.correct,powerUp:'double',confidence:3,points:99999},p.token);
 assert.equal((await state(db,code,p.token)).mine.points,null);
 assert.deepEqual((await state(db,code,p.token)).mine.learningUsed,['double']);
 await assert.rejects(()=>call(db,'answer',{code,round:0,answer:a.correct,powerUp:'shield',confidence:3},p.token),{message:'ALREADY_ANSWERED'});
 await control(db,code,'close');assert.equal((await state(db,code)).individual[0].score,2600);
 await control(db,code,'next');
 await assert.rejects(()=>call(db,'answer',{code,round:1,answer:a.correct,powerUp:'double',confidence:3},p.token),{message:'POWER_ALREADY_USED'});
 assert.equal((await state(db,code,p.token)).mine.answered,false,'conflicting power-up rolls back the answer');
 await call(db,'answer',{code,round:1,answer:(a.correct+1)%4,powerUp:'shield',confidence:3},p.token);
 await control(db,code,'close');assert.equal((await state(db,code)).individual[0].score,2600);
 await control(db,code,'next');await call(db,'answer',{code,round:2,answer:(a.correct+1)%4,confidence:3},p.token);
 await control(db,code,'close');assert.equal((await state(db,code)).individual[0].score,2200);
 const report:any=await call(db,'report?code='+code);assert.equal(report.events.filter((x:any)=>x.kind==='learning-power').length,2);
 assert.ok(report.events.every((x:any)=>x.points===0),'learning events must not double count answer points');db.sql.close();
});
test('E2 review queues are server-derived, target only incorrect responders and resist duplicate creation',async()=>{
 const db=database(),a={...sample('Quiz','en'),speed:false,revealMode:'manual'},code=await room(db,[a]),p:any=await enroll(db,{code,name:'Review'}),q:any=await enroll(db,{code,name:'Correct'});
 await control(db,code,'start');await call(db,'answer',{code,round:0,answer:1},p.token);await call(db,'answer',{code,round:0,answer:0},q.token);await control(db,code,'close');
 await assert.rejects(()=>control(db,code,'redemption'),{message:'REVEAL_PENDING'});
 await control(db,code,'revealkey');await control(db,code,'redemption');
 await assert.rejects(()=>control(db,code,'redemption'),{message:'REVIEW_ALREADY_ADDED'});
 await control(db,code,'smartrepeat');await control(db,code,'next');
 const review=await state(db,code,p.token);assert.equal(review.activity.reviewMode,'redemption');assert.equal(review.activity.reviewPlayers,undefined);assert.equal(review.mine.eligible,true);assert.equal((await state(db,code,q.token)).mine.eligible,false);
 await assert.rejects(()=>call(db,'answer',{code,round:1,answer:0},q.token),{message:'REVIEW_NOT_ELIGIBLE'});
 await call(db,'answer',{code,round:1,answer:0},p.token);await control(db,code,'close');await control(db,code,'revealkey');
 assert.equal((await state(db,code,p.token)).mine.points,500);await control(db,code,'next');assert.equal((await state(db,code,p.token)).activity.reviewMode,'smart');db.sql.close();
});
test('E2 practice and poll cannot mint bonus scores; word aggregation accepts object property names',async()=>{
 const db=database(),a={...sample('Quiz','en'),learningMode:'practice'},poll={type:'Live Poll',prompt:'One word',timer:0,pollKind:'word',liveResults:true,anonymous:true},code=await room(db,[a,poll]),p:any=await enroll(db,{code,name:'Practice'});
 await control(db,code,'start');assert.equal((await state(db,code)).deadline,null);
 await assert.rejects(()=>call(db,'answer',{code,round:0,answer:0,powerUp:'double'},p.token),{message:'LEARNING_DISABLED'});
 await call(db,'answer',{code,round:0,answer:0},p.token);await control(db,code,'close');assert.equal((await state(db,code)).individual[0].score,0);
 await control(db,code,'next');await call(db,'answer',{code,round:1,answer:'__proto__'},p.token);
 assert.equal((await state(db,code)).pollSummary.words.__proto__,1);db.sql.close();
});

import {sessionChecks} from '../lib/session-checks';
test('readiness checks: catches empty choices, missing correct answer, thin wheel and clean decks',()=>{
 assert.equal(sessionChecks([],true)[0].level,'error');
 const good:any={type:'Quiz',prompt:'Q?',timer:30,options:['a','b','c'],correct:1};
 assert.equal(sessionChecks([good]).length,0);
 assert.ok(sessionChecks([{...good,options:['a','','c']}]).some(c=>c.level==='error'));
 assert.ok(sessionChecks([{...good,correct:9}]).some(c=>c.level==='error'));
 assert.ok(sessionChecks([{...good,options:['a','A','c']}]).some(c=>c.level==='warn'));
 const wheel:any={type:'Wheel of Fortune',prompt:'W',timer:0,sectors:[{label:'x',kind:'prize',points:1},{label:'y',kind:'prize',points:1}]};
 const w=sessionChecks([wheel]);assert.ok(w.length>=2&&w.every(c=>c.level==='warn'));
 assert.ok(sessionChecks([{type:'Flashcards',prompt:'F',timer:0,fronts:['1','2'],backs:['1']} as any]).some(c=>c.level==='error'));
});
test('my-report: game event points are listed so the report adds up to the score',async()=>{
 const db=database(),deck=[{...oldSample('Quiz','en')}],code=await room(db,deck,false);
 const p:any=await enroll(db,{code,name:'Ana'});
 await control(db,code,'start');
 await call(db,'answer',{code,round:0,answer:correct(deck[0])},p.token);
 await control(db,code,'close');
 const me:any=await call(db,`my-report?code=${code}`,undefined,p.token);
 const pid:any=(await db.prepare('SELECT id FROM players WHERE session=?').bind(code).all()).results[0].id;
 await db.prepare('INSERT INTO events(session,id,player,round,kind,points,detail,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(code,'wheel:0:t1',pid,0,'wheel',700,'{}',Date.now()).run();
 const after:any=await call(db,`my-report?code=${code}`,undefined,p.token);
 assert.equal(after.bonuses.length,1);assert.equal(after.bonuses[0].points,700);assert.equal(after.bonuses[0].kind,'wheel');
 assert.equal(after.points,me.points+700);
 assert.equal(after.rounds.reduce((n:number,r:any)=>n+r.points,0)+after.bonuses.reduce((n:number,b:any)=>n+b.points,0),after.points);
});
test('my-report: trainee sees only own rows, only after results, key hidden until completed',async()=>{
 const db=database(),deck=[{...oldSample('Quiz','en'),explanation:'Because.'}],code=await room(db,deck,false);
 const p:any=await enroll(db,{code,name:'Ana'}),q:any=await enroll(db,{code,name:'Bob'});
 await assert.rejects(()=>call(db,`my-report?code=${code}`,undefined,p.token),{message:'CLOSED'});
 await control(db,code,'start');
 await call(db,'answer',{code,round:0,answer:correct(deck[0])},p.token);
 await call(db,'answer',{code,round:0,answer:correct(deck[0])===0?1:0},q.token);
 await control(db,code,'close');
 await assert.rejects(()=>call(db,`my-report?code=${code}`),{message:'PLAYER'});
 const mine:any=await call(db,`my-report?code=${code}`,undefined,p.token);
 assert.equal(mine.player.name,'Ana');assert.equal(mine.rounds.length,1);assert.equal(mine.rounds[0].correct,1);
 const bobs:any=await call(db,`my-report?code=${code}`,undefined,q.token);
 assert.equal(bobs.rounds[0].correct,0);assert.equal(bobs.player.name,'Bob');
 assert.equal(JSON.stringify(mine).includes('Bob'),false);
});

import {showStart as lifelineStart,showCommand as lifelineCommand,showPublic as lifelinePublic} from '../lib/championship.mjs';
test('championship: 50/50 and audience help apply to ONE question only, next question has all choices',()=>{
 const qs=[1,2,3].map(i=>({type:'Quiz',prompt:'q'+i,options:['a','b','c','d'],correct:1,timer:30,points:i*100}));
 const a:any={type:'Ultimate Game Show',showFormat:'championship',questions:qs,safeLevels:[],walkAwayFrom:1};
 let r:any=lifelineCommand(a,lifelineStart(),'cast',{player:'p1',attemptId:'t1'},1000,null);
 r=lifelineCommand(a,r.show,'lifeline',{kind:'fifty'},1100,r.deadline);
 assert.deepEqual(lifelinePublic(a,r.show,'p1',false).eliminatedChoices,[0,2]);
 r=lifelineCommand(a,r.show,'answer',{player:'p1',answer:1},1200,r.deadline);
 r=lifelineCommand(a,r.show,'resolve',{},r.deadline+1,r.deadline);
 const next=lifelinePublic(a,r.show,'p1',false);
 assert.equal(next.level,1);assert.deepEqual(next.eliminatedChoices,[]);assert.deepEqual(next.lifelines,['fifty']);
 assert.throws(()=>lifelineCommand(a,r.show,'lifeline',{kind:'fifty'},1300,r.deadline),/SHOW_LIFELINE/);
});

test('ready-made question packs: 10 valid Arabic questions per type',async()=>{
 const {packQuestions,packTypes}=await import('../lib/question-packs');
 const {validateActivity}=await import('../lib/domain.mjs');
 for(const type of packTypes){
  const list=packQuestions.filter(q=>q.type===type);
  assert.equal(list.length,10,type);
  for(const q of list)assert.doesNotThrow(()=>validateActivity(structuredClone(q.payload) as any),q.id);
 }
 assert.equal(new Set(packQuestions.map(q=>q.id)).size,50);
});
