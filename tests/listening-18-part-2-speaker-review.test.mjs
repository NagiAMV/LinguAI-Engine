import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-18.json')).parts[1];

test('Test 18 Part 2 separates Mary and narrator inside three mixed paragraphs',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-18-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]).filter(p=>!p.includes('class="transcript-source-note"'));
 assert.equal(paragraphs.length,13);
 paragraphs.forEach((p,i)=>assert.deepEqual([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),[0,5].includes(i)?['Narrator','Mary Linden']:i===12?['Mary Linden','Narrator']:['Mary Linden'],`paragraph ${i}`));
 assert.equal(part.audioUrls[0],'/practice/assets/listening-18-part-2.mp3');assert.equal(part.transcriptStartSeconds,0);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.textUnchanged,true);assert.equal(audit.humanAuditoryReview,false);
 assert.equal(audit.voiceComparison.checks.length,48);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,6);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
});

test('Test 18 Part 2 follows all source words on the section recording timeline',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-18-part-2.json'));
 const cuePattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(cuePattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,892);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),895);assert.equal(part.transcriptWordTiming.matchedWords,895);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w] of [['4.09','4.29','You will'],['13.55','14.21','at questions'],['49.00','49.74','multi-purpose'],['157.91','158.51','at questions'],['263.90','264.73','state-of-the-art'],['371.18','371.41','That']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 for(const t of [30,180,370.5,379])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`No highlight in gap at ${t}`);
 assert.equal(audit.addedClocks.length,5);assert.equal(audit.correctedWordClocks.length,1);assert.equal(audit.removedClocksForPhraseMerges.length,4);
});
