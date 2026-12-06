import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-12.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-12-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 12 Part 3 restores the introduction and Helen greeting with calibrated speaker coverage',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 assert.ok(turns[0].text.startsWith('Now turn to section 3 on page 5. Section 3. You will hear'));
 assert.ok(turns.some(r=>r.speaker==='Tutor'&&r.text==='Come in Helen, how can I help you?'));
 for(const [speaker,text]of [['Helen','the incredible variety of roles'],['Tutor','the flax plant'],['Helen','Where would you start?'],['Tutor','Samoa is the obvious place'],['Tutor','used as a currency'],['Helen','in Tahiti'],['Tutor','The colours are only a decoration'],['Helen','people working in the gardens']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 const disagreements=audit.secondaryPhraseProbes.checks.filter(r=>r.speaker!==r.chosen);assert.deepEqual(disagreements.map(r=>r.index),[676]);assert.equal(disagreements[0].speaker,'Helen');assert.equal(disagreements[0].chosen,'Narrator');assert.ok(disagreements[0].isolatedComparison);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 12 Part 3 clocks leave reading pauses and the following section unhighlighted',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [883,891,920,935,1120,1130,1303,1320])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 for(const phrase of ['Come in','hand-painted','bedcovers,','I know','at questions'])assert.ok(cues.some(c=>c[2]===phrase));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,24]'));assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[25,30]'));
 assert.equal(part.transcriptStartSeconds,884.5);assert.equal(part.transcriptEndSeconds,1291.73);assert.ok(audit.originalScope.end>1302);
 assert.ok(turns.at(-1).text.endsWith('to check your answers.'));
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
 assert.ok(!part.passage.includes('transcript-source-note'));
});

test('Test 12 Part 3 normalized tapa wording retains all ten explanation citations',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],text=turns.map(r=>r.text).join(' ');
 assert.ok(!/\b(tapper|tupper|tuppa|rolls)\b/i.test(text));assert.ok(text.includes('Cook Islands'));assert.ok(text.includes('Siapo robes'));
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const quote of entries[n].quotes)assert.ok(citationOffsets(text,quote),`${n}: ${quote}`);}
 for(const quote of entries[29].quotes)assert.ok(turns.some(r=>r.speaker==='Tutor'&&citationOffsets(r.text,quote)));
});
