import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-16.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-16-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Test 16 Part 3 separates Mona and Ted and retains the navigation-role exception honestly',()=>{
 assert.equal(turns.length,33);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Mona',"Ted, you've looked"],['Ted','Hey, Mona.'],['Mona',"I've covered different areas"],['Ted','the topic is too broad'],['Mona','What are they for?'],['Ted','No problem, Mona.']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison]){
  assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));assert.equal(report.checks.length,54);
  const mismatches=report.checks.filter(r=>r.speaker!==r.chosen);assert.deepEqual(mismatches.map(r=>r.index),[64]);assert.equal(mismatches[0].chosen,'Mona');assert.equal(mismatches[0].roleResolution.role,'Narrator');
 }
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Test 16 Part 3 excludes neighbouring sections and untimes reading pauses',()=>{
 assert.equal(cues.length,769);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=694.41&&+e<=1032.32&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [680,720,740,900,910,1035,1040])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const phrase of ['at questions','of section 3.','Mona.'])assert.ok(cues.some(c=>c[2]===phrase));
 for(const range of ['[21,26]','[27,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.ok(!part.passage.includes('transcript-source-note'));assert.ok(turns.at(-1).text.endsWith('to check your answers.'));
 assert.equal(audit.publishedCacheIndices.start,64);assert.equal(audit.publishedCacheIndices.endExclusive,837);
});
test('Test 16 Part 3 corrects explanation 22 without changing its answer or evidence',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id],partEntries=Object.values(entries).filter(e=>e.part===3);assert.equal(partEntries.length,10);
 const plain=turns.map(r=>r.text).join(' ');for(const e of partEntries)for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
 const correction=audit.explanationCorrections[0];assert.equal(correction.question,22);assert.deepEqual(entries['22'],correction.to);assert.deepEqual(correction.from.quotes,correction.to.quotes);
 assert.ok(entries['22'].en.includes('covers several areas'));assert.ok(entries['22'].ru.includes('охватывает несколько областей'));assert.ok(!entries['22'].ru.includes('сузила'));
});
