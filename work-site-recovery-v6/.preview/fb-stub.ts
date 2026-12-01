export function getArenaAuth(){return {} as any}
export function watchTrainer(cb:any){setTimeout(()=>cb({uid:'preview'}),60);return()=>{}}
export async function trainerToken(){return 'preview'}
export async function signInTrainer(){}
export async function signOutTrainer(){}
export function firebaseError(c:string){return c}
