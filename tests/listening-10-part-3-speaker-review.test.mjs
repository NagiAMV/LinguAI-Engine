import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-10.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-10-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 10 Part 3 separates the lecturer and both students, including the early student comment',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Lecturer','Thank you all for coming'],['Student 1','the moa sound more mysterious now'],['Student 1',"I've got a question about these flightless birds"],['Student 2',"That's impressive"],['Lecturer','there is a possibility for that'],['Student 2','I find it funny'],['Student 1','I know the crested moa'],['Lecturer','relatively bad vision']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,12);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.ok(audit.secondaryPhraseProbes.checks.every(r=>r.speaker===r.chosen));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 10 Part 3 repairs zero and overlapping cues and leaves reading time silent',()=>{
 assert.equal(cues.length,audit.wordClockCount);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [843,870,880,1090,1100,1215])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 for(const phrase of ['at questions','moa were',"And I've",'So what'])assert.ok(cues.some(c=>c[2]===phrase));
 assert.ok(cues.some(([s,e,text])=>s==='1050.02'&&e==='1050.66'&&text==='So what'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,26]'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[27,30]'));
 assert.ok(turns[0].text.startsWith('Now turn to section 3.'));
 assert.ok(turns.at(-1).text.endsWith('to check your answers.'));
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
 assert.ok(!part.passage.includes('transcript-source-note'));
});

test('Test 10 Part 3 corrected species wording preserves all ten evidence links',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],text=turns.map(r=>r.text).join(' ');
 assert.ok(!/\bMoor\b|\bmower\b|horse eagle/.test(text));assert.ok(text.includes("Haast's eagle"));
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const quote of entries[n].quotes)assert.ok(citationOffsets(text,quote),`${n}: ${quote}`);}
 for(const quote of entries[25].quotes)assert.ok(turns.some(r=>r.speaker==='Student 2'&&citationOffsets(r.text,quote)));
 assert.ok(audit.spellingReferences.some(r=>r.url==='https://collections.tepapa.govt.nz/topic/2504'));
});
