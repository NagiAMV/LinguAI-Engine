import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=()=>JSON.parse(fs.readFileSync('public/practice/practice-listening-3.json')).parts[2];
const turns=part=>[...part.passage.matchAll(/<p data-speaker="([^"]+)"><strong>[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:m[2].replace(/<[^>]*>/g,'')}));

test('Test 3 Part 3 corrects early reversed roles and separates the brief interjections',()=>{
 const part=read(),rows=turns(part),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-3-part-3.json'));
 assert.equal(rows.length,37);
 for(const [i,speaker,prefix]of [[1,'Professor Anderson','Come in, Rangi.'],[2,'Rangi','Thank you, Professor Anderson.'],[3,'Professor Anderson',"I've been meaning to contact you"],[4,'Rangi','Where have you been?'],[5,'Professor Anderson','Conferences in Massachusetts'],[6,'Rangi','For physics?'],[7,'Professor Anderson','Yes.'],[8,'Rangi',"Great. I'm looking forward"],[9,'Professor Anderson',"I imagine that won't be so far away"],[15,'Professor Anderson','Oh?'],[19,'Professor Anderson','What?'],[32,'Rangi','Thanks.']]){assert.equal(rows[i].speaker,speaker);assert.ok(rows[i].text.startsWith(prefix),`turn ${i}`);}
 assert.equal(hash(fs.readFileSync('public'+part.audioUrls[0])),audit.audioSha256);
 assert.equal(audit.voiceComparison.checks.length,51);assert.ok(audit.voiceComparison.checks.every(r=>r.speaker===r.chosen));
 assert.equal(audit.voiceComparison.leaveOneOutControls.length,9);assert.ok(audit.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));
 assert.equal(audit.shortReplyComparison.checks.length,3);assert.ok(audit.shortReplyComparison.checks.every(r=>r.speaker===r.chosen));
});

test('Test 3 Part 3 restores the degree sentence in its actual later reply and removes unsupported paraphrases',()=>{
 const part=read(),rows=turns(part),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-3-part-3.json'));
 assert.ok(!rows[24].text.includes('degree earlier'));
 assert.ok(rows[26].text.includes('Without doing the arts courses, I could finish my science degree earlier.'));
 assert.equal(rows[21].text,"That'd be right. This faculty is disorganised.");
 assert.ok(rows[27].text.endsWith('lecturers are dubious.'));
 assert.ok(!rows[28].text.includes('disappointing'));assert.ok(rows[29].text.startsWith('It is disappointing to give that up.'));
 assert.ok(rows[36].text.includes('Hegel or Leibniz.'));assert.ok(!rows[36].text.includes('any more'));assert.ok(!rows[36].text.includes('instead.'));
 assert.equal(audit.humanAuditoryReview,false);assert.equal(audit.fullRecordingVerified,false);assert.equal(audit.textUnchanged,false);
 assert.ok(audit.extraIndependentRecognition[0].words.some(w=>w.word==='earlier,'));
});

test('Test 3 Part 3 clocks belong only to speech and never jump from Come into reading instructions',()=>{
 const part=read(),audit=JSON.parse(fs.readFileSync('docs/listening-speaker-review/practice-listening-3-part-3.json'));
 const pattern=/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g;
 const cues=[...part.passage.matchAll(pattern)].map(m=>[m[1],m[2],m[3]]);
 assert.equal(cues.length,645);assert.equal(hash(JSON.stringify(cues)),audit.wordClocksSha256);
 assert.equal(cues.reduce((n,c)=>n+c[2].trim().split(/\s+/).length,0),646);
 assert.ok(cues.every(([s,e],i)=>+s>=part.transcriptStartSeconds&&+e>+s&&+e<=part.transcriptEndSeconds&&(!i||+s>=+cues[i-1][1])));
 for(const [s,e,w]of [['826.78','827.01','You will'],['866.22','866.74','Come'],['947.58','948.06','What?'],['1103.71','1104.09','Thanks.']])assert.ok(cues.some(c=>c[0]===s&&c[1]===e&&c[2]===w),w);
 assert.ok(!cues.some(c=>c[2].endsWith(':')));
 assert.equal(part.passage.replace(/<strong>[^<]*<\/strong>/g,'').replace(pattern,'').replace(/<[^>]*>/g,'').replace(/\s+/g,''),'');
 for(const t of [835.99,1001,1130])assert.ok(!cues.some(([s,e])=>t>=+s&&t<+e),`No speech cue in gap at ${t}`);
});

test('Test 3 Part 3 explanation citations all exist in the corrected transcript',()=>{
 const part=read(),text=turns(part).map(t=>t.text).join(' ').toLowerCase();
 const explanations=JSON.parse(fs.readFileSync('src/data/listening-explanations.json'))['practice-listening-3'];
 for(let number=21;number<=30;number++){assert.equal(explanations[number].part,3);for(const quote of explanations[number].quotes)assert.ok(text.includes(quote.toLowerCase()),`Question ${number}: ${quote}`);}
 assert.ok(explanations[21].en.startsWith('A — physics conferences. Professor Anderson'));
 assert.ok(explanations[24].en.includes('faculty is disorganised'));
 assert.ok(part.questions.includes('is disorganised in its administration'));
 assert.ok(part.questions.includes('a part-time job in her lab.'));
});
