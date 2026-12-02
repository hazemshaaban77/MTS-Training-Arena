'use client';
import './ArenaCairo.css';
import './ArenaHomeNeon.css';
import {useState,useEffect,useRef} from 'react';
import {Zap,LayoutDashboard,Layers,Trophy,Plus,ArrowUpRight,ScanLine,Globe,ShieldCheck,Radio,Users,Clock,Target,BarChart3,ListOrdered,Link2,Boxes,Dices,Gift,GalleryVerticalEnd,Clapperboard,Route,ChevronDown,Menu,X,Flame,DoorOpen,BookOpen,FolderOpen,Image,ClipboardList,Settings,FileText,Home as HomeIcon,Copy as CopyIcon,Play} from 'lucide-react';
import {types,arTypes,colors,presentation,sample,type Activity} from '../../lib/catalog';
import {api,errorText} from '../../lib/client';
import Builder from './Builder';import Session from './Session';
import Login from './Login';import ActivityArt from './ActivityArt';import WorkspaceTools from './WorkspaceTools';import ArenaSimulator from './ArenaSimulator';import ArenaWorld3D from './ArenaWorld3D';
import {watchTrainer,signInTrainer,signOutTrainer,firebaseError} from '../../lib/firebase-client';
import {siteUrl,siteAsset} from '../../lib/site-path';import BrandHeader,{OfficialLogo,BrandProvider} from './Brand';
export const activityIcons=[Zap,Dices,Clapperboard,Boxes,DoorOpen,BarChart3,ListOrdered,Gift,GalleryVerticalEnd,Route];
function firstName(name:any,fallback:string){const n=String(name||'').trim();if(!n||n.includes('@'))return fallback;return n.split(' ')[0];}
export default function ArenaApp(){
 const [ar,setAr]=useState(true),[view,setView]=useState('login'),[code,setCode]=useState(''),[tab,setTabRaw]=useState<string>('home'),[libTab,setLibTab]=useState('drafts'),[sessions,setSessions]=useState<any[]>([]),[error,setError]=useState(''),[builder,setBuilder]=useState<string|null>(null),[menu,setMenu]=useState(false),[loading,setLoading]=useState(true);
 const [identity,setIdentity]=useState<any>(null),[identityChecked,setIdentityChecked]=useState(false),[authError,setAuthError]=useState('');
 const [builderSource,setBuilderSource]=useState<any>(null),[practice,setPractice]=useState<Activity[]|null>(null);
 const authGeneration=useRef(0),signingIn=useRef(false);
 const t=(a:string,e:string)=>ar?a:e;
 function readRoute(){const p=new URLSearchParams(window.location.search);setView(p.get('view')||'login');setCode(p.get('code')||'');}
 function navigate(next:string,c=''){window.history.pushState({},'',siteUrl(next,c));setView(next);setCode(c);setError('');window.scrollTo({top:0,left:0,behavior:'instant'});}
 useEffect(()=>{setAr(localStorage.getItem('arena-language')!=='en');readRoute();window.addEventListener('popstate',readRoute);return()=>window.removeEventListener('popstate',readRoute);},[]);
 useEffect(()=>{let active=true;let stop=()=>{};try{stop=watchTrainer(async user=>{const generation=++authGeneration.current;if(!active)return;if(signingIn.current)return;if(!user){setIdentity(null);setIdentityChecked(true);return;}try{const data=await api('me');if(active&&generation===authGeneration.current){setIdentity(data);setAuthError('');}}catch(e:any){if(active&&generation===authGeneration.current){setIdentity(null);setAuthError(firebaseError(e.message));}}finally{if(active&&generation===authGeneration.current)setIdentityChecked(true);}});}catch(e:any){setIdentity(null);setIdentityChecked(true);setAuthError(firebaseError(e.message));}return()=>{active=false;stop();};},[]);
 async function enterTrainer(email:string,password:string){
  signingIn.current=true;
  setAuthError('');
  try{
   await signInTrainer(email,password);
   // ChatGPT Sites used a private-account /api/connect bridge. GitHub Pages has
   // no Sites user ID, so that redundant call must not block trainer sign-in.
   const data=await api('me');
   if(!data?.authenticated)throw Error('SIGN_IN');
   ++authGeneration.current;
   setIdentity(data);
   setIdentityChecked(true);
   navigate(view==='host'?'host':'home',code);
  }catch(e:any){
   setIdentity(null);
   const message=firebaseError(e.code||e.message);
   setAuthError(message);
   throw Error(message);
  }finally{
   signingIn.current=false;
  }
 }
 async function retryTrainerAccess(){
  setAuthError('');
  try{
   // Firebase keeps the verified user session even if the Cloudflare API
   // was temporarily unreachable; do not demand a second password login.
   const data=await api('me');
   if(!data?.authenticated)throw Error('SIGN_IN');
   ++authGeneration.current;
   setIdentity(data);
   setIdentityChecked(true);
   navigate(view==='host'?'host':'home',code);
  }catch(e:any){
   const message=firebaseError(e.code||e.message);
   setAuthError(message);
   throw Error(message);
  }
 }
 const LIB_TABS=['drafts','templates','catalog','questions'];
 // Old section ids keep working: removed or merged sections land on the new place, nothing is deleted.
 const setTab=(id:string)=>{if(LIB_TABS.includes(id)){setLibTab(id);setTabRaw('library');}else if(['sessions','media','teams'].includes(id))setTabRaw('home');else setTabRaw(id);};
 function goTrainerHome(){
  // Client-side navigation only: never send the session-ending control action.
  // Active rooms, timer and participant scores remain owned by the server.
  setTab('home');setMenu(false);setBuilder(null);setBuilderSource(null);
  navigate('home');
 }
 async function leaveTrainer(){for(const key of Object.keys(localStorage))if(key.startsWith('arena-draft-recovery'))localStorage.removeItem(key);await signOutTrainer();setIdentity(null);setSessions([]);navigate('login');}

 useEffect(()=>{document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';localStorage.setItem('arena-language',ar?'ar':'en');},[ar]);
 function load(){setLoading(true);api('sessions').then(r=>{setSessions(r.sessions);setError('');}).catch(e=>setError(e.message)).finally(()=>setLoading(false));}
 useEffect(()=>{if(view==='home'&&identity?.authenticated)load();},[view,identity]);
 const current=sessions.filter(s=>!['completed','archived'].includes(s.status)),finished=sessions.filter(s=>['completed','archived'].includes(s.status));
 return <BrandProvider><div className={'arena-app '+(ar?'arabic':'english')} dir={ar?'rtl':'ltr'}>
 {view==='login'&&<div className="arena-home-world" aria-hidden="true"><ArenaWorld3D kind="lobby" mode="ambient" light/></div>}
 {(view==='login'||(['home','host'].includes(view)&&!identity?.authenticated))?<Login ar={ar} toggleLanguage={()=>setAr(!ar)} identity={identity} loading={!identityChecked} onEnter={()=>navigate(view==='host'?'host':'home',code)} onSignIn={enterTrainer} onSignOut={leaveTrainer} onRetryAuth={retryTrainerAccess} authError={authError} onJoin={()=>navigate('join')}/>:view==='home'?<>{menu&&<button type="button" className="trainer-mobile-nav-backdrop" aria-label={t('إغلاق القائمة','Close navigation')} onClick={()=>setMenu(false)}/>}<aside id="trainer-navigation" aria-label={t('قائمة المدرب','Trainer navigation')} className={'sidebar '+(menu?'expanded':'')}><a href={siteUrl("home")} aria-label="MTS Training Arena"><OfficialLogo kind="mts" className="sidebar-official"/></a><nav>{[[LayoutDashboard,'home',t('الرئيسية','Home')],[Layers,'library',t('مكتبتي','My library')],[ClipboardList,'surveys',t('الاستبيانات','Surveys')],[Trophy,'reports',t('التقارير','Reports')],[Settings,'settings',t('الإعدادات','Settings')]].map(([Icon,id,label]:any)=><button key={id} className={tab===id?'nav-item active':'nav-item'} onClick={()=>{setTab(id);setMenu(false);}}><Icon size={22}/><span>{label}</span></button>)}</nav><div className="side-bottom"><OfficialLogo kind="training" className="sidebar-training"/><span className="avatar">{(identity?.name||"H").charAt(0)}</span></div></aside>
 <div className="workspace"><BrandHeader className="workspace-brand-header"><button className="mobile-menu icon-button" aria-label={t('قائمة المدرب','Trainer menu')} aria-controls="trainer-navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button><span className="wordmark">MTS TRAINING ARENA</span><span className="muted small">{t('مساحة المدرب','Trainer workspace')}</span>{tab!=='home'&&<button type="button" className="trainer-home-button" aria-label={t('الرجوع للصفحة الرئيسية','Back to home')} onClick={goTrainerHome}><HomeIcon size={17}/><span>{t('الصفحة الرئيسية','Home')}</span></button>}<button className="language" onClick={()=>setAr(!ar)}><Globe size={15}/>{ar?'EN':'عربي'}</button><button className="account-exit" onClick={leaveTrainer}>{t('تسجيل الخروج','Sign out')}</button></BrandHeader>
 <main className="dashboard"><div className="page-heading"><div><div className="eyebrow">{t('من المعرفة إلى الأثر.','FROM KNOWLEDGE TO IMPACT.')}</div><h1>{tab==='library'?t('مكتبتي','My library'):tab==='surveys'?t('الاستبيانات','Surveys'):tab==='settings'?t('الإعدادات والصلاحيات','Settings & permissions'):tab==='reports'?t('التقارير','Reports'):t('أهلًا '+firstName(identity?.name,'بالمدرب')+'، جاهز تبدأ؟','Welcome '+firstName(identity?.name,'Trainer')+'. Ready to begin?')}</h1><p className="muted">{tab==='reports'?t('كل جلسة انتهت: الحضور والنتائج وتحليل كل نشاط.','Every finished session: attendance, results and per-activity analysis.'):tab==='home'?t('من أول مسح للـQR لآخر لحظة فوز. جلسة واحدة تجمع الكل.','From the first QR scan to the final victory. One session brings everyone together.'):''}</p></div>{tab==='home'&&<button className="btn primary" onClick={()=>setBuilder('all')}><Plus size={18}/>{t('إنشاء جلسة','Create session')}</button>}</div>
 {error&&<div className="error-banner">{errorText(error,ar)} <button onClick={load}>{t('حاول تاني','Retry')}</button></div>}
 {tab==='home'&&<section className="start-here" aria-label={t('ابدأ من هنا','Start here')}><div className="start-here__title"><span className="eyebrow">{t('ابدأ من هنا','START HERE')}</span><b>{t('٣ خطوات وجلستك جاهزة','Three steps to a live session')}</b></div><ol>
  <li><button type="button" onClick={()=>document.querySelector('.activity-section')?.scrollIntoView({behavior:'smooth'})}><i>1</i><span><b>{t('اختار اللعبة','Pick a game')}</b><small>{t('جرّب أي نشاط قبل ما تصممه','Try any activity before designing')}</small></span></button></li>
  <li><div className="start-here__step"><i>2</i><span><b>{t('جهّز الأسئلة','Add your questions')}</b><small>{t('الألعاب بتيجي بأسئلة جاهزة تعدّلها','Games come with ready questions you can edit')}</small></span></div></li>
  <li><div className="start-here__step"><i>3</i><span><b>{t('افتح الغرفة','Open the room')}</b><small>{t('QR واحد والمتدربين يدخلوا','One QR and everyone joins')}</small></span></div></li></ol></section>}
 {tab==='home'&&<><section className="hero"><div className="hero-copy"><h2>{t('حيث يتحول التدريب','WHERE TRAINING BECOMES')}<br/><em>{t('إلى إبداع','CREATIVITY')}</em></h2><p>{t('صمّم، أطلق، وتابع جلساتك بسهولة. أنت تقود التجربة، وكل متدرب يضيف إبداعه.','Design, launch, and lead every session with ease. Everyone gets a chance to shine.')}</p><div className="hero-actions"><button className="text-button" onClick={()=>navigate('join')}><ScanLine size={19}/>{t('انضم لجلسة','Join a session')}</button></div><div className="hero-foot"><span>{t('QR واحد. كل الأنشطة. نفس الفريق.','One QR. Every challenge. Everyone together.')}</span></div></div><div className="arena-art dashboard-hero-art arena-hero-photo" aria-hidden="true"><img className="arena-hero-photographic-stage" src={siteAsset('/arena-hero-final.webp')} alt="" loading="eager" decoding="async"/></div></section>
 <div className="stats-strip"><div><span className="stat-icon lime"><Radio/></span><div><b>{current.length.toString().padStart(2,'0')}</b><span>{t('جلسات جاهزة ومباشرة','Ready & live sessions')}</span></div></div><div><span className="stat-icon violet"><Layers/></span><div><b>10</b><span>{t('طريقة لإشعال المشاركة','Ways to spark engagement')}</span></div></div><div><span className="stat-icon cyan"><ScanLine/></span><div><b>01</b><span>{t('QR لكل رحلة التعلّم','QR for the whole journey')}</span></div></div><div><span className="stat-icon pink"><Trophy/></span><div><b>{finished.length.toString().padStart(2,'0')}</b><span>{t('جلسات مكتملة','Completed sessions')}</span></div></div></div></>}
 {tab==='home'&&<section className="activity-section"><div className="section-heading"><div><span className="eyebrow">THE PLAYBOOK</span><h2>{t('تحدّي لكل لحظة','A challenge for every moment')}</h2></div><span className="muted small">{t('اختار البداية. وخلّي الباقي علينا.','Pick a starting point. Make it your own.')}</span></div><div className="activity-grid">{types.map((type,i)=>{const Icon=activityIcons[i];return <div className={'activity-tile arena-practice-library-card '+colors[i]} key={type}><button className="arena-practice-library-card__design" onClick={()=>setBuilder(type)} aria-label={t('تصميم نشاط ','Design activity ')+(ar?arTypes[i]:type)}><span className="activity-visual activity-visual-photo"><ActivityArt activity={type} label={ar?arTypes[i]:type}/></span><span className="arena-practice-library-card__label"><b>{ar?arTypes[i]:type}</b><small>{ar?type:presentation(type)?'Shared experience':'Live challenge'}</small></span><ArrowUpRight className="tile-arrow" size={17}/></button><button className="arena-practice-library-card__try" onClick={()=>setPractice([sample(type,ar?'ar':'en')])}><Play size={17}/>{t('جرّب النشاط','Try activity')}</button></div>;})}</div></section>}
 {tab==='home'&&<section className="sessions-section"><div className="section-heading"><div><span className="eyebrow">YOUR ARENAS</span><h2>{t('جلساتك','Your sessions')}</h2></div><span className="count-badge">{sessions.length}</span></div>{loading?<div className="empty-state"><span className="loader"/>{t('بنجهّز مساحتك…','Loading your workspace…')}</div>:sessions.length===0?<div className="empty-state"><span className="empty-icon"><Flame size={30}/></span><h3>{t('الساحة مستنية أول تحدّي.','Your arena awaits its first challenge.')}</h3><p>{t('جهّز أنشطتك، افتح الجلسة، وسيب الحماس يبدأ.','Prepare your activities, open a session, and let the energy begin.')}</p><button className="btn secondary" onClick={()=>setBuilder('all')}><Plus size={17}/>{t('جهّز أول جلسة','Create your first session')}</button></div>:<div className="session-grid">{sessions.map(s=><button key={s.code} className="session-card" onClick={()=>navigate('host',s.code)}><div className="session-card-top"><span className={'status-pill '+s.status}>{s.status==='lobby'?t('جاهزة للبدء','Ready to launch'):['completed','archived'].includes(s.status)?t('مكتملة','Completed'):Date.now()-new Date(s.created_at).getTime()>864e5?t('لم تُنهَ','Not finished'):t('مباشر الآن','Live now')}</span><ArrowUpRight size={20}/></div><h3>{s.title}</h3><div className="session-card-meta"><span><Users size={15}/>{s.participants}</span>{!Number.isNaN(new Date(s.created_at).getTime())&&<span><Clock size={15}/>{new Date(s.created_at).toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-GB')}</span>}<code>{s.code}</code></div></button>)}</div>}</section>}
 {tab==='library'&&<div className="segment lib-tabs" role="tablist">{[['drafts',t('مسودات','Drafts')],['templates',t('قوالب','Templates')],['catalog',t('الكتالوج المشترك','Shared catalog')],['questions',t('بنك الأسئلة','Question bank')]].map(([id,label])=><button key={id} role="tab" aria-selected={libTab===id} className={libTab===id?'selected':''} onClick={()=>setLibTab(id)}>{label}</button>)}</div>}
 {tab!=='home'&&<WorkspaceTools tab={tab==='library'?libTab:tab} ar={ar} identity={identity} navigate={navigate} onBuild={(source:any)=>{setBuilderSource(source||null);setBuilder('all');}}/>}<footer><span>MTS TRAINING ARENA <b>✦</b> INSPIRE LEARNING. CREATE IMPACT.</span><span>{t('صُنع للحظات التعلّم اللي بتفرق.','Made for learning moments that matter.')}</span></footer></main></div></>:<Session ar={ar} view={view} code={code} navigate={navigate} toggleLanguage={()=>setAr(!ar)}/>}
 {builder!==null&&<Builder ar={ar} owner={identity?.owner} initial={builder} source={builderSource} onClose={()=>{setBuilder(null);setBuilderSource(null);}} onCreated={c=>{setBuilder(null);setBuilderSource(null);navigate('host',c);}} onGoHome={goTrainerHome}/>}
 {practice&&<ArenaSimulator ar={ar} activities={practice} onClose={()=>setPractice(null)} title={t('جرّب النشاط قبل ما تصممه','Try this activity before designing')}/>}
 </div></BrandProvider>;
}
