import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-1.json')).parts[2];
function speakerAt(html,time){const stack=[];for(const m of html.matchAll(/<span\b[^>]*>|<\/span>/g)){const tag=m[0];if(tag==='</span>'){stack.pop();continue;}const speaker=tag.match(/data-speaker="([^"]+)"/)?.[1]||stack.at(-1);stack.push(speaker);if(Number(tag.match(/data-cue-start="([^"]+)"/)?.[1])===time)return speaker;}}

test('Test 1 Part 3 distinguishes tutor and both students including replies inside mixed paragraphs',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-1-part-3.json'));
 for(const [time,speaker]of [[835.24,'Narrator'],[903.17,'Tutor'],[920.52,'James'],[923.63,'Anna'],[933.59,'James'],[945.74,'Anna'],[994.07,'James'],[1003.44,'Anna'],[1006.92,'James'],[1019.93,'Anna'],[1030.01,'James'],[1036.55,'Anna'],[1041.88,'James'],[1049.05,'Narrator'],[1088.75,'Anna'],[1097.87,'Anna'],[1106.6,'James'],[1114.93,'James'],[1120.27,'Anna'],[1136.08,'James'],[1156.29,'Anna'],[1160.27,'James'],[1170.23,'Anna'],[1176.21,'James'],[1177.77,'Anna'],[1191.41,'James'],[1193.47,'Anna'],[1200.11,'Narrator']])assert.equal(speakerAt(part.passage,time),speaker,`speaker at ${time}`);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.textUnchanged,true);assert.equal(audit.humanAuditoryReview,false);
 assert.equal(audit.voiceComparison.checks.length,74);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,12);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
});

test('Test 1 Part 3 recovers missing words without timing the duplicated contraction or overlapping Richard',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-1-part-3.json'));
 const cuePattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(cuePattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,805);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),808);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['834.96','835.24','to'],['839.12','840.04','Section'],['1031.20','1031.71','Okay then,'],['1052.91','1053.51','at questions'],['1134.77','1135.22','All right.'],['1135.73','1136.08','Then'],['1200.11','1200.24','That'],['1201.38','1201.92','three.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 const untimed=part.passage.replace(/<p class="transcript-source-note">[\s\S]*?<\/p>/g,'').replace(/<small>[\s\S]*?<\/small>/g,'').replace(cuePattern,'').replace(/<[^>]*>/g,'').replace(/\s+/g,'').trim();
 assert.equal(untimed,"You'll");assert.equal(audit.alignmentLimitations[0].index,14);
 assert.equal(audit.addedClocks.length,21);assert.equal(audit.correctedWordClocks.length,2);assert.equal(audit.removedClocksForPhraseMerges.length,2);
});
