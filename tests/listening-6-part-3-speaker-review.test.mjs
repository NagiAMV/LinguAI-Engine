import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const paper=JSON.parse(fs.readFileSync('public/practice/practice-listening-6.json'));
const part=paper.parts[2],audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-6-part-3.json'));
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong>[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:m[2].replace(/<[^>]*>/g,'')}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],m[3]]);

test('Test 6 Part 3 separates the first greeting and preserves the three-person handover',()=>{
 assert.equal(turns.length,34);
 for(const [i,s,prefix]of [[0,'Jim','Hello there.'],[1,'Dave','Yes, I do.'],[2,'Jim',"Well, I'm a first year"],[9,'Dave',"Well, what I'll do"],[10,'Jane','Yes, Dave.'],[11,'Dave',"I've got a new student"],[12,'Jane','Yeah, sure. Hi there.'],[13,'Jim','Hi.'],[14,'Jane',"Well, it's a straightforward process."],[15,'Jim','James Smith.'],[16,'Jane','Right, let me do that.'],[23,'Jim','Well, I have done some'],[24,'Jane','Well your course'],[33,'Jim',"I'll have to rearrange work"]]){assert.equal(turns[i].speaker,s);assert.ok(turns[i].text.startsWith(prefix),`Turn ${i}`);}
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.voiceComparison.checks.length,44);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.deepEqual(audit.voiceComparison.checks.filter(r=>r.speaker!==r.chosen).map(r=>r.index),[385]);
 assert.equal(audit.shortReplyAttribution.acousticVerification,'inconclusive');
 assert.equal(audit.shortReplyAttribution.method,'retained-source-label-and-conversation-context');
 assert.equal(audit.humanAuditoryReview,false);
});

test('Test 6 Part 3 times speech rather than printed names and avoids invented boundaries',()=>{
 assert.equal(cues.length,721);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['887.39','887.73','Yes,'],['887.73','888.05','Dave.'],['895.92','896.26','Hi.'],['912.04','913.42','jamessmith2'],['943.24','943.62','Franklin'],['1012.23','1012.67','Computer Sciences'],['1029.86','1030.32','2.00 pm.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.ok(!cues.some(c=>['Jim','Jane','Dave'].includes(c[2])));
 assert.ok(!cues.some(c=>/\(Q\d/.test(c[2])));
 for(const t of [951,960,975])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Reading pause ${t}`);
 assert.deepEqual(audit.untimedSourceWords.map(w=>w.sourceIndex),[99,270,287]);
 assert.equal(part.transcriptWordTiming.matchedWords,729);assert.equal(part.transcriptWordTiming.totalWords,732);
 assert.equal(part.transcriptSpeakerProvenance.partWindowEstimated,false);
});

test('Test 6 Part 3 evidence matches across question annotations and includes the spoken username number',()=>{
 const entries=JSON.parse(fs.readFileSync('src/data/listening-explanations.json'))['practice-listening-6'];
 const text=turns.map(t=>t.text).join(' ');
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const q of entries[n].quotes)assert.ok(citationOffsets(text,q),`Question ${n}: ${q}`);}
 assert.ok(entries[25].quotes.includes('your user name is jamessmith2'));
 assert.ok(text.includes('password. How do I go about that then?'));
 assert.ok(text.includes('because I don\'t have a computer of my own.'));
 assert.ok(text.includes('Intermediate could be too tough.'));
});
