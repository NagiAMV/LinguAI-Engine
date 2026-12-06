import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {citationOffsets} from '../src/components/content/review-evidence.mjs';
import {transcriptQuestionRange} from '../src/components/content/transcript-groups.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const explanations=read('src/data/listening-explanations.json');
const turns=p=>[...p.passage.matchAll(/<p data-speaker="([^"]+)"><strong data-listening-ui="">[^<]*<\/strong> ([\s\S]*?)<\/p>/g)].map(m=>({speaker:m[1],text:decode(m[2].replace(/<[^>]*>/g,''))}));
const cues=p=>[...p.passage.matchAll(/<span data-cue-start="([\d.]+)" data-cue-end="([\d.]+)">([^<]*)<\/span>/g)].map(m=>[m[1],m[2],decode(m[3])]);
for(let n=1;n<=18;n++){
 const paper=read(`public/practice/single-listening-${n}.json`),p=paper.parts[0],a=read(`docs/listening-speaker-review/single-listening-${n}-part-1.json`);
 test(`Section 1 Exercise ${n} speaker roles have calibrated acoustic coverage`,()=>{
  const rows=turns(p),clocks=cues(p);assert.equal(rows.length,a.publishedTurnCount);assert.deepEqual(rows,a.renderedTurns);
  assert.ok(rows.some(r=>r.speaker==='Narrator'));assert.ok(rows.some(r=>r.speaker!=='Narrator'));assert.equal(rows.at(-1).speaker,'Narrator');
  assert.ok(!/data-speaker="Speaker \d+"/.test(p.passage));assert.ok(!p.passage.includes('transcript-source-note'));
  assert.ok(a.voiceComparison.leaveOneOutControls.length>=6);assert.ok(a.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen));assert.ok(a.voiceComparison.checks.every(r=>r.speaker===r.chosen||(n===17&&[133,197].includes(r.index)&&r.roleResolution?.role===r.speaker)));
  for(const [s,e]of clocks){let edge=+s;for(const r of a.voiceComparison.checks){if(r.start<=edge+.005&&r.end>edge)edge=r.end;}assert.ok(edge>=+e-.005,`Acoustic coverage ${s}-${e}`);}
  assert.equal(hash(fs.readFileSync('public'+p.audioUrls[0])),a.audioSha256);assert.equal(a.humanAuditoryReview,false);assert.equal(a.wordingVerified,false);
 });
 test(`Section 1 Exercise ${n} cue timing is positive and clears silent gaps`,()=>{
  const values=cues(p);assert.equal(values.length,a.wordClockCount);assert.equal(hash(JSON.stringify(values)),a.wordClocksSha256);
  assert.ok(values.every(([s,e],i)=>+e>+s&&+s>=p.transcriptStartSeconds&&+e<=p.transcriptEndSeconds&&(!i||+s>=+values[i-1][1])));
  assert.equal(values.reduce((sum,c)=>sum+c[2].split(/\s+/).length,0),p.transcriptWordTiming.matchedWords);
  assert.equal(p.transcriptWordTiming.totalWords-p.transcriptWordTiming.matchedWords,a.untimedSourceWords.length);
  assert.ok(values.every(([s,e,t])=>+e-+s<8||(n===2&&t==="it's www.comp4ss.com,"&&+e-+s<12)||(n===1&&t==='01444732900.'&&+e-+s<8.3)||(n===6&&t==='V-I-S-I-O-N-T-E-C-H.'&&+e-+s<8.7)),'Long digit and letter sequences retain phrase clocks; reading pauses stay untimed');
  assert.ok(values.some(([s],i)=>i>0&&+s-+values[i-1][1]>15),'Reading pause remains untimed');
  assert.equal(hash(p.questions),a.questionsSha256);assert.equal(hash(JSON.stringify({...paper,parts:undefined})),a.otherMetadataSha256);
  const text=turns(p).map(r=>r.text).join(' ');assert.ok(!/now turn to section 2/i.test(text));
 });
 test(`Section 1 Exercise ${n} explanation links find the published passage`,()=>{
  const rows=turns(p),text=rows.map(r=>r.text).join(' '),entries=explanations[paper.id];assert.equal(Object.keys(entries).length,10);
  for(const [question,e]of Object.entries(entries)){assert.equal(e.part,1);assert.ok(e.quotes.length>0);for(const q of e.quotes)assert.ok(citationOffsets(text,q),`${n}/${question}: ${q}`);}
  assert.ok(rows.some(r=>transcriptQuestionRange(r.text)),'Question group announcement retained');
 });
}

