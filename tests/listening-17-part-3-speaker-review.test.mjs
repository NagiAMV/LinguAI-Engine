import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-17.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-17-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Test 17 Part 3 fixes the mixed sponsors exchange and retains short replies',()=>{
 assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Sam','Absolutely.'],['Sam','Exactly.'],['Sarah','Finding sponsors took quite some time'],['Sam',"Yes, but we knew that'd be an issue"],['Sarah','useful contacts in industry'],['Sam','Right.']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(turns.some(r=>r.speaker==='Sam'&&r.text==='Exactly.'));
 assert.ok(!turns.some(r=>r.text.includes('Exactly. Finding sponsors')));
 assert.ok(turns.some(r=>r.speaker==='Sarah'&&r.text==='Okay.'));
 assert.ok(turns.some(r=>r.speaker==='Sam'&&r.text.startsWith("Well, first, I'd say")));
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison]){
  assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));assert.ok(report.checks.length>=68);assert.ok(report.checks.every(r=>r.speaker===r.chosen));
 }
 const initial=audit.initialSecondaryVoiceComparison.checks;assert.ok(initial.some(r=>r.index===955&&r.speaker==='Sarah'&&r.chosen==='Sam'));
 for(const model of Object.keys(audit.endingProbes))assert.deepEqual(audit.endingProbes[model].map(r=>r.chosen),['Sam','Sarah']);
 for(const i of [417,578]){const r=audit.voiceComparison.checks.find(r=>r.index===i);assert.equal(r.isolatedComparison.chosen,'Narrator');assert.equal(r.chosen,'Sarah');assert.equal(r.comparisonMethod,'bounded-uninterrupted-same-speaker-context');}
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Test 17 Part 3 restores instructions and repairs zero clocks without spanning reading silences',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=845.36&&+e<=1280.98&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [840,870,900,1135,1145,1283])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const phrase of ['at questions','And our','I was relieved','did though.','Absolutely.','battery-powered'])assert.ok(cues.some(c=>c[2]===phrase));
 for(const range of ['[21,26]','[27,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.ok(turns[0].text.startsWith('Now turn to section three.'));assert.ok(turns.at(-1).text.endsWith('to check your answers.'));
 assert.equal(audit.publishedCacheIndices.start,99);assert.equal(audit.publishedCacheIndices.endExclusive,1026);
 assert.ok(!part.passage.includes('transcript-source-note'));
});
test('Test 17 Part 3 preserves all ten explanation citations',()=>{
 const entries=Object.values(read('src/data/listening-explanations.json')[paper.id]).filter(e=>e.part===3);assert.equal(entries.length,10);
 const plain=turns.map(r=>r.text).join(' ');for(const e of entries)for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
});
