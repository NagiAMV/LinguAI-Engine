import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-13.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-13-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 13 Part 3 retains named roles, calibrated voices and the documented short-greeting ambiguity',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Katy','Hi, Harry.'],['Harry','Katy, hi.'],['Harry','the weather could stop us'],['Katy','put sand in bags'],['Harry','You can leave that to me'],['Harry','Should we do the presentation together'],['Katy','Typical that I get landed'],['Harry',"I don't agree."],['Katy','Then I\'ll deal with the questions at the end']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 const disagreements=audit.voiceComparison.checks.filter(r=>r.speaker!==r.chosen);assert.deepEqual(disagreements.map(r=>r.index),[51]);
 const greeting=disagreements[0];assert.equal(greeting.speaker,'Katy');assert.equal(greeting.chosen,'Narrator');assert.equal(greeting.roleResolution.role,'Katy');assert.equal(greeting.roleResolution.sourceSpeakerLabel,'K');
 const proposal=audit.secondaryPhraseProbes.checks.find(r=>r.index===608);assert.equal(proposal.chosen,'Harry');
 const tail=audit.voiceComparison.checks.find(r=>r.index===886);assert.equal(tail.chosen,'Katy');assert.equal(tail.isolatedComparison.chosen,'Narrator');assert.equal(tail.comparisonMethod,'extended-uninterrupted-same-speaker-context');
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 13 Part 3 restores navigation and closing narration and repairs zero/overlapping clocks',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [728,755,770,980,990,1158])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 for(const phrase of ['I think','Right,','at questions','Oh yes.','Typical',"I don't agree.",'That is'])assert.ok(cues.some(c=>c[2]===phrase));
 assert.ok(turns[0].text.startsWith('Now turn to section 3 on page 6.'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,26]'));assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[27,30]'));
 assert.ok(turns.at(-1).text.endsWith('to check your answers.'));assert.ok(part.transcriptEndSeconds>1155);
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
 assert.ok(!/\bKatie\b/.test(turns.map(r=>r.text).join(' ')));
});

test('Test 13 Part 3 preserves all ten explanation citations',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],text=turns.map(r=>r.text).join(' ');
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const quote of entries[n].quotes)assert.ok(citationOffsets(text,quote),`${n}: ${quote}`);}
});
