/* Tic-Tac-Tornado — game-state.js */
"use strict";
var VERSION='2.0.2';
var errBox=document.getElementById('errBox');
window.addEventListener('error',function(e){
  if(errBox){ errBox.style.display='block'; errBox.textContent='Something went wrong: '+(e.message||'unknown error'); }
});

/* Rules: fill every spot. Nobody wins on one line — when the cube is
   full, whoever completed the most lines wins. The centre block stays
   removed (26 spots, 13 each), so neither player gets the centre's
   13-line super weapon. 36 lines count. */
var CENTER=13;
var PLAYABLE=26;
var board=new Array(27).fill(null);
var current='X', gameOver=false, winner=null;
var moveHistory=[];
var mode='cpu';        // 'player' | 'cpu'
var difficulty='easy'; // 'easy' | 'hard'
var lineScore={X:0,O:0};

function idxOf(L,r,c){ return L*9+r*3+c; }
function coordsOf(i){ return {L:Math.floor(i/9), r:Math.floor((i%9)/3), c:i%3}; }

var LINES=(function(){
  var dirs=[];
  for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++)for(var dz=-1;dz<=1;dz++){
    if(!dx&&!dy&&!dz) continue;
    var first=dx!==0?dx:(dy!==0?dy:dz);
    if(first<0) continue;
    dirs.push([dx,dy,dz]);
  }
  var lines=[], seen={};
  dirs.forEach(function(d){
    for(var x=0;x<3;x++)for(var y=0;y<3;y++)for(var z=0;z<3;z++){
      var x2=x+2*d[0], y2=y+2*d[1], z2=z+2*d[2];
      if(x2<0||x2>2||y2<0||y2>2||z2<0||z2>2) continue;
      var cells=[idxOf(y,z,x), idxOf(y+d[1],z+d[2],x+d[0]), idxOf(y2,z2,x2)];
      if(cells.indexOf(CENTER)>=0) continue;
      var key=cells.slice().sort(function(a,b){return a-b;}).join(',');
      if(seen[key]) continue;
      seen[key]=1; lines.push(cells);
    }
  });
  return lines;
})();

function countLines(b){
  var out={X:0,O:0,linesX:[],linesO:[]};
  LINES.forEach(function(L){
    var v=b[L[0]];
    if(v && v===b[L[1]] && v===b[L[2]]){
      out[v]++; out['lines'+v].push(L);
    }
  });
  return out;
}
function emptyCells(b){
  var out=[];
  b.forEach(function(v,i){ if(!v&&i!==CENTER) out.push(i); });
  return out;
}
function isHumanTurn(){
  return !gameOver && (mode==='player' || current==='X');
}
