import test from 'node:test';
import assert from 'node:assert/strict';
import { annotationId } from '../src/components/content/exam-annotations.mjs';
test('annotation IDs work on HTTP where randomUUID is unavailable', () => {
 const descriptor = Object.getOwnPropertyDescriptor(Crypto.prototype, 'randomUUID');
 try {
  Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true });
  const first = annotationId(), second = annotationId();
  assert.match(first, /^[a-f0-9]{32}$/);
  assert.notEqual(first, second);
 } finally { Object.defineProperty(Crypto.prototype, 'randomUUID', descriptor); }
});

import { uncoveredHighlights } from '../src/components/content/exam-annotations.mjs';
import { recolorHighlights, validHighlight } from '../src/components/content/exam-annotations.mjs';
const selection = {part:1,area:'passage',start:0,end:10,text:'abcdefghij'};
const existing = (start,end,part=1,area='passage')=>({start,end,part,area,color:'yellow'});
test('highlight mode skips text that is already highlighted, even in another colour',()=>{
 assert.deepEqual(uncoveredHighlights(selection,[existing(0,10)]),[]);
 assert.deepEqual(uncoveredHighlights(selection,[existing(0,5),existing(5,10)]),[]);
});
test('partially overlapping highlights preserve existing text and add only new pieces',()=>{
 const pieces=uncoveredHighlights(selection,[existing(2,5),existing(7,9)]);
 assert.deepEqual(pieces.map(p=>[p.start,p.end,p.text]),[[0,2,'ab'],[5,7,'fg'],[9,10,'j']]);
});
test('highlight overlap is scoped to the same passage and section',()=>{
 assert.deepEqual(uncoveredHighlights(selection,[existing(0,10,2),existing(0,10,1,'questions')]),[selection]);
});

const saved = {id:'original',...selection,color:'yellow'};
const nextId = () => {let id=0;return ()=>'replacement-'+(++id);};
test('recolouring an entire existing highlight replaces its colour without layers',()=>{
 const result=recolorHighlights(selection,[saved],'pink',nextId());
 assert.equal(result.length,1);assert.equal(result[0].color,'pink');assert.equal(result[0].text,selection.text);
 assert.ok(result.every(validHighlight));
});
test('recolouring the middle retains both outside fragments and unique IDs',()=>{
 const result=recolorHighlights({...selection,start:3,end:7,text:'defg'},[saved],'blue',nextId()).sort((a,b)=>a.start-b.start);
 assert.deepEqual(result.map(h=>[h.start,h.end,h.text,h.color]),[[0,3,'abc','yellow'],[3,7,'defg','blue'],[7,10,'hij','yellow']]);
 assert.equal(new Set(result.map(h=>h.id)).size,3);assert.ok(result.every(validHighlight));
});
test('selection across colours replaces all overlaps while keeping other parts and panes',()=>{
 const other=[{...saved,id:'other-part',part:2},{...saved,id:'other-pane',area:'questions'}];
 const result=recolorHighlights({...selection,start:2,end:8,text:'cdefgh'},[{...saved,end:5,text:'abcde'},{...saved,id:'right',start:5,text:'fghij',color:'green'},...other],'pink',nextId());
 assert.ok(other.every(h=>result.includes(h)));
 assert.deepEqual(result.filter(h=>h.part===1&&h.area==='passage').sort((a,b)=>a.start-b.start).map(h=>[h.start,h.end,h.text,h.color]),[[0,2,'ab','yellow'],[2,8,'cdefgh','pink'],[8,10,'ij','green']]);
});
test('repeated marking does not accumulate overlapping highlights',()=>{
 let result=[saved];const id=nextId();
 for(const color of ['green','pink','blue','blue'])result=recolorHighlights(selection,result,color,id);
 assert.equal(result.length,1);assert.equal(result[0].color,'blue');
});
