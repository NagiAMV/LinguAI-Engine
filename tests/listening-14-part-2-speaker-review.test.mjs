import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-14.json')).parts[1];
test('Test 14 Part 2 assigns Geoffrey introduction and Carlos lecture using windows throughout each paragraph',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-14-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]);assert.equal(paragraphs.length,14);
 paragraphs.forEach((p,i)=>assert.deepEqual([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),[i===0?'Geoffrey':'Carlos']));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.textUnchanged,true);
 assert.equal(audit.voiceComparison.checks.length,39);assert.equal(audit.voiceComparison.prefixExtensions.length,4);
 assert.ok(audit.voiceComparison.checks.every(r=>r.chosen===r.speaker));assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.voiceComparison.checks.at(-1).chosen,'Carlos');
});
test('Test 14 Part 2 times all spoken tokens including expanded contractions while retaining untimed annotations',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-14-part-2.json'));
 const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,761);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),782);
 assert.ok(cues.every(([s,e,w],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])&&!/\(Q\d+\)/.test(w)));
 assert.equal((part.passage.match(/\(Q\d+\)/g)||[]).length,10);
 for(const word of ['Geoffrey','Geoffrey.','for all of','I would','I have','We would','you have','they are','It is','you are','smart phone','10 p.m.','there is','that is','it is','We find','you will','nonstudents','a','Alright.'])assert.ok(cues.some(c=>c[2]===word),word);
 assert.ok(cues.some(c=>c[2]==='Does'&&c[0]==='446.26'&&c[1]==='446.34'));
 assert.ok(cues.some(c=>c[2]==='a'&&c[0]==='730.52'&&c[1]==='730.54'));
 assert.ok(cues.some(c=>c[2]==='Alright.'&&c[0]==='731.82'&&c[1]==='732.22'));
 assert.equal(audit.addedClocks.length,39);assert.equal(audit.removedClocksForPhraseMerges.length,1);assert.equal(audit.correctedWordClocks.length,2);
});