test('Section 1 final exercises retain corrections, reference request and scoped spelling evidence',()=>{
 const p16=read('public/practice/single-listening-16.json').parts[0],p17=read('public/practice/single-listening-17.json').parts[0],p18=read('public/practice/single-listening-18.json').parts[0];
 assert.ok(turns(p16).some(r=>r.speaker==='Receptionist'&&r.text.includes('Urwin.')));
 assert.ok(turns(p16).some(r=>r.speaker==='Applicant'&&r.text.includes('8-2-3-0-0-9.')));
 assert.ok(turns(p16).some(r=>r.speaker==='Receptionist'&&r.text==='8-3-2.'));
 assert.ok(turns(p16).some(r=>r.speaker==='Receptionist'&&r.text.includes('she will ask you for a reference')));
 assert.ok(turns(p17).some(r=>r.speaker==='Samira'&&r.text.includes('Hillsdunne Road.')));
 assert.ok(turns(p17).some(r=>r.speaker==='Peter'&&r.text.includes("Thursday's")));
 const a17=read('docs/listening-speaker-review/single-listening-17-part-1.json');
 const resolved=a17.voiceComparison.checks.filter(r=>r.speaker!==r.chosen);
 assert.deepEqual(resolved.map(r=>r.index),[133,197]);
 for(const r of resolved){assert.equal(r.chosen,'Narrator');assert.equal(r.speaker,'Samira');assert.equal(r.roleResolution.method,'dialogue-role-and-repeated-greeting');}
 assert.ok(a17.repeatedGreetingComparison.comparison.every(r=>r.cosineSimilarity>.7));
 const a18=read('docs/listening-speaker-review/single-listening-18-part-1.json');
 assert.equal(a18.humanSpellingCheck.confirmation,'Two final T letters / double T');
 assert.equal(a18.humanSpellingCheck.scope,'Surname spelling only; not a full human review of this recording');
 assert.equal(a18.humanAuditoryReview,false);assert.equal(a18.fullRecordingVerified,false);
 assert.ok(turns(p18).some(r=>r.speaker==='Anu'&&r.text.includes('A-N-U-B-H-A-T-T.')));
 assert.deepEqual(explanations['single-listening-18']['1'].quotes,['A-N-U-B-H-A-T-T']);
 assert.ok(!/draft|unclear|restored ending/.test(explanations['single-listening-18']['1'].en+explanations['single-listening-16']['10'].en+explanations['single-listening-17']['2'].en));
});

test('Section 1 restores conversation openings, spelled website and omitted caller wording',()=>{
 const p1=read('public/practice/single-listening-1.json').parts[0],p2=read('public/practice/single-listening-2.json').parts[0],p3=read('public/practice/single-listening-3.json').parts[0];
 assert.ok(turns(p1).some(r=>r.speaker==='Caller'&&r.text.includes('Okay. Got that. Can you tell me')));
 assert.ok(turns(p2).some(r=>r.speaker==='Dave'&&r.text==='Good morning, Dave speaking.'));
 assert.ok(turns(p2).some(r=>r.speaker==='Caller'&&r.text.includes("I've got that. So, I can complete")));
 assert.ok(turns(p2).some(r=>r.text.includes('www.comp4ss.com')));
 assert.ok(turns(p3).some(r=>r.speaker==='Assistant'&&r.text==='Hi, can I help you?'));
 assert.ok(turns(p3).some(r=>r.speaker==='Harry'&&r.text==="It's Symonds."));
 const a=read('docs/listening-speaker-review/single-listening-1-part-1.json'),reply=a.voiceComparison.checks.find(r=>r.index===364);
 assert.equal(reply.speaker,'Dave');assert.equal(reply.chosen,'Dave');assert.equal(reply.previousComparison.chosen,'Narrator');
 assert.equal(a.secondaryVoiceComparison.checks[0].chosen,'Dave');
});

