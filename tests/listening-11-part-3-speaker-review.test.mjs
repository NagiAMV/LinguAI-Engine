import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-11.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-11-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 11 Part 3 restores its actual introduction and separates Ron from his tutor',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 assert.ok(turns[0].text.startsWith('Part 3. You will hear a business student called Ron'));
 assert.ok(part.transcriptStartSeconds>765&&part.transcriptStartSeconds<767);
 assert.equal(audit.originalScope.start,.24);
 for(const [speaker,text]of [['Tutor','Thanks Ron'],['Ron','Sounds good.'],['Ron','the Americans actually pioneered the idea'],['Tutor','clearly defined just-in-time'],['Ron','Learning from Toyota'],['Ron','Great.'],['Ron','I never seem to do that.'],['Tutor','your body language'],['Ron','thanks for your help']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.ok(audit.secondaryPhraseProbes.checks.every(r=>r.speaker===r.chosen));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 11 Part 3 removes unspoken answer hints and keeps bounded speech cues clear of reading pauses',()=>{
 const text=turns.map(r=>r.text).join(' ');
 assert.ok(!/g'oya|kirish ta'rifi|darslik|too loosely related|\(2[1-9]:/.test(text));
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [.5,100,750,790,805,990,1000,1151])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 for(const phrase of ['just-in-time','of manufacturers,','at questions','I never'])assert.ok(cues.some(c=>c[2]===phrase));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,24]'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[25,30]'));
 assert.ok(turns.at(-1).text.includes('You now have 30 seconds to check your answers to part three.'));
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
});

test('Test 11 Part 3 all ten explanation citations locate the clean spoken transcript',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],text=turns.map(r=>r.text).join(' ');
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const quote of entries[n].quotes)assert.ok(citationOffsets(text,quote),`${n}: ${quote}`);}
 for(const quote of entries[21].quotes)assert.ok(turns.some(r=>r.speaker==='Ron'&&citationOffsets(r.text,quote)));
 for(const quote of entries[22].quotes)assert.ok(turns.some(r=>r.speaker==='Tutor'&&citationOffsets(r.text,quote)));
});
