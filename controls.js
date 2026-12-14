/* Tic-Tac-Tornado — controls.js */
"use strict";
function wire(id,fn){
  var el=document.getElementById(id);
  if(el) el.addEventListener('click',fn);
}
wire('modePlayer',function(){ if(mode!=='player'){ mode='player'; resetGame(); } });
wire('modeCpu',function(){ if(mode!=='cpu'){ mode='cpu'; resetGame(); } });
wire('diffEasy',function(){ if(difficulty!=='easy'){ difficulty='easy'; syncUI(); } });
wire('diffHard',function(){ if(difficulty!=='hard'){ difficulty='hard'; syncUI(); } });
wire('btnReset',function(){ resetGame(); });
document.addEventListener('keydown',function(e){
  if(e.key==='n'||e.key==='N'||e.key==='r'||e.key==='R') resetGame();
});

/* boot */
raycaster=(typeof THREE!=='undefined')?new THREE.Raycaster():null;
pointerNDC=(typeof THREE!=='undefined')?new THREE.Vector2():null;
syncUI();
function boot3D(){
  if(renderer) return;
  try{
    initThree(); bindPointer();
    board.forEach(function(v,i){ if(v) addMarker3D(i); });
    syncAll();
    setTimeout(function(){
      try{
        var pmrem=new THREE.PMREMGenerator(renderer);
        scene.environment=pmrem.fromScene(new THREE.RoomEnvironment(),0.04).texture;
      }catch(e){}
    },600);
  }catch(e){
    if(errBox){ errBox.style.display='block'; errBox.textContent='3D could not start on this device.'; }
  }
}
if(document.readyState==='complete') setTimeout(boot3D,30);
else window.addEventListener('load',function(){ setTimeout(boot3D,30); });
setTimeout(function(){ if(!renderer) boot3D(); },2500);

/* auto-update: flat sw.js beside index.html */
(function(){
  if(!('serviceWorker' in navigator)) return;
  if(location.protocol!=='http:'&&location.protocol!=='https:') return;
  if(!/(^|\/)(index\.html)?$/.test(location.pathname)) return;
  var hadController=!!navigator.serviceWorker.controller;
  var reloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(!hadController){ hadController=true; return; }
    if(reloading) return;
    if(moveHistory.length===0||gameOver){
      reloading=true; location.reload();
    }else{
      var banner=document.getElementById('updateBanner');
      if(banner){
        banner.style.display='block';
        banner.onclick=function(){ reloading=true; location.reload(); };
      }
    }
  });
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(reg){
      reg.update();
      document.addEventListener('visibilitychange',function(){
        if(document.visibilityState==='visible') reg.update();
      });
    }).catch(function(){});
  });
})();
