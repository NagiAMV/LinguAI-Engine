export async function exitExamFullscreen(document, shell) {
 const active=document.fullscreenElement;
 if(!shell||!active||(active!==shell&&!shell.contains(active)))return;
 try { await document.exitFullscreen?.(); } catch { /* Leaving the test must still work if the browser has already exited. */ }
}
