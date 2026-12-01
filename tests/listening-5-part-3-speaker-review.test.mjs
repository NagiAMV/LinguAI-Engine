import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-5.json')).parts[2];
const turns=p=>[...p.passage.matchAll(/<p data-speaker="([^"]+)"><strong>[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:m[2].replace(/<[^>]*>/g,'')}));

test('Test 5 Part 3 separates Paul questions, tutor responses and narrator instructions',()=>{
 const part=read(),rows=turns(part),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-5-part-3.json'));
 assert.equal(rows.length,33);
 for(const [i,speaker,prefix]of [[2,'Tutor','Good morning.'],[3,'Paul','Yes. I spoke'],[4,'Tutor','Yes. Have a seat.'],[7,'Paul','Well, first of all,'],[8,'Tutor','Yes. You can combine'],[11,'Paul','Right.'],[13,'Paul','Is that… how is'],[14,'Tutor','We refer to'],[16,'Tutor','To some extent,'],[17,'Paul','I think so.'],[18,'Tutor',"No, it's all based on coursework."],[19,'Narrator','Before you hear'],[21,'Tutor','Okay. And the second module'],[24,'Paul','It sounds a bit scary.'],[26,'Paul','Okay.'],[27,'Tutor','And then the title'],[28,'Paul','What about the learning method'],[29,'Tutor',"Oh, it's half lab work"],[30,'Paul','Yes, I know someone'],[31,'Narrator','That is the end'],[32,'Narrator','Now turn to section 4']]){assert.equal(rows[i].speaker,speaker);assert.ok(rows[i].text.startsWith(prefix),`turn ${i}`);}
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.voiceComparison.checks.length,45);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.spokenLexicalSequenceConserved,true);
});

test('Test 5 Part 3 removes the early Now and Good clocks and uses positive phrase timing for uncertain boundaries',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-5-part-3.json'));
 const pattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(pattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,584);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].split(/\s+/).length,0),592);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['886.36','886.86','5.'],['906.90','907.36','Now'],['914.38','914.86','Good'],['953.22','953.94','Okay, fine.'],['968.97','969.79','artifacts'],['977.02','979.21','Is that… how is'],['1032.58','1033.12','Before'],['1108.25','1108.85','Dr. Thompson'],['1140.17','1140.49','That will']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 for(const t of [887,912,1050,1160])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`No cue in reading pause at ${t}`);
 assert.equal(part.passage.replace(/<strong>[^<]*<\/strong>/g,'').replace(pattern,'').replace(/<[^>]*>/g,'').replace(/\s+/g,''),'');
 assert.equal(audit.correctedExistingClocks.length,14);assert.equal(part.transcriptSpeakerProvenance.partWindowEstimated,false);
});

test('Test 5 Part 3 explanation links match course-title punctuation and do not invent an undecided location',()=>{
 const part=read(),text=turns(part).map(t=>t.text).join(' ').toLowerCase();
 const entries=JSON.parse(fs.readFileSync('src/data/listening-explanations.json'))['practice-listening-5'];
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const q of entries[n].quotes)assert.ok(text.includes(q.toLowerCase()),`Question ${n}: ${q}`);}
 assert.ok(text.includes('object matters'));assert.ok(text.includes('towns and cities'));assert.ok(text.includes('method and science'));
 assert.ok(entries[27].quotes[0].includes("module's"));assert.ok(!entries[30].en.includes('decided'));
});
