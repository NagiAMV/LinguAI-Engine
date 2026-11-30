import {test} from 'node:test';
import assert from 'node:assert/strict';
import {savedMistakeSessions,mistakeRows,mistakeWeeks,readMistakeWork,mistakeKey,updateMistakeWork} from '../src/lib/mistake-tracker.mjs';
const storage=items=>({length:Object.keys(items).length,key:i=>Object.keys(items)[i],getItem:k=>items[k]});
const submitted=(time,answers={a:'wrong'})=>({phase:'submitted',startedAt:time-10,finishedAt:time,answers});
test('tracker reads only completed local attempts for the selected owner, retaining archives',()=>{
 const a=submitted(100),b=submitted(200);
 const store=storage({'linguai-cd-practice-listening-1':JSON.stringify(b),'linguai-cd-practice-listening-1-history':JSON.stringify([a,b,{phase:'running'}]),'linguai-cd-account:alice:practice-reading-1':JSON.stringify(a),'linguai-cd-account:bob:practice-reading-1':JSON.stringify(b),'linguai-cd-invalid':JSON.stringify(a),'linguai-cd-single-reading-1':'corrupt'});
 assert.equal(savedMistakeSessions(store).length,2);assert.equal(savedMistakeSessions(store,'alice').length,1);assert.equal(savedMistakeSessions(store,'bob')[0].session.finishedAt,200);
});
test('wrong multi-select slots and unanswered questions are tracked individually, with no correct/pending rows',()=>{
 const test={id:'practice-listening-1',resource:'listening',title:'Test 1'},session={...submitted(100),errorTags:{'1:2':['Distractor']}},rows=[{name:'a',part:1,numbers:'1–2',questionNumbers:['1','2'],responseValues:['A','X'],display:'A, B',choices:[{status:'correct'},{status:'incorrect'}],status:'partial'},{name:'b',part:1,numbers:'3',response:'',status:'blank'},{name:'c',part:1,numbers:'4',status:'pending'},{name:'d',part:1,numbers:'5',status:'correct'}];
 const errors=mistakeRows(test,session,rows);assert.deepEqual(errors.map(m=>[m.number,m.status]),[['2','incorrect'],['3','blank']]);assert.deepEqual(errors[0].tags,['Distractor']);assert.equal(errors[0].row,rows[0]);
 assert.notEqual(errors[0].id,mistakeRows(test,{...session,startedAt:95},rows)[0].id);
});
test('work notes and resolved flags survive refresh and updates without resolving later attempts',()=>{
 let work=updateMistakeWork({},'old',{note:'Check spelling',resolved:true},1);work=updateMistakeWork(work,'new',{tags:['Spelling']},2);
 const restored=readMistakeWork(storage({[mistakeKey('guest')]:JSON.stringify(work)}),'guest');assert.equal(restored.old.resolved,true);assert.equal(restored.new.resolved,undefined);
 assert.equal(updateMistakeWork(restored,'old',{resolved:false},3).old.note,'Check spelling');assert.deepEqual(readMistakeWork(storage({[mistakeKey('guest')]:'bad'}),'guest'),{});
});
test('weekly graph normalizes by checked questions and separates skipped answers',()=>{
 const now=new Date(2026,10,30,12),finishedAt=+new Date(2026,10,30,10),rows=[{status:'incorrect'},{status:'blank'},{status:'correct'},{status:'pending'}];
 const weeks=mistakeWeeks([{session:{finishedAt},rows}],now);assert.equal(weeks.length,6);assert.equal(weeks[0].rate,null);assert.equal(weeks.at(-1).total,3);assert.equal(weeks.at(-1).rate,33);assert.equal(weeks.at(-1).blank,1);
});
