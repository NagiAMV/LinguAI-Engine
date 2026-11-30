import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-13.json')).parts[1];
test('Test 13 Part 2 distinguishes narrator from recorded hotel information including both greetings',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-13-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]);assert.equal(paragraphs.length,24);
 paragraphs.forEach((p,i)=>assert.deepEqual([...new Set([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]))],[i===0?'Narrator':'Hotel recording'],`paragraph ${i}`));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.textUnchanged,true);
 assert.equal(audit.voiceComparison.checks.length,24);assert.equal(audit.tailVoiceComparison.length,5);
 for(const r of [...audit.voiceComparison.checks,...audit.tailVoiceComparison])assert.equal(r.chosen,r.speaker);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.voiceComparison.checks.find(r=>r.paragraph===13).chosen,'Hotel recording');
});
test('Test 13 Part 2 restores all spoken-word clocks including previously untimed packages',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-13-part-2.json'));
 const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,394);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 assert.equal(cues.filter(c=>c[2]==='Welcome').length,2);
 for(const word of ['family-owned','Compact','tea-making','open-air','Non-resident','non-residents,','There','2-day,','3-day','5-day.','£75','Very','getaways.','4-course','full-day'])assert.ok(cues.some(c=>c[2]===word),word);
 assert.ok(cues.some(c=>c[2]==='There'&&c[0]==='612.50'));
 assert.ok(cues.some(c=>c[2]==='Welcome'&&c[0]==='620.30'));
 assert.equal(audit.addedClocks.length,111);assert.equal(audit.removedClocksForPhraseMerges.length,0);assert.equal(audit.correctedWordClocks.length,0);
});
