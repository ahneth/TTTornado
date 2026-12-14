/* Tic-Tac-Tornado — game-flow.js (most lines wins) */
"use strict";
function tryPlay(i){
  if(gameOver||board[i]||i===CENTER) return;
  if(mode==='cpu'&&current==='O') return;
  place(i);
}
function place(i){
  var before=countLines(board);
  board[i]=current;
  moveHistory.push({player:current,idx:i});
  addMarker3D(i);
  sndPlace(current);
  var counted=countLines(board);
  lineScore={X:counted.X,O:counted.O};
  if(counted[current]>before[current]) setTimeout(sndScore,120);
  if(moveHistory.length>=PLAYABLE){
    gameOver=true;
    winner=lineScore.X>lineScore.O?'X':(lineScore.O>lineScore.X?'O':null);
    if(winner) setTimeout(sndWin,250); else setTimeout(sndDraw,250);
  }else{
    current=(current==='X'?'O':'X');
  }
  syncAll();
  if(!gameOver&&mode==='cpu'&&current==='O') setTimeout(aiMove,480);
}
function resetGame(){
  board=new Array(27).fill(null);
  current='X'; gameOver=false; winner=null;
  moveHistory=[]; lineScore={X:0,O:0}; hoverIdx=-1;
  clearMarkers3D();
  syncAll();
}

/* ---- CPU ---- */
function positionScore(b,me){
  var opp=(me==='X'?'O':'X'), s=0;
  LINES.forEach(function(L){
    var mine=0,theirs=0,empty=0;
    L.forEach(function(i){
      if(b[i]===me) mine++; else if(b[i]===opp) theirs++; else empty++;
    });
    if(mine===3) s+=100;
    else if(theirs===3) s-=100;
    else if(theirs===0&&mine===2) s+=18;
    else if(mine===0&&theirs===2) s-=18;
    else if(theirs===0&&mine===1) s+=4;
    else if(mine===0&&theirs===1) s-=4;
  });
  return s;
}
function bestMoveValue(b,me){
  var best=-Infinity;
  emptyCells(b).forEach(function(i){
    b[i]=me;
    var v=positionScore(b,me);
    b[i]=null;
    if(v>best) best=v;
  });
  return best;
}
function aiMove(){
  if(gameOver||mode!=='cpu'||current!=='O') return;
  var empties=emptyCells(board);
  if(!empties.length) return;
  var pick;
  if(difficulty==='easy'&&Math.random()<0.55){
    pick=empties[Math.floor(Math.random()*empties.length)];
  }else{
    var best=-Infinity, bestList=[];
    empties.forEach(function(i){
      board[i]='O';
      var v=positionScore(board,'O');
      if(difficulty==='hard'&&emptyCells(board).length){
        /* look one move ahead: what can X grab back? */
        v-=0.85*Math.max(0,bestMoveValue(board,'X')-positionScore(board,'X'));
      }
      board[i]=null;
      v+=(difficulty==='easy'?Math.random()*26:Math.random()*2);
      if(v>best+0.001){ best=v; bestList=[i]; }
      else if(Math.abs(v-best)<=0.001) bestList.push(i);
    });
    pick=bestList[Math.floor(Math.random()*bestList.length)];
  }
  place(pick);
}
