import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-16.json')).parts[1];

test('Test 16 Part 2 separates the office manager from opening, intervening and closing instructions',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-16-part-2.json'));
 const paragraphs=[...part.passage.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(m=>m[0]).filter(p=>!p.includes('class="transcript-source-note"'));
 assert.equal(paragraphs.length,50);
 paragraphs.forEach((p,i)=>assert.deepEqual([...p.matchAll(/data-speaker="([^"]+)"/g)].map(m=>m[1]),i===30?['Office manager','Narrator']:[i<3||i===31||i>=48?'Narrator':'Office manager'],`paragraph ${i}`));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.textUnchanged,true);assert.equal(audit.humanAuditoryReview,false);
 assert.equal(audit.voiceComparison.checks.length,53);assert.ok(audit.voiceComparison.checks.every(r=>r.chosen===r.speaker));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,6);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
});

test('Test 16 Part 2 recovers missing cues without inventing timing for the duplicated let',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-16-part-2.json'));
 const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,748);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),749);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w] of [['339.50','339.90','questions'],['342.24','342.84','3.'],['406.32','406.53','Let'],['493.52','493.84','Okay,'],['518.77','519.81','non-confidential'],['544.89','545.45','at questions'],['609.96','610.64','emphasizes'],['659.68','660.22','2.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.ok(!cues.some(c=>c[2]==='let'));
 assert.equal(audit.alignmentLimitations.length,1);assert.equal(audit.alignmentLimitations[0].index,72);
 assert.equal(audit.addedClocks.length,7);assert.equal(audit.removedClocksForPhraseMerges.length,1);assert.equal(audit.correctedWordClocks.length,3);
});
