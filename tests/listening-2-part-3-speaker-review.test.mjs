import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-2.json')).parts[2];

test('Test 2 Part 3 verifies Hannah, Martin and narrator including short replies',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-2-part-3.json'));
 const roles=[...part.passage.matchAll(/<p data-speaker="([^"]+)">/g)].map(m=>m[1]);
 assert.equal(roles.length,37);roles.forEach((role,i)=>assert.equal(role,[0,13,36].includes(i)?'Narrator':i<13?(i%2?'Hannah':'Martin'):(i%2?'Martin':'Hannah'),`paragraph ${i}`));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.fullRecordingVerified,false);
 assert.equal(audit.voiceComparison.checks.length,59);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.ok(audit.independentRecognition[0].words.some(w=>w.word==='abilities'));
});

test('Test 2 Part 3 removes Part 4 clock leakage and follows the corrected words',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-2-part-3.json'));
 const cuePattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(cuePattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,794);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(part.transcriptStartSeconds,775.9);assert.equal(part.transcriptEndSeconds,1178.58);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),797);
 assert.equal(part.passage.replace(/<strong>[^<]*<\/strong>/g,'').replace(cuePattern,'').replace(/<[^>]*>/g,'').replace(/[\s-]/g,''),'');
 for(const [s,e,w]of [['775.90','777.38','Part three.'],['859.19','859.35','What'],['868.19','868.99','Exactly.'],['919.86','920.54','at questions'],['978.00','978.20','We'],['1041.69','1043.03','Definitely, and'],['1072.81','1073.23','abilities'],['1178.41','1178.58','answers.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.ok(!part.passage.includes('1590.'));assert.ok(!part.passage.includes('to part.'));
 assert.equal(audit.oldScope.end,1590.96);assert.equal(audit.wordingCorrections.length,2);
 assert.equal(audit.addedClocks.length,12);assert.equal(audit.correctedWordClocks.length,2);
 assert.equal(audit.removedClocksForPhraseMerges.length,2);assert.equal(audit.removedForeignClocks.length,2);
});
