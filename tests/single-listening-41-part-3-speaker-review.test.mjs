import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/single-listening-41.json'),part=paper.parts[0],audit=read('docs/listening-speaker-review/single-listening-41-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Single Section 3 Exercise 1 separates Dave and Randhir and uses worksheet name spellings',()=>{
 assert.equal(turns.length,42);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Randhir',"Hello, I'm Randhir Agotra"],['Dave',"I'm Dave Hedley."],['Dave','And work it out for themselves.'],['Randhir',"That's good."],['Dave',"OK, I'll do that."],['Randhir','Thanks.']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.ok(!turns.some(r=>/Randy|Rundia|Hadley/.test(r.text)));assert.ok(part.questions.includes('Randhir')&&part.questions.includes('Dave Hedley'));
 assert.equal(audit.voiceComparison.checks.length,66);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison])assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));
 const disagreements=audit.secondaryVoiceComparison.checks.filter(r=>r.speaker!==r.chosen);assert.deepEqual(disagreements.map(r=>r.index),[355]);assert.equal(disagreements[0].chosen,'Randhir');assert.equal(disagreements[0].roleResolution.role,'Dave');
 for(const probes of Object.values(audit.shortReplyProbes))assert.deepEqual(probes.map(r=>r.chosen),['Dave','Dave','Randhir','Randhir']);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Single Exercise 1 excludes adjacent instructions and recovers zero and near-zero cue clocks',()=>{
 assert.equal(cues.length,803);assert.equal(audit.spokenWordCount,805);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=15.32&&+e<=397.59&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [7,40,55,280,410,428])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const [text,start]of [['Recording 41.',15.32],["Hello, I'm",60.72],['Now',291.02]])assert.ok(cues.some(([s,e,t])=>t===text&&+s===start));
 assert.ok(cues.some(c=>c[2]==='face-to-face'));
 for(const range of ['[21,26]','[27,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.deepEqual(audit.removedCacheIndices,[0,1,2,3,811,812,813,814,815]);assert.ok(turns.at(-1).text.endsWith('to check your answers.'));assert.ok(!part.passage.includes('Transcribed locally'));
});
test('Single Exercise 1 retains explanation wording and aligns all ten evidence location hints',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id];assert.equal(audit.explanationCorrections.length,10);
 assert.equal(hash(JSON.stringify(Object.entries(entries).map(([n,{location,...rest}])=>[n,rest]))),audit.explanationWordingSha256);
 const plain=turns.map(r=>r.text).join(' ');for(const e of Object.values(entries))for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
 for(const correction of audit.explanationCorrections){const e=entries[correction.question];assert.deepEqual(e.location,correction.to);assert.equal(e.location.en,e.location.ru);assert.ok(correction.wordCueRange.end>correction.wordCueRange.start);assert.equal(e.audioVerified,false);}
});
