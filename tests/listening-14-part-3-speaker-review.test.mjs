import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-14.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-14-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Test 14 Part 3 separates Jane, Mark, Tutor and Narrator with two acoustic comparisons',()=>{
 assert.equal(turns.length,38);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Tutor',"You're exactly right."],['Mark',"Okay, I'm ready"],['Jane','OK, so getting back'],['Mark',"Uh, It's April"],['Jane',"it's May 11th"],['Tutor','May 11th. Write it down.'],['Jane',"Oh boy, I don't know"]])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison]){
  assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));assert.equal(report.checks.length,55);assert.ok(report.checks.every(r=>r.speaker===r.chosen));
 }
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Test 14 Part 3 repairs missing words, overlapping clocks and restores reading gaps',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [770,800,810,950,960,1100])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const phrase of ['Section 3.','at questions',"No, next week's",'6,000','Uh,','what you'])assert.ok(cues.some(c=>c[2]===phrase));
 assert.ok(!part.passage.match(/\(Q\d+\)/));assert.ok(!turns.some(r=>r.text.includes('What do you think will happen')));
 for(const range of ['[21,23]','[24,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.ok(turns.at(-1).text.endsWith('to check your answers.'));assert.equal(part.transcriptEndSeconds,1096.24);
});
test('Test 14 Part 3 retains evidence for every authored explanation',()=>{
 const entries=Object.values(read('src/data/listening-explanations.json')[paper.id]).filter(e=>e.part===3);assert.equal(entries.length,10);
 const plain=turns.map(r=>r.text).join(' ');for(const e of entries)for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
});
