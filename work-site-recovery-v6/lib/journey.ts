/** The server flattens every question of a multi-question activity into its own round.
 * For people we count ACTIVITIES (groups) and show the question number inside the activity. */
export function journeyInfo(queue:any[]|undefined,current:number){
 const q=Array.isArray(queue)?queue:[];
 const key=(x:any,i:number)=>Number.isInteger(x?.group)?x.group:'i'+i;
 const groups:any[]=[];q.forEach((x,i)=>{const k=key(x,i);if(!groups.includes(k))groups.push(k);});
 const cur=q[current],ck=cur?key(cur,current):null;
 const members=q.map((x,i)=>({x,i,k:key(x,i)}));
 const inGroup=ck===null?[]:members.filter(m=>m.k===ck);
 return {total:groups.length,index:ck===null?0:groups.indexOf(ck)+1,steps:inGroup.length,step:inGroup.findIndex(m=>m.i===current)+1,groups,key,members};
}
