import {buildReviewRows} from '../content/answer-review.mjs';
import {mistakeRows} from '../../lib/mistake-tracker.mjs';
const bundles={};
async function keysFor(id){
 const kind=id.replace(/-\d+$/,'');
 if(!bundles[kind])bundles[kind]=({
  'practice-reading':()=>import('../../data/practice-reading-keys.json'),
  'practice-listening':()=>import('../../data/practice-listening-keys.json'),
  'single-reading':()=>import('../../data/single-passage-reading-keys.json'),
  'single-listening':()=>import('../../data/single-section-listening-keys.json'),
 }[kind])().then(m=>m.default);
 return (await bundles[kind])[id];
}
function questionIndex(test){return test.parts.flatMap((part,partIndex)=>{
 const doc=new DOMParser().parseFromString(part.passage+part.questions,'text/html'),entries=new Map();
 for(const name of part.fieldNames){
  const field=[...doc.querySelectorAll('input[name],select[name]')].find(el=>el.name===name),group=field?.closest('[class$="question-item"]');
  const numbers=[...(group?.querySelectorAll('[class$="question-number"]')||[])].map(el=>el.textContent.trim());
  if(!numbers.length)numbers.push((part.fieldLabels?.[name]||name).replace(/^Question\s*/,''));
  numbers.forEach((number,slot)=>{const id=`${partIndex}:${number}`;if(!entries.has(id))entries.set(id,{id,number,name,slot,partIndex,multiple:field?.type==='checkbox'});});
 }
 return [...entries.values()].sort((a,b)=>Number(a.number)-Number(b.number));
});}
export async function loadMistakeTest(id,signal){
 const [response,key]=await Promise.all([fetch(`/practice/${id}.json`,{signal}),keysFor(id)]);
 if(!response.ok||!key)throw Error('Answer review unavailable');
 return {test:await response.json(),key};
}
export function prepareMistakeAttempt(test,key,session){
 const rows=buildReviewRows(test,questionIndex(test),session.answers,session.flags||[],key);
 return {test,session,rows,mistakes:mistakeRows(test,session,rows)};
}
export async function mistakeExplanations(id){
 const module=id.startsWith('single-reading-')?await import('../../data/single-passage-reading-explanations.json'):id.includes('listening')?await import('../../data/listening-explanations.json'):await import('../../data/practice-reading-explanations.json');
 return module.default[id]||{};
}
