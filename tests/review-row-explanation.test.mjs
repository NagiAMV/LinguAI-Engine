import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewRowExplanation} from '../src/components/content/review-row-explanation.mjs';
const source=JSON.parse(fs.readFileSync('src/data/listening-explanations.json','utf8'))['single-listening-24'];

test('grouped review includes both correct choices, translations and evidence',()=>{
 const original=JSON.stringify(source),row={part:2,numbers:'11–12',questionNumbers:['11','12']};
 const result=reviewRowExplanation(source,row);
 assert.ok(result.en.includes(source[11].en));assert.ok(result.en.includes(source[12].en));
 assert.ok(result.ru.includes(source[11].ru));assert.ok(result.ru.includes(source[12].ru));
 assert.deepEqual(result.quotes,[...source[11].quotes,...source[12].quotes]);
 assert.ok(result.location.en.includes(source[11].location.en));assert.ok(result.location.en.includes(source[12].location.en));
 assert.equal(JSON.stringify(source),original);
 const clothing=reviewRowExplanation(source,{part:2,numbers:'13–14',questionNumbers:['13','14']});
 assert.ok(clothing.en.includes('boots'));assert.ok(clothing.en.includes('gloves'));assert.equal(clothing.quotes.length,2);
});

test('an explicit group explanation takes precedence; a split result row stays individual',()=>{
 const group={part:2,en:'Both choices explained.',quotes:['combined evidence']};
 assert.equal(reviewRowExplanation({...source,'11–12':group},{part:2,numbers:'11–12',questionNumbers:[11,12]}),group);
 assert.equal(reviewRowExplanation(source,{part:2,numbers:'12',questionNumbers:[11,12]}),source[12]);
 assert.equal(reviewRowExplanation(source,{part:3,numbers:'12',questionNumbers:[12]}),undefined);
});

test('grouped review keeps an untranslated member and deduplicates shared evidence',()=>{
 const entries={1:{part:1,en:'First.',ru:'Первое.',quotes:['same quote']},2:{part:1,en:'Second.',quotes:['same quote','second quote']}};
 const result=reviewRowExplanation(entries,{part:1,numbers:'1–2',questionNumbers:[1,2]});
 assert.equal(result.ru,'Первое.\n\nSecond.');assert.deepEqual(result.quotes,['same quote','second quote']);
});
