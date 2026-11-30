import {splitResultRows} from '../components/content/answer-review.mjs';
import {cleanErrorTags} from '../components/content/error-tags.mjs';

export const mistakeKey=owner=>`linguai-mistake-work-v1:${owner||'guest'}`;
export function savedMistakeSessions(storage,owner='guest') {
 const prefix=owner==='guest'?'linguai-cd-':`linguai-cd-account:${owner}:`,sessions=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);if(!key?.startsWith(prefix))continue;
  const id=key.slice(prefix.length).replace(/-history$/,'');
  if(!/^(practice|single)-(reading|listening)-\d+$/.test(id))continue;
  try{const raw=JSON.parse(storage.getItem(key));for(const session of key.endsWith('-history')?(Array.isArray(raw)?raw:[]):[raw]){
   if(session?.phase==='submitted'&&Number.isFinite(session.finishedAt)&&session.answers&&typeof session.answers==='object')sessions.push({testId:id,session});
  }}catch{}
 }
 return [...new Map(sessions.map(item=>[`${item.testId}:${item.session.startedAt||item.session.finishedAt}`,item])).values()];
}
export function mistakeRows(test,session,rows) {
 const tags=cleanErrorTags(session.errorTags);
 return splitResultRows(rows).filter(r=>['incorrect','blank'].includes(r.status)).map(row=>({
  id:`${test.id}:${session.startedAt||session.finishedAt}:${row.part}:${row.numbers}`,
  testId:test.id,title:test.title,resource:test.resource,finishedAt:session.finishedAt,
  part:row.part,number:row.numbers,status:row.status,response:row.response,correct:row.display||'',
  tags:tags[`${row.part}:${row.numbers}`]||[],row:row.groupRow||row,
 }));
}
export function readMistakeWork(storage,owner){try{const value=JSON.parse(storage.getItem(mistakeKey(owner))||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}}
export function updateMistakeWork(work,id,patch,now=Date.now()){
 const prior=work[id]||{};return {...work,[id]:{...prior,...patch,note:String(patch.note??prior.note??'').slice(0,2000),updatedAt:now}};
}
export function mistakeWeeks(attempts,now=new Date()){
 const monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 return Array.from({length:6},(_,i)=>{
  const start=new Date(monday);start.setDate(start.getDate()-(5-i)*7);const end=new Date(start);end.setDate(end.getDate()+7);
  const members=attempts.filter(a=>a.session.finishedAt>=+start&&a.session.finishedAt<+end);
  const rows=members.flatMap(a=>splitResultRows(a.rows)).filter(r=>r.status!=='pending');
  const incorrect=rows.filter(r=>r.status==='incorrect').length,blank=rows.filter(r=>r.status==='blank').length;
  return {start:+start,total:rows.length,incorrect,blank,attempts:members.length,rate:rows.length?Math.round(incorrect/rows.length*100):null};
 });
}
