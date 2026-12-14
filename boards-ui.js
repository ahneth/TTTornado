/* Tic-Tac-Tornado — boards-ui.js (score + power bar UI) */
"use strict";
var scoreXEl=document.getElementById('scoreX');
var scoreOEl=document.getElementById('scoreO');
var powerFill=document.getElementById('powerFill');
var statusEl=document.getElementById('statusText');
var statusTimer=null;

function powerPercent(){
  var diff=lineScore.X-lineScore.O;
  diff=Math.max(-7,Math.min(7,diff));
  return 50+diff*6.5;
}
function setStatus(text,cls){
  if(!statusEl) return;
  statusEl.textContent=text;
  statusEl.className='status'+(cls?' '+cls:'');
}
function flashStatus(text){
  setStatus(text);
  clearTimeout(statusTimer);
  statusTimer=setTimeout(syncUI,2200);
}
function syncUI(){
  if(scoreXEl) scoreXEl.textContent=lineScore.X;
  if(scoreOEl) scoreOEl.textContent=lineScore.O;
  if(powerFill) powerFill.style.width=powerPercent()+'%';
  var mp=document.getElementById('modePlayer'), mc=document.getElementById('modeCpu');
  var de=document.getElementById('diffEasy'), dh=document.getElementById('diffHard');
  var dr=document.getElementById('diffRow');
  if(mp) mp.setAttribute('aria-pressed',mode==='player'?'true':'false');
  if(mc) mc.setAttribute('aria-pressed',mode==='cpu'?'true':'false');
  if(de) de.setAttribute('aria-pressed',difficulty==='easy'?'true':'false');
  if(dh) dh.setAttribute('aria-pressed',difficulty==='hard'?'true':'false');
  if(dr) dr.style.display=(mode==='cpu')?'flex':'none';
  if(gameOver){
    if(winner==='X') setStatus('🏆 X wins '+lineScore.X+' – '+lineScore.O+' lines!','win-x');
    else if(winner==='O') setStatus('🏆 O wins '+lineScore.O+' – '+lineScore.X+' lines!','win-o');
    else setStatus('🤝 Draw — '+lineScore.X+' lines each');
  }else if(mode==='cpu'&&current==='O'){
    setStatus('CPU is thinking…');
  }else{
    setStatus(current+' to play');
  }
}
function syncAll(){ syncThree(); syncUI(); }
