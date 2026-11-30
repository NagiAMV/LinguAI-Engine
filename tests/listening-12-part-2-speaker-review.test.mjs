import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-12.json')).parts[1];
test('Test 12 Part 2 removes automatic switches inside guide and narrator speech',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-12-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]).filter(p=>!p.includes('transcript-source-note'));assert.equal(paragraphs.length,53);
 paragraphs.forEach((p,i)=>assert.deepEqual([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),[[1,2,3,28,52,53].includes(i+1)?'Narrator':'Museum guide'],`paragraph ${i+1}`));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.textUnchanged,true);assert.equal(audit.annotationsUnchanged,true);
 assert.equal(audit.voiceComparison.checks.length,53);assert.equal(audit.tailVoiceComparison.length,2);
 for(const r of [...audit.voiceComparison.checks,...audit.tailVoiceComparison])assert.equal(r.chosen,r.speaker);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
});
test('Test 12 Part 2 recovers untimed opening and closing announcements and positive phrase clocks',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-12-part-2.json'));
 const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,741);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),745);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][0])));
 for(const word of ['museum.','First','11-15','11-15.','All together,','modelled','Gallery','100','The collection','trainsets','centimeters.','airplane','triangular,','favourite','savoury','hands-on','colours','museum','End','answers.'])assert.ok(cues.some(c=>c[2]===word),word);
 assert.equal(cues.filter(c=>c[2]==='at questions').length,2);
 assert.deepEqual(cues.at(-1),['856.74','857.10','answers.']);
 assert.deepEqual(audit.alignmentLimitations,[{index:0,text:'Enter'},{index:1,text:'into'}]);
 assert.equal(audit.addedClocks.length,57);assert.equal(audit.removedClocksForPhraseMerges.length,2);assert.equal(audit.correctedWordClocks.length,3);
});
