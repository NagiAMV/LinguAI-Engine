import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-4.json')).parts[2];
const turns=part=>[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong>[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:m[2].replace(/<[^>]*>/g,'')}));

test('Test 4 Part 3 keeps exchanges intact around the foundation and the science/art conclusion',()=>{
 const part=read(),rows=turns(part),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-4-part-3.json'));
 assert.equal(rows.length,66);
 for(const [i,speaker,prefix]of [[4,'Josh','Yeah. Now we need'],[19,'Emily','Why?'],[21,'Emily','Come on, Josh,'],[22,'Josh',"No, you're right."],[23,'Emily',"Well, that's true"],[24,'Josh','Hmm, The International Foundation for Art Research got involved.'],[25,'Emily','And what was their verdict?'],[26,'Josh','Well, they saw'],[27,'Emily','You mean the way Pollock'],[28,'Josh','Yeah and they noted'],[29,'Emily','Why is that?'],[36,'Josh',"That's true. Well, maybe we need a combination."],[37,'Emily',"I think you're right."],[44,'Emily','How?'],[58,'Emily','And what did that show?'],[65,'Narrator','That is the end of section 3.']]){assert.equal(rows[i].speaker,speaker);assert.ok(rows[i].text.startsWith(prefix),`turn ${i}`);}
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.voiceComparison.checks.length,81);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.shortReplyComparison.model,'wespeaker-en-short-reply-check');assert.equal(audit.shortReplyComparison.checks.length,9);assert.ok(audit.shortReplyComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.fullRecordingVerified,false);
});

test('Test 4 Part 3 restores the full closing announcement and leaves uncertain filler words untimed',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-4-part-3.json'));
 const pattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(pattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,985);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),990);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['1008.81','1009.51','OK,'],['1071.26','1071.83','Why?'],['1099.51','1100.54',"Well, that's"],['1125.62','1126.06','Why is'],['1246.19','1246.99','Seracini'],['1314.84','1315.22','Seracini'],['1381.82','1382.46','gamma-ray'],['1397.84','1398.14','That'],['1402.68','1403.00','answers.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.equal(cues.filter(c=>+c[0]>=1397).length,17);
 const untimed=part.passage.replace(/<strong>[^<]*<\/strong>/g,'').replace(pattern,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();assert.equal(untimed,'Hmm, But');
 assert.deepEqual(audit.untimedSourceWords.map(w=>w.sourceIndex),[332,965]);
 for(const time of [970,1205,1410])assert.ok(!cues.some(([s,e])=>time>=+s&&time<+e));
});

test('Test 4 Part 3 evidence links match the transcript and explain who proposes the combination',()=>{
 const part=read(),text=turns(part).map(t=>t.text).join(' ').toLowerCase();
 const explanations=JSON.parse(fs.readFileSync('src/data/listening-explanations.json'))['practice-listening-4'];
 for(let n=21;n<=30;n++){assert.equal(explanations[n].part,3);for(const quote of explanations[n].quotes)assert.ok(text.includes(quote.toLowerCase()),`Question ${n}: ${quote}`);}
 assert.ok(explanations[24].en.includes('Josh proposes'));assert.ok(explanations[24].en.includes('Emily agrees'));
 assert.ok(explanations[22].quotes.some(q=>q.includes("artist's studio")));
});
