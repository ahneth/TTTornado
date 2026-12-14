/* Tic-Tac-Tornado — animation.js */
"use strict";
var clockStart=performance.now();
function animate(now){
  requestAnimationFrame(animate);
  try{
    var t=(now-clockStart)/1000;
    /* idle spin; pauses while you play, resumes after 4s */
    if(controls) controls.autoRotate=(now-lastInteract>4000);
    if(cubeGroup) cubeGroup.position.y=Math.sin(t*1.6)*0.05;
    if(ghost){
      var show=isHumanTurn()&&hoverIdx>=0&&hoverIdx!==CENTER&&!board[hoverIdx];
      ghost.visible=!!show;
      if(show){
        if(ghost.userData.p!==current){
          cubeGroup.remove(ghost); ghost=makeMarker(current,0.38); ghost.userData.p=current; cubeGroup.add(ghost);
        }
        ghost.position.copy(cellPos(hoverIdx,spacing));
      }
      cellMeshes.forEach(function(m,i2){
        if(!m) return;
        var facing=cellFacing(i2);
        var isHov=i2===hoverIdx&&!board[i2]&&isHumanTurn();
        m.material.opacity=isHov?0.38:(facing?(board[i2]?0.34:0.16):(board[i2]?0.14:0.045));
        m.children[0].material.opacity=facing?0.5:0.15;
      });
    }
    if(controls) controls.update();
    if(renderer) renderer.render(scene,camera);
  }catch(err){ /* keep loop alive */ }
}
