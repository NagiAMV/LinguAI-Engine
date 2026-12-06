import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-8.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-8-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);

test('Test 8 Part 3 separates the mixed dialogue and retains calibrated voice comparisons',()=>{
 assert.equal(turns.length,audit.publishedTurnCount);
 assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Debbie','Hi John.'],['John','Hi Debbie.'],['John',"Let's start with a diagram"],['Debbie',"Well, here's a very simplified diagram"],['Debbie','below ground level in the basement'],['John','What should we talk about next?'],['Debbie','the balcony below the light shelf'],['Debbie','Now, should we mention the findings on staff productivity']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(audit.voiceComparison.leaveOneOutControls.length>=9);
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);
 assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});

test('Test 8 Part 3 restores reading instructions and closing narration with positive bounded cues',()=>{
 assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);assert.equal(cues.length,audit.wordClockCount);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=part.transcriptStartSeconds&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}–${e}`);}
 for(const t of [902,930,945,1110,1120,1130,1264])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`Silent/foreign time ${t}`);
 assert.ok(turns.some(r=>r.speaker==='Narrator'&&r.text.includes('Before you hear the rest of the discussion')));
 assert.ok(turns.at(-1).text.includes('You now have half a minute to check your answers.'));
 assert.ok(part.transcriptEndSeconds>1260);
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[21,26]'));
 assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))==='[27,30]'));
 assert.equal(cues.reduce((s,c)=>s+c[2].split(/\s+/).length,0),part.transcriptWordTiming.matchedWords);
 assert.ok(!part.passage.includes('transcript-source-note'));
});

test('Test 8 Part 3 all ten explanation citations locate the rendered speech',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],text=turns.map(r=>r.text).join(' ');
 for(let n=21;n<=30;n++){assert.equal(entries[n].part,3);for(const quote of entries[n].quotes)assert.ok(citationOffsets(text,quote),`${n}: ${quote}`);}
 assert.ok(entries[25].quotes.some(q=>q.startsWith('Rainwater')));
});
