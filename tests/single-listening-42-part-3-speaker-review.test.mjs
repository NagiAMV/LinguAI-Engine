import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(x).digest('hex');
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const paper=read('public/practice/single-listening-42.json'),part=paper.parts[0],audit=read('docs/listening-speaker-review/single-listening-42-part-3.json');
const turns=[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=[...part.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
test('Single Section 3 Exercise 2 separates George and Martina, including assessment and farewell replies',()=>{
 assert.equal(turns.length,39);assert.deepEqual(turns,audit.renderedTurns.map(({speaker,text})=>({speaker,text})));
 for(const [speaker,text]of [['Martina',"Hi George, how's it going?"],['George','Hi Martina,'],['Martina','My favourite subject was history'],['George','mechanical engineering'],['Martina',"Perhaps they're working hard."],['George',"I'm really dreading the first assessment."],['Martina','at the end of next month'],['George','Uh, I have to dash now.'],['Martina','Bye!']])assert.ok(turns.some(r=>r.speaker===speaker&&r.text.includes(text)),`${speaker}: ${text}`);
 assert.equal(audit.voiceComparison.checks.length,68);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 for(const report of [audit.voiceComparison,audit.secondaryVoiceComparison])assert.ok(report.leaveOneOutControls.every(r=>r.label===r.chosen));
 const disagreements=audit.secondaryVoiceComparison.checks.filter(r=>r.speaker!==r.chosen);assert.deepEqual(disagreements.map(r=>r.index),[110,475]);for(const r of disagreements){assert.equal(r.chosen,'Narrator');assert.equal(r.roleResolution.role,'George');}
 const tail=audit.secondaryVoiceComparison.checks.find(r=>r.index===655);assert.equal(tail.isolatedComparison.chosen,'Narrator');assert.equal(tail.chosen,'George');
 for(const probes of Object.values(audit.shortReplyProbes))assert.deepEqual(probes.map(r=>r.chosen),['Martina','Martina','George','Martina','Martina','George','George','Martina']);
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);assert.equal(hash(part.questions),audit.questionsSha256);assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.wordingVerified,false);
});
test('Single Exercise 2 repairs overlapping and zero clocks and excludes adjacent recording instructions',()=>{
 assert.equal(cues.length,852);assert.equal(audit.spokenWordCount,858);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.ok(cues.every(([s,e],i)=>+e>+s&&+s>=15.3&&+e<=420.61&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e]of cues){let covered=+s;for(const r of audit.voiceComparison.checks)if(r.start<=covered+.005&&r.end>covered)covered=r.end;assert.ok(covered>=+e-.005,`Uncovered cue ${s}`);}
 for(const t of [6,35,50,250,440,451])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e));
 for(const phrase of ['Recording 45.',"Well... It's",'of lectures,','I thought','Uh, I have'])assert.ok(cues.some(c=>c[2]===phrase));
 for(const [word,start]of [['Are',131.36],['I',159.44]])assert.ok(cues.some(([s,e,t])=>t===word&&+s===start));
 for(const range of ['[21,26]','[27,30]'])assert.ok(turns.some(r=>JSON.stringify(transcriptQuestionRange(r.text))===range));
 assert.deepEqual(audit.removedCacheIndices,[0,1,2,3,861,862,863,864,865]);assert.ok(turns.at(-1).text.endsWith('to check your answers.'));assert.ok(!part.passage.includes('Transcribed locally'));
});
test('Single Exercise 2 retains both History/English explanations and aligns every location hint',()=>{
 const entries=read('src/data/listening-explanations.json')[paper.id];assert.equal(audit.explanationCorrections.length,10);
 assert.equal(hash(JSON.stringify(Object.entries(entries).map(([n,{location,...rest}])=>[n,rest]))),audit.explanationWordingSha256);
 const plain=turns.map(r=>r.text).join(' ');for(const e of Object.values(entries))for(const q of e.quotes)assert.ok(citationOffsets(plain,q),q);
 assert.ok(entries['21'].en.includes('History'));assert.ok(entries['22'].en.includes('English'));
 assert.deepEqual(paper.nativeAnswerGroups,[{target:'single_listening_42_21',sources:['single_listening_42_21','single_listening_42_22']}]);
 for(const correction of audit.explanationCorrections){const e=entries[correction.question];assert.deepEqual(e.location,correction.to);assert.equal(e.location.en,e.location.ru);assert.ok(correction.wordCueRange.end>correction.wordCueRange.start);assert.equal(e.audioVerified,false);}
});