test('Section 1 restores the missing Maori class request and corrects the short evening attribution',()=>{
 const rows=turns(read('public/practice/single-listening-4.json').parts[0]);
 assert.ok(rows.some(r=>r.speaker==='Andrew'&&r.text.includes("now we're both quite keen on the Maori language class")));
 assert.ok(rows.some(r=>r.speaker==='Assistant'&&r.text.includes('In the evening. Every Wednesday')));
 assert.ok(rows.some(r=>r.speaker==='Assistant'&&r.text.includes('Jason Kahui')));
});
test('Section 1 restores the complete rental email, greeting and phone-group timing',()=>{
 const p5=read('public/practice/single-listening-5.json').parts[0],p6=read('public/practice/single-listening-6.json').parts[0];
 assert.ok(turns(p5).some(r=>r.speaker==='Official'&&r.text.startsWith('Hello, City Transport')));
 assert.ok(cues(p5).some(([s,e,t])=>t==='07979'&&s==='360.62'&&e==='364.22'));
 assert.ok(turns(p6).some(r=>r.speaker==='Agent'&&r.text.includes('Fairfield Rentals, Andrew Williams')));
 assert.ok(turns(p6).some(r=>r.speaker==='Jane'&&r.text.includes('visiontech.co.uk.')));
 assert.ok(turns(p6).some(r=>r.speaker==='Agent'&&r.text.startsWith('Okay, Jane.')));
 const a=read('docs/listening-speaker-review/single-listening-6-part-1.json'),yes=a.voiceComparison.checks.find(r=>r.index===614);
 assert.equal(yes.chosen,'Agent');assert.equal(yes.previousComparison.chosen,'Narrator');assert.equal(a.secondaryVoiceComparison.checks[0].chosen,'Agent');
});

test('Section 1 recovers the hostel questions and keeps the booking turn with Julie',()=>{
 const rows=turns(read('public/practice/single-listening-7.json').parts[0]);
 assert.ok(rows.some(r=>r.speaker==='Julie'&&r.text.includes('Hi, Nick.')));
 assert.ok(rows.some(r=>r.speaker==='Julie'&&r.text.includes('Are there any reviews')));
 assert.ok(rows.some(r=>r.speaker==='Julie'&&r.text.includes('Do they provide bed linen')));
 assert.ok(rows.some(r=>r.speaker==='Julie'&&r.text.includes('book that?')));
 assert.ok(rows.some(r=>r.speaker==='Nick'&&r.text.includes("we'll be okay in dormitories")));
 const a=read('docs/listening-speaker-review/single-listening-7-part-1.json');assert.ok(a.endingVoiceComparisons.every(r=>r.chosen==='Julie'));
});
test('Section 1 preserves part-time work, Irish spelling and the card-number groups',()=>{
 const p8=read('public/practice/single-listening-8.json').parts[0],p9=read('public/practice/single-listening-9.json').parts[0];
 assert.ok(turns(p8).some(r=>r.speaker==='John'&&r.text.includes('I work part-time')));
 assert.ok(turns(p8).some(r=>r.speaker==='Kathy'&&r.text.includes('Mairead.')));
 assert.ok(turns(p9).some(r=>r.speaker==='Janet'&&r.text.includes('Thomson.')));
 for(const [word,start,end]of [['3303','477.76','479.50'],['8450','480.20','481.96'],['2045','482.22','484.60'],['6837.','484.96','486.92']])assert.ok(cues(p9).some(([s,e,t])=>t===word&&s===start&&e===end));
});

