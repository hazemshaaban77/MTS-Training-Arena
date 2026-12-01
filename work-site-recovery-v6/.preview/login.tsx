import {createRoot} from 'react-dom/client';
import '../app/globals.css';
import Login from '../components/arena/Login';
import {BrandProvider} from '../components/arena/Brand';
const q=new URLSearchParams(location.search);
const ar=q.get('lang')!=='en';
createRoot(document.getElementById('r')!).render(<BrandProvider><Login ar={ar} toggleLanguage={()=>{}} identity={null} loading={false} onEnter={()=>{}} onJoin={()=>{}} onSignIn={async()=>{}} onSignOut={async()=>{}} onRetryAuth={async()=>{}} authError=""/></BrandProvider>);
