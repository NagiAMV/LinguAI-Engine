import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const summary=read('docs/listening-speaker-review/section-2-single-exercises.json');
const explanations=read('src/data/listening-explanations.json');
const turns=p=>[...p.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=p=>[...p.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
for(let n=21;n<=40;n++){
 const paper=read(`public/practice/single-listening-${n}.json`),p=paper.parts[0],a=read(`docs/listening-speaker-review/single-listening-${n}-part-2.json`);
 test(`Section 2 Exercise ${n-20} speaker roles have calibrated acoustic coverage`,()=>{
  const rows=turns(p),clocks=cues(p);assert.equal(rows.length,a.publishedTurnCount);assert.deepEqual(rows,a.renderedTurns);
  assert.ok(rows.some(r=>r.speaker==='Narrator'));assert.ok(rows.some(r=>r.speaker!=='Narrator'));assert.equal(rows.at(-1).speaker,'Narrator');
  assert.ok(!/data-speaker="Speaker \d+"/.test(p.passage));assert.ok(!p.passage.includes('transcript-source-note'));
  assert.ok(a.voiceComparison.leaveOneOutControls.length>=6);assert.ok(a.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));assert.ok(a.voiceComparison.checks.every(r=>r.speaker===r.chosen));
  for(const [s,e]of clocks)assert.ok(a.voiceComparison.checks.some(r=>+s>=r.start-.005&&+e<=r.end+.005),`Acoustic window ${s}–${e}`);
  assert.equal(hash(fs.readFileSync('public'+p.audioUrls[0])),a.audioSha256);assert.equal(a.humanAuditoryReview,false);assert.equal(a.wordingVerified,false);
 });
 test(`Section 2 Exercise ${n-20} cue timing is positive and clears silent gaps`,()=>{
  const values=cues(p);assert.equal(values.length,a.wordClockCount);assert.equal(hash(JSON.stringify(values)),a.wordClocksSha256);
  assert.ok(values.every(([s,e],i)=>+e>+s&&+s>=p.transcriptStartSeconds&&+e<=p.transcriptEndSeconds&&(!i||+s>=+values[i-1][1])));
  assert.equal(values.reduce((sum,c)=>sum+c[2].split(/\s+/).length,0),p.transcriptWordTiming.matchedWords);
  assert.equal(p.transcriptWordTiming.totalWords-p.transcriptWordTiming.matchedWords,a.untimedSourceWords.length);
  assert.ok(values.every(([s,e])=>+e-+s<8),'No word clock may cover a reading pause');
  assert.ok(values.some(([s],i)=>i>0&&+s-+values[i-1][1]>15),'Reading pause remains untimed');
  assert.equal(hash(p.questions),a.questionsSha256);assert.equal(hash(JSON.stringify({...paper,parts:undefined})),a.otherMetadataSha256);
  const text=turns(p).map(r=>r.text).join(' ');assert.ok(!/now turn to section 3/i.test(text));
 });
 test(`Section 2 Exercise ${n-20} explanation links find the published passage`,()=>{
  const rows=turns(p),text=rows.map(r=>r.text).join(' '),entries=explanations[paper.id];assert.equal(Object.keys(entries).length,10);
  for(const [question,e]of Object.entries(entries)){assert.equal(e.part,2);assert.ok(e.quotes.length>0);for(const q of e.quotes)assert.ok(citationOffsets(text,q),`${n}/${question}: ${q}`);}
  assert.ok(rows.some(r=>transcriptQuestionRange(r.text)),'Question group announcement retained');
 });
}
test('Section 2 coverage distinguishes the twenty single exercises from the eighteen full-test parts',()=>{
 assert.equal(summary.collection,'single-exercises');assert.equal(summary.reviewedExercises,20);
 assert.deepEqual(summary.exercises.map(r=>r.exercise),Array.from({length:20},(_,i)=>i+1));
 assert.deepEqual(summary.exercises.map(r=>r.test),Array.from({length:20},(_,i)=>`single-listening-${i+21}`));
 assert.equal(summary.exercises.reduce((a,r)=>a+r.untimedWords,0),1);
});
test('Section 2 restores omitted narrator openings and the actual Exercise 5 and 13 endings',()=>{
 for(const n of [22,23]){const p=read(`public/practice/single-listening-${n}.json`).parts[0];assert.ok(turns(p)[0].text.startsWith('You will hear'));}
 const p25=read('public/practice/single-listening-25.json').parts[0],r25=turns(p25);assert.ok(r25.some(r=>r.speaker==='Narrator'&&r.text.startsWith('That is the end of section 2.')));assert.ok(!r25.some(r=>r.text.includes('climbing all the way to the summit')));
 assert.ok(cues(p25).some(([s,e,w])=>s==='18.92'&&e==='19.14'&&w==='You will'));
 const p33=read('public/practice/single-listening-33.json').parts[0];assert.ok(turns(p33).at(-1).text.startsWith('That is the end of section two.'));
});
test('Section 2 identifies Graham continuation and retains raw short-ending comparisons',()=>{
 const p36=read('public/practice/single-listening-36.json').parts[0],r36=turns(p36);assert.ok(r36.some(r=>r.speaker==='Graham'&&r.text.includes('Another area of concern is the overhead power lines')));assert.ok(!r36.some(r=>r.speaker==='Carol'&&r.text.includes('Another area of concern')));
 const a38=read('docs/listening-speaker-review/single-listening-38-part-2.json'),ending=a38.voiceComparison.checks.find(r=>r.index===714);
 assert.equal(ending.isolatedComparison.chosen,'Narrator');assert.equal(ending.chosen,'Club representative');assert.deepEqual(ending.voiceWindow,[334.12,338.06]);assert.ok(a38.secondaryVoiceComparison.checks.every(r=>r.speaker===r.chosen));
});
test('Section 2 short radio and phone replies remain with their actual speakers',()=>{
 const r39=turns(read('public/practice/single-listening-39.json').parts[0]);assert.ok(r39.some(r=>r.speaker==='Radio host'&&r.text.startsWith('So have you finished')));assert.ok(r39.some(r=>r.speaker==='Simon'&&r.text.startsWith('Not at all.')));
 const p40=read('public/practice/single-listening-40.json').parts[0],r40=turns(p40);
 for(const [s,t]of [['Owner','Hello?'],['Laura',"Hi, it's Laura"],['Owner','Oh, right.'],['Laura','It sounds complicated.'],['Laura','OK.'],['Owner','Pillows, yes.'],['Laura','Yes?'],['Owner',"I've left you a local map"],['Laura','Not for the moment, thanks.']])assert.ok(r40.some(r=>r.speaker===s&&r.text.startsWith(t)),`${s}: ${t}`);
 assert.ok(cues(p40).some(([s,e,t])=>s==='328.30'&&e==='331.73'&&t==='Call 7-3-2-2-8-1'));assert.ok(cues(p40).some(c=>c[2]==='quieter day,'));
});
