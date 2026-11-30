import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeAudioPosition} from '../src/components/content/audio-position.mjs';
function fixture(){
 const player=new EventTarget();Object.assign(player,{currentTime:0,paused:true,ended:false});
 let next=0;const frames=new Map(),values=[];
 const dispose=observeAudioPosition(player,t=>values.push(t),{requestFrame:fn=>{frames.set(++next,fn);return next;},cancelFrame:id=>frames.delete(id)});
 return {player,frames,values,dispose,event:name=>player.dispatchEvent(new Event(name)),frame:()=>{const [id,fn]=frames.entries().next().value;frames.delete(id);fn();}};
}
test('following reads the real media clock every frame without extrapolating through stalls',()=>{
 const f=fixture();f.player.paused=false;f.event('playing');
 for(const t of [1.011,1.027,1.043,1.043,1.075]){f.player.currentTime=t;f.frame();assert.equal(f.values.at(-1),t);assert.equal(f.frames.size,1);}
 f.event('play');f.event('playing');assert.equal(f.frames.size,1);
 f.dispose();assert.equal(f.frames.size,0);
});
test('following immediately publishes seeks, speed changes and final paused position; cleanup stops updates',()=>{
 const f=fixture();f.player.currentTime=55.123;f.event('seeking');assert.equal(f.values.at(-1),55.123);
 f.player.paused=false;f.event('seeked');assert.equal(f.frames.size,1);
 f.player.currentTime=54.8;f.event('ratechange');assert.equal(f.values.at(-1),54.8);
 f.player.paused=true;f.player.currentTime=54.91;f.event('pause');assert.equal(f.values.at(-1),54.91);assert.equal(f.frames.size,0);
 f.dispose();const count=f.values.length;f.event('timeupdate');assert.equal(f.values.length,count);
});
test('observer starts when attached to audio that is already playing',()=>{
 const player=new EventTarget();Object.assign(player,{currentTime:12.3,paused:false,ended:false});let scheduled=0,published;
 const dispose=observeAudioPosition(player,t=>published=t,{requestFrame:()=>++scheduled,cancelFrame:()=>{}});
 assert.equal(published,12.3);assert.equal(scheduled,1);dispose();
});
