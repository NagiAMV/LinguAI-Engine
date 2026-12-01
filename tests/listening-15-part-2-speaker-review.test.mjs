import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-15.json')).parts[1];
test('Test 15 Part 2 separates narrator, guide and playback prompts throughout the recording',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-15-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]);assert.equal(paragraphs.length,18);
 paragraphs.forEach((p,i)=>assert.deepEqual([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),i===1?['Playback instructions','Narrator','Museum guide']:i===10?['Narrator','Playback instructions','Narrator']:i===16?['Museum guide','Narrator']:[[0,17].includes(i)?'Narrator':'Museum guide'],`paragraph ${i}`));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.textUnchanged,true);
 assert.equal(audit.voiceComparison.checks.length,58);assert.ok(audit.voiceComparison.checks.every(r=>r.chosen===r.speaker));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,8);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.voiceComparison.checks.filter(r=>r.speaker==='Playback instructions').length,2);
});
test('Test 15 Part 2 fixes early Now and That clocks and follows every published spoken token',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-15-part-2.json'));
 const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,904);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),911);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w] of [['481.72','482.58','Now'],['474.98','475.16','Pause the'],['868.50','869.06','That'],['869.06','869.26','is'],['862.48','863.00','me...']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.ok(!cues.some(c=>c[2]==='Now'&&+c[0]<480));assert.equal(cues.filter(c=>c[2]==='at questions').length,2);
 for(const word of ['You will','19th century.','The main','So, if','round.','craftspeople.','programme','old-fashioned','belonged'])assert.ok(cues.some(c=>c[2]===word),word);
 assert.equal(audit.addedClocks.length,25);assert.equal(audit.removedClocksForPhraseMerges.length,6);assert.equal(audit.correctedWordClocks.length,12);
});
