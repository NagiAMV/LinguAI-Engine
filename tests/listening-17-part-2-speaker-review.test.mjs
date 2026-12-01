import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-17.json')).parts[1];

test('Test 17 Part 2 confirms narrator and John throughout the published speech',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-17-part-2.json'));
 assert.deepEqual([...part.passage.matchAll(/<p data-speaker="([^"]+)">/g)].map(m=>m[1]),['Narrator',...Array(10).fill('John')]);
 assert.deepEqual([...part.passage.matchAll(/<strong>([^<]+)<\/strong>/g)].map(m=>m[1]),['Narrator:',...Array(10).fill('John:')]);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.textUnchanged,true);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.fullRecordingVerified,false);
 assert.equal(audit.voiceComparison.checks.length,44);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,5);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
});

test('Test 17 Part 2 follows words around dashes separately and clears pauses',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-17-part-2.json'));
 const cuePattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(cuePattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,714);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 assert.equal(part.passage.replace(cuePattern,'').replace(/<strong>[^<]*<\/strong>/g,'').replace(/<[^>]*>/g,'').replace(/[\s—]/g,''),'','Only labels, whitespace and original dashes may be untimed');
 assert.equal(part.transcriptWordTiming.matchedWords,716);
 for(const [s,e,w] of [['517.90','518.32','all'],['518.98','519.22','washing'],['539.68','539.84','So'],['540.32','540.84',"today's"],['580.50','581.31','kitchen assistants'],['734.96','735.70','Okay,'],['738.25','738.72','workshops'],['739.48','739.63','they will'],['809.04','809.40','Aid']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 for(const t of [518.6,563.9,645.9,735.9,739.2,807.5])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`No highlight across pause at ${t}`);
 assert.equal(audit.addedClocks.length,29);assert.equal(audit.correctedWordClocks.length,2);assert.equal(audit.removedClocksForPhraseMerges.length,1);
});
