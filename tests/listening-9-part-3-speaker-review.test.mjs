import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-9.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-9-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 9 Part 3 assigns the complete conversation to calibrated Tutor and Karen voices',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Tutor','Oh Karen, hi'],['Karen',"I didn't realise you needed them"],['Tutor','references are accurate'],['Karen','what should I focus on'],['Tutor','by the 26th of November'],['Karen','communication skills'],['Karen','psycholinguistics'],['Tutor',"I think you've made sensible choices"]])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.ok(audit.secondaryPhraseProbes.checks.length>0);assert.ok(audit.secondaryPhraseProbes.checks.every(r=>r.speaker===r.chosen));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 9 Part 3 repairs zero and overlapping clocks while keeping reading pauses silent',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [838,865,880,1115,1222])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 for(const phrase of ['I wanted','And do','just slot','Well, the','of section 3.'])assert.ok(cues.some(c=>c[2]===phrase),phrase);
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,27]'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[28,30]'));
 assert.ok(!audit.renderedTurns.some(r=>r.speaker==='Karen'&&r.start>1094.74&&r.end<1098.42));
 assert.ok(turns.at(-1).text.endsWith('to check your answers.'));assert.ok(part.transcriptEndSeconds>1219);
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
 assert.ok(!part.passage.includes('transcript-source-note'));
});

test('Test 9 Part 3 grouped module explanation covers all three choices and all ten questions',()=>{
 const entries=Object.fromEntries(Object.entries(read('src/data/listening-explanations.json')[paper.id]).filter(([key,e])=>e.part===3)),text=turns.map(r=>r.text).join(' ');
 const covered=Object.keys(entries).flatMap(k=>{const n=k.match(/\d+/g).map(Number);return Array.from({length:n.at(-1)-n[0]+1},(_,i)=>n[0]+i)});
 assert.deepEqual(covered,[21,22,23,24,25,26,27,28,29,30]);
 for(const [key,e]of Object.entries(entries))for(const quote of e.quotes)assert.ok(citationOffsets(text,quote),`${key}: ${quote}`);
 const grouped=Object.values(entries).find(e=>e.quotes.length===3);assert.ok(grouped.ru.length>0);
 for(const phrase of ['communication skills','discourse analysis','psycholinguistics'])assert.ok(grouped.quotes.some(q=>q.includes(phrase)),phrase);
 for(const quote of grouped.quotes)assert.ok(turns.some(r=>r.speaker==='Karen'&&citationOffsets(r.text,quote)));
});
