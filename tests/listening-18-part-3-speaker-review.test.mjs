import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/practice-listening-18.json'),part=paper.parts[2],audit=read('docs/listening-speaker-review/practice-listening-18-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Test 18 Part 3 separates Karen and Tutor while preserving narrator-classification limitations',()=>{
 assert.equal(turns.length,29);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Tutor','Oh Karen, hi.'],['Karen','Erm, sure, will do.'],['Tutor','your references are accurate'],['Karen','Yes, fine.'],['Tutor','the chemistry lab'],['Karen','communication skills in the end'],['Karen','Kill two birds with one stone'],['Tutor',"I'm glad you're organized."],['Karen','Okay, thank you. See you then.']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison]){
  assert.equal(report.checks.length,53);assert.ok([...report.acousticFamilyCheck.controls,...report.acousticFamilyCheck.checks].every(r=>r.expected===r.chosen));
  for(const row of report.checks)if(row.speaker!==row.chosen){assert.equal(row.speaker,'Karen');assert.equal(row.chosen,'Narrator');assert.equal(row.roleResolution.role,'Karen');assert.ok(row.scores.Narrator>row.scores.Karen);}
 }
 assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.secondaryVoiceComparison.leaveOneOutControls.filter(r=>r.label!==r.chosen).length,2);
 const end=audit.secondaryVoiceComparison.checks.find(r=>r.index===910);assert.equal(end.chosen,'Narrator');assert.equal(end.roleResolution.role,'Karen');
 assert.ok(audit.acousticSeparation.includes('raw model disagreements preserved'));
 for(const probes of Object.values(audit.shortReplyProbes))assert.ok(probes.every(r=>r.chosen!=='Tutor'));
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);
 assert.equal(hash(JSON.stringify(paper.parts.filter(p=>p.id!==3))),audit.otherPartsSha256);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Test 18 Part 3 uses local recording clocks, repairs zero words and leaves reading pauses untimed',()=>{
 assert.equal(cues.length,933);assert.equal(audit.spokenWordCount,935);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=2.48&&+e<=343.69&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [0,20,35,245,250,350])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const [text,start]of [['okay?',114.18],['Well,',147.46],['Okay,',220.38],['Okay,',332.48]])assert.ok(cues.some(([s,e,t])=>t===text&&+s===start));
 for(const range of ['[21,27]','[28,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.equal(part.audioUrls[0],'/practice/assets/listening-18-part-3.mp3');assert.ok(turns.at(-1).text.endsWith('to check your answers to part three.'));
 assert.ok(!part.passage.includes('transcript-source-note'));assert.ok(!part.passage.includes('Transcribed locally'));assert.deepEqual(audit.removedCacheIndices,[]);
});
test('Test 18 Part 3 preserves all ten explanation citations',()=>{
 const entries=Object.values(read('src/data/listening-explanations.json')[paper.id]).filter(e=>e.part===3);assert.equal(entries.length,10);
 const plain=turns.map(r=>r.text).join(' ');for(const e of entries)for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
});
