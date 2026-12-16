// Pure demo logic. Minutes relative to scenario 14:00 IST, not device time.
export function route(s,id,{closed=[],peak=false}={}){
 return (s.paths[id]??[]).filter(p=>p.length&&p.every(e=>!closed.includes(e)&&Number.isFinite(s.segments[e]?.[+peak])&&s.segments[e][+peak]>=0))
 .map(path=>({path,minutes:path.reduce((a,e)=>a+s.segments[e][+peak],0)}))
 .sort((a,b)=>a.minutes-b.minutes)[0]??null;
}
export function compare(s,opts={}){
 const order=['supported','verify','mismatch','pending'];
 return Object.entries(s.facilities).map(([id,f])=>{
  const trip=route(s,id,opts),fresh=Number.isFinite(f.age)&&f.age>=0&&f.age<15;
  const missing=s.needs.filter(k=>f[k]===false||f.absent?.includes(k));
  const knownAbsent=s.needs.filter(k=>f.absent?.includes(k));
  const reasons=[];
  let status='supported';
  if(!s.needs.length){status='pending';reasons.push('Assessment pending')}
  else if(knownAbsent.length||fresh&&missing.length){status='mismatch';reasons.push('Missing: '+(fresh?missing:knownAbsent).join(', '))}
  else {
   if(!fresh)reasons.push('Verify report age');
   if(s.needs.some(k=>f[k]!==true))reasons.push('Verify requested resources');
   if(!trip)reasons.push('Route unknown');
   if(reasons.length)status='verify';else reasons.push('Recent report; not a case confirmation');
  }
  return {id,status,reasons,trip};
 }).sort((a,b)=>order.indexOf(a.status)-order.indexOf(b.status)||(a.trip?.minutes??Infinity)-(b.trip?.minutes??Infinity)||a.id.localeCompare(b.id));
}
export function review(reply,ctx){
 if(!reply||reply.requestId!==ctx.requestId)return 'pending';
 if(reply.state!=='ready')return reply.state;
 if(reply.invalidated||reply.revision!==ctx.revision||ctx.conflict||
 ![ctx.now,ctx.eta,reply.start,reply.end].every(Number.isFinite)||
 ctx.now>reply.end||ctx.eta<reply.start||ctx.eta>reply.end)return 'review';
 return 'ready';
}
export function updateReply(reply,ctx){
 const state=review(reply,ctx);
 const first=state==='review'&&!reply.invalidated;
 return {state,reply:first?{...reply,invalidated:true}:reply,emitRecheck:first};
}
