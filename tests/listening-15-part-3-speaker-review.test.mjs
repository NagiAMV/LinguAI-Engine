import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-15.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-15-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Test 15 Part 3 separates James and Kate including acknowledgements and the farewell',()=>{
 assert.equal(turns.length,39);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['James',"Kate, I'm really busy"],['Kate','Oh, James'],['James',"It's just a shame"],['Kate',"Yes, that's true."],['James','Anyway, enough about me.'],['Kate','Since Spanish is my first language'],['James','No problem. See you later.']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison]){
  assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));assert.equal(report.checks.length,63);assert.ok(report.checks.every(r=>r.speaker===r.chosen));
 }
 assert.ok(audit.initialVoiceComparison.checks.some(r=>r.index===388&&r.speaker==='Kate'&&r.chosen==='James'));
 assert.ok(!turns.some(r=>r.text.includes("Yes, that's true. Anyway")));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Test 15 Part 3 excludes previous-section speech and repairs zero clocks without filling silences',()=>{
 assert.equal(cues.length,871);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=875.55&&+e<=1263.86&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [864,870,874,900,910,1130,1140,1265])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const phrase of ["Wow, that's",'at questions','sculpture looked','part-time','micro-focus'])assert.ok(cues.some(c=>c[2]===phrase));
 for(const range of ['[21,25]','[26,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.deepEqual(audit.removedCacheIndices,Array.from({length:24},(_,i)=>i));assert.ok(turns.at(-1).text.endsWith('to check your answers.'));
 assert.ok(audit.timingNotes.some(s=>s.includes('omit the negative')));assert.ok(turns.some(r=>r.text.includes("materials aren't provided")));
});
test('Test 15 Part 3 preserves all ten explanation citations',()=>{
 const entries=Object.values(read('src/data/listening-explanations.json')[paper.id]).filter(e=>e.part===3);assert.equal(entries.length,10);
 const plain=turns.map(r=>r.text).join(' ');for(const e of entries)for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
});
