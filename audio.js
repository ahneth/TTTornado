/* Tic-Tac-Tornado — audio.js */
"use strict";
var actx=null;
function beep(freq,dur,type,vol,when){
  try{
    if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state==='suspended') actx.resume();
    var t=actx.currentTime+(when||0);
    var o=actx.createOscillator(), g=actx.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    g.gain.setValueAtTime(vol||0.1,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t); o.stop(t+dur+0.02);
  }catch(e){}
}
function sndPlace(p){ beep(p==='X'?520:392,0.14,'triangle',0.14); }
function sndScore(){ [659,880,1175].forEach(function(f,i){ beep(f,0.2,'triangle',0.13,i*0.07); }); }
function sndWin(){ [523,659,784,1047,1319].forEach(function(f,i){ beep(f,0.3,'triangle',0.13,i*0.1); }); }
function sndDraw(){ beep(330,0.25,'sine',0.1); beep(262,0.35,'sine',0.1,0.15); }
function sndBad(){ beep(160,0.12,'square',0.05); }
