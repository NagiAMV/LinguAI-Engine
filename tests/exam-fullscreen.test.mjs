import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exitExamFullscreen} from '../src/components/content/exam-fullscreen.mjs';
test('leaving awaits fullscreen exit before navigation and handles a descendant fullscreen target',async()=>{
 const shell={contains:node=>node.child===true},events=[];
 await exitExamFullscreen({fullscreenElement:{child:true},exitFullscreen:async()=>{await Promise.resolve();events.push('exit');}},shell);events.push('navigate');assert.deepEqual(events,['exit','navigate']);
});
test('cleanup never exits fullscreen belonging to another screen and tolerates browser races',async()=>{
 const shell={contains:()=>false};let calls=0;
 await exitExamFullscreen({fullscreenElement:{},exitFullscreen:()=>calls++},shell);
 await exitExamFullscreen({fullscreenElement:null,exitFullscreen:()=>calls++},shell);assert.equal(calls,0);
 await assert.doesNotReject(()=>exitExamFullscreen({fullscreenElement:shell,exitFullscreen:async()=>{throw Error('Already exited');}},shell));
});
