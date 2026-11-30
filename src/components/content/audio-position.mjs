// Read the media clock directly: wall-clock extrapolation drifts during buffering,
// seeking and playback-rate changes.
export function observeAudioPosition(player, publish, {requestFrame, cancelFrame}) {
 let frame=null, disposed=false;
 const update=()=>{if(!disposed&&Number.isFinite(player.currentTime))publish(player.currentTime);};
 const stop=()=>{if(frame!==null)cancelFrame(frame);frame=null;};
 const tick=()=>{frame=null;update();if(!disposed&&!player.paused&&!player.ended)frame=requestFrame(tick);};
 const start=()=>{stop();update();if(!player.paused&&!player.ended)frame=requestFrame(tick);};
 const finish=()=>{stop();update();};
 const events={playing:start,play:start,pause:finish,ended:finish,seeking:update,seeked:start,ratechange:update,timeupdate:update,loadedmetadata:update};
 for(const [name,listener] of Object.entries(events))player.addEventListener(name,listener);
 start();
 return()=>{disposed=true;stop();for(const [name,listener] of Object.entries(events))player.removeEventListener(name,listener);};
}