test('Section 1 restores manufacture year and keeps additional-driver phrases disjoint',()=>{
 const p=read('public/practice/single-listening-10.json').parts[0],rows=turns(p);
 assert.ok(rows.some(r=>r.speaker==='Patrick'&&r.text==='1997.'));
 assert.ok(rows.some(r=>r.speaker==='Agent'&&r.text.includes('Lovely. Right.')));
 assert.ok(cues(p).some(([s,e,t])=>s==='281.00'&&e==='284.16'&&t==='And will there be any other named drivers?'));
 assert.ok(rows.some(r=>r.speaker==='Agent'&&r.text.includes('Mr Paynter')));
 const a=read('docs/listening-speaker-review/single-listening-10-part-1.json'),yes=a.voiceComparison.checks.find(r=>r.index===321);
 assert.equal(yes.chosen,'Patrick');assert.equal(yes.previousComparison.chosen,'Narrator');assert.ok(a.secondaryVoiceComparison.every(r=>r.chosen==='Patrick'));
});
test('Section 1 distinguishes the adviser question and the surname spelling',()=>{
 const r11=turns(read('public/practice/single-listening-11.json').parts[0]),r12=turns(read('public/practice/single-listening-12.json').parts[0]);
 assert.ok(r11.some(r=>r.speaker==='Adviser'&&r.text.includes('Interested?')));
 assert.ok(r11.some(r=>r.speaker==='Anita'&&r.text.includes('I was hoping to have Saturdays free')));
 assert.ok(r12.some(r=>r.speaker==='Keiko'&&r.text.includes('Yuichini.')));
 assert.ok(!r12.some(r=>/Yucini|Yuicini|Uchine/.test(r.text)));
});

test('Section 1 music booking separates the recorded friends and follows the printed names',()=>{
 const rows=turns(read('public/practice/single-listening-13.json').parts[0]);
 assert.ok(rows.some(r=>r.speaker==='George'&&r.text.includes("O'Neil.")));
 assert.ok(rows.some(r=>r.speaker==='Nina'&&r.text.includes('W-S-6-2-Y-H.')));
 assert.ok(rows.some(r=>r.speaker==='Nina'&&r.text.includes('0 1 6 7 4 double 5 3 2 4 2.')));
 assert.ok(rows.some(r=>r.speaker==='Nina'&&r.text.includes('drinks in the garden')));
 assert.ok(rows.some(r=>r.text.includes('Guitarrini')));assert.ok(rows.some(r=>r.text.includes('Westsea.')));
});
test('Section 1 estate-agent short question is verified against the independent repeated utterance',()=>{
 const a=read('docs/listening-speaker-review/single-listening-15-part-1.json'),question=a.voiceComparison.checks.find(r=>r.index===166);
 assert.equal(question.chosen,'Agent');assert.match(question.comparisonMethod,/independent-repeated-dialogue/);
 assert.ok(a.repeatedUtteranceComparison.every(r=>r.chosen==='Agent'));
 assert.equal(a.voiceComparison.leaveOneOutControls.every(r=>r.label===r.chosen),true);
 assert.equal(a.rejectedAlternativeCalibration.leaveOneOutControls.every(r=>r.label===r.chosen),false);
 const r=turns(read('public/practice/single-listening-15.json').parts[0]);
 assert.ok(r.some(t=>t.speaker==='Agent'&&t.text.includes('what about this house in Devon Close?')));
 assert.ok(r.some(t=>t.speaker==='Steven'&&t.text==='That looks lovely.'));
 const r14=turns(read('public/practice/single-listening-14.json').parts[0]);assert.ok(r14.some(t=>t.speaker==='Michael'&&t.text.includes('Manly Street, Milperra,')));
});
