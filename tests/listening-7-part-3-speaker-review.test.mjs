import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const paper=JSON.parse(fs.readFileSync('public/practice/practice-listening-7.json')),part=paper.parts[2];
const audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-7-part-3.json'));
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong>[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:m[2].replace(/<[^>]*>/g,'')}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);

test('Test 7 Part 3 corrects the first mixed attribution and restores the missing exchanges and ending',()=>{
 assert.equal(turns.length,29);
 for(const [i,s,prefix]of [[0,'Narrator','Part 3. You will hear two students'],[1,'Narrator','Now listen carefully'],[2,'Peter','Lynne, I just finished'],[3,'Lynne','Hi Peter. When I read'],[4,'Peter',"I think it's about time"],[5,'Lynne','But I would hope'],[6,'Peter',"This shouldn't be a big issue"],[7,'Lynne','Unfortunately,'],[8,'Peter','What a shame.'],[9,'Lynne','Oh, I disagree strongly'],[10,'Peter',"I'm still not sure"],[11,'Lynne',"I can't agree more."],[13,'Lynne','I agree.'],[16,'Lynne','The second part of the article'],[17,'Peter',"Well, I think what he's trying"],[18,'Lynne','Thanks for clarifying'],[19,'Peter',"Well, it's certainly not"],[20,'Lynne',"You're right about that."],[21,'Peter','Professor Smith probably intends'],[22,'Lynne','Yes, not all students'],[23,'Peter','So, why do you think'],[24,'Lynne',"I think it's all about the money."],[25,'Peter','I never thought of it that way.'],[26,'Lynne','Many schools already have limited space'],[27,'Peter','I see. This is profitable'],[28,'Narrator',"That's the end of part three."]]){assert.equal(turns[i].speaker,s);assert.ok(turns[i].text.startsWith(prefix),`Turn ${i}`);}
 assert.ok(turns[3].text.includes('not always the best means for teaching and learning'));
 assert.ok(!turns[3].text.includes('revolutionise'));assert.ok(turns[4].text.includes('revolutionise'));
 assert.equal(audit.voiceComparison.checks.length,51);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(hash(part.questions),audit.questionsSha256);assert.equal(audit.humanAuditoryReview,false);
});

test('Test 7 Part 3 clocks cover the restored speech without crossing reading pauses or leaking into Part 4',()=>{
 assert.equal(cues.length,754);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].split(/\s+/).length,0),757);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['867.26','867.94','Part 3.'],['868.70','868.81','You'],['878.75','879.51','at questions'],['1031.97','1032.24',"That's"],['1041.12','1041.40','Before'],['1171.56','1171.65','I'],['1173.36','1173.57','Many']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 for(const t of [866,882,900,910,1031.7,1050,1060,1171.3,1173.2,1212.8])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`No premature or foreign highlight at ${t}`);
 assert.equal(part.transcriptStartSeconds,867.26);assert.equal(part.transcriptEndSeconds,1210.98);
 assert.equal(part.transcriptWordTiming.matchedWords,757);assert.equal(part.transcriptWordTiming.totalWords,757);
 assert.deepEqual(transcriptQuestionRange(turns[0].text),[21,26]);assert.deepEqual(transcriptQuestionRange(turns[14].text),[27,30]);
 assert.equal(part.passage.replace(/<strong>[^<]*<\/strong>/g,'').replace(/<span data-cue-start="[\d.]+" data-cue-end="[\d.]+">[^<]*<\/span>/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,''),'');
});

test('Test 7 Part 3 evidence quotes match the restored text and Q21 cites the agreeing speaker',()=>{
 const entries=JSON.parse(fs.readFileSync('src/data/listening-explanations.json'))['practice-listening-7'],text=turns.map(t=>t.text).join(' ');
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const q of entries[n].quotes)assert.ok(citationOffsets(text,q),`Question ${n}: ${q}`);}
 assert.equal(entries[21].quotes.length,1);assert.ok(citationOffsets(turns[4].text,entries[21].quotes[0]));
 assert.ok(!citationOffsets(turns[3].text,entries[21].quotes[0]));
 assert.ok(entries[23].quotes[0].includes('suited for some courses'));
 assert.equal(turns[12].text,"That's essential. The point of learning online is to allow those who can't attend courses at fixed time.");
 assert.ok(turns[26].text.includes('the same course resources can be sold to both online and offline students'));
});
