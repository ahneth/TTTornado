/* Tic-Tac-Tornado — scene.js (spinning glass cube) */
"use strict";
var wrap=document.getElementById('sceneWrap');
var scene, camera, renderer, controls, cubeGroup;
var cellMeshes=[], markerGroups={}, ghost=null, beamsGroup=null;
var spacing=1.08;
var COL={ X:0xff2b2b, O:0x14c8ae, gold:0xffb800 };
var TINT={ X:0xffc9c2, O:0xbdf3e9 }; // very light red / teal for occupied blocks
var lastInteract=0;

function cellPos(i,sp){
  var co=coordsOf(i);
  return new THREE.Vector3((co.c-1)*sp,(co.L-1)*sp,(co.r-1)*sp);
}
function makeXMarker(color,opacity){
  var g=new THREE.Group();
  var mat=new THREE.MeshStandardMaterial({color:color,roughness:0.32,metalness:0.05,emissive:color,emissiveIntensity:0.35,transparent:opacity<1,opacity:opacity});
  var geo=new THREE.BoxGeometry(0.78,0.17,0.17);
  var b1=new THREE.Mesh(geo,mat); b1.rotation.z=Math.PI/4;
  var b2=new THREE.Mesh(geo,mat); b2.rotation.z=-Math.PI/4;
  g.add(b1,b2); return g;
}
function makeOMarker(color,opacity){
  var mat=new THREE.MeshStandardMaterial({color:color,roughness:0.28,metalness:0.05,emissive:color,emissiveIntensity:0.35,transparent:opacity<1,opacity:opacity});
  var g=new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.30,0.105,20,40),mat));
  return g;
}
function makeMarker(player,opacity){
  return player==='X'?makeXMarker(COL.X,opacity):makeOMarker(COL.O,opacity);
}

function initThree(){
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(42,1,0.1,100);
  camera.position.set(4.4,3.4,5.6);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  wrap.insertBefore(renderer.domElement,wrap.firstChild);
  scene.add(new THREE.AmbientLight(0xffffff,0.55));
  var key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(5,8,4); scene.add(key);
  var fill=new THREE.DirectionalLight(0x9db8ff,0.5); fill.position.set(-6,2,-5); scene.add(fill);
  var rim=new THREE.PointLight(0xffb37a,12,30); rim.position.set(-3,-4,5); scene.add(rim);

  cubeGroup=new THREE.Group(); scene.add(cubeGroup);
  var shell=new THREE.Mesh(
    new THREE.BoxGeometry(3.28,3.28,3.28),
    new THREE.MeshPhysicalMaterial({color:0xaac4ff,transparent:true,opacity:0.045,roughness:0.08,metalness:0,side:THREE.DoubleSide,depthWrite:false})
  );
  shell.name='shell'; shell.renderOrder=5; cubeGroup.add(shell);

  var cellGeo=new THREE.BoxGeometry(0.94,0.94,0.94);
  var edgeGeo=new THREE.EdgesGeometry(cellGeo);
  for(var i=0;i<27;i++){
    if(i===CENTER){ cellMeshes.push(null); continue; }
    var mat=new THREE.MeshPhysicalMaterial({color:0xdfe9ff,transparent:true,opacity:0.16,roughness:0.12,metalness:0,clearcoat:1,clearcoatRoughness:0.15,depthWrite:false});
    var mesh=new THREE.Mesh(cellGeo,mat);
    mesh.position.copy(cellPos(i,spacing));
    mesh.userData.idx=i; mesh.renderOrder=2;
    mesh.add(new THREE.LineSegments(edgeGeo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.5})));
    cubeGroup.add(mesh); cellMeshes.push(mesh);
  }
  cubeGroup.rotation.y=-0.35;
  beamsGroup=new THREE.Group(); cubeGroup.add(beamsGroup);


  try{
    controls=new THREE.OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true; controls.dampingFactor=0.08;
    controls.minDistance=4.2; controls.maxDistance=12;
    controls.autoRotate=true; controls.autoRotateSpeed=1.4;
    controls.target.set(0,0,0);
  }catch(e){
    controls={autoRotate:true,target:{set:function(){}},update:function(){
      if(this.autoRotate) cubeGroup.rotation.y+=0.006;
    }};
    var el=renderer.domElement, drag=null;
    el.addEventListener('pointerdown',function(ev){ drag=[ev.clientX,ev.clientY]; });
    el.addEventListener('pointermove',function(ev){
      if(!drag) return;
      cubeGroup.rotation.y+=(ev.clientX-drag[0])*0.008;
      cubeGroup.rotation.x+=(ev.clientY-drag[1])*0.008;
      cubeGroup.rotation.x=Math.max(-1.1,Math.min(1.1,cubeGroup.rotation.x));
      drag=[ev.clientX,ev.clientY];
    });
    ['pointerup','pointerleave','pointercancel'].forEach(function(t){ el.addEventListener(t,function(){ drag=null; }); });
  }
  ghost=makeMarker('X',0.38); ghost.visible=false; cubeGroup.add(ghost);
  resize();
  if(window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
  window.addEventListener('resize',resize);
  animate(0);
}
function resize(){
  if(!renderer) return;
  var w=wrap.clientWidth||300, h=wrap.clientHeight||300;
  renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix();
}

/* picking: only front-facing cells; spin to reach the back */
var raycaster, pointerNDC=null;
var downPos=null, hoverIdx=-1;
var _q=new THREE.Quaternion(), _n=new THREE.Vector3(), _wp=new THREE.Vector3(), _vd=new THREE.Vector3();
function cellFacing(i){
  var co=coordsOf(i), normals=[];
  if(co.c===0) normals.push([-1,0,0]); if(co.c===2) normals.push([1,0,0]);
  if(co.L===0) normals.push([0,-1,0]); if(co.L===2) normals.push([0,1,0]);
  if(co.r===0) normals.push([0,0,-1]); if(co.r===2) normals.push([0,0,1]);
  cubeGroup.getWorldQuaternion(_q);
  cellMeshes[i].getWorldPosition(_wp);
  _vd.copy(camera.position).sub(_wp).normalize();
  for(var k=0;k<normals.length;k++){
    _n.set(normals[k][0],normals[k][1],normals[k][2]).applyQuaternion(_q);
    if(_n.dot(_vd)>0.06) return true;
  }
  return false;
}
function pick(cx,cy){
  if(!renderer) return -1;
  var rect=renderer.domElement.getBoundingClientRect();
  pointerNDC.x=((cx-rect.left)/rect.width)*2-1;
  pointerNDC.y=-((cy-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointerNDC,camera);
  var hits=raycaster.intersectObjects(cellMeshes.filter(Boolean),false);
  if(!hits.length) return -1;
  var front=hits[0].object.userData.idx;
  return cellFacing(front)?front:-2;
}
function bindPointer(){
  var el=renderer.domElement;
  el.style.touchAction='none';
  el.addEventListener('pointerdown',function(e){ downPos=[e.clientX,e.clientY]; lastInteract=performance.now(); });
  el.addEventListener('pointerup',function(e){
    lastInteract=performance.now();
    if(!downPos) return;
    var dx=e.clientX-downPos[0], dy=e.clientY-downPos[1]; downPos=null;
    if(dx*dx+dy*dy>100) return;
    var i=pick(e.clientX,e.clientY);
    if(i>=0) tryPlay(i);
    else if(i===-2){ sndBad(); flashStatus('That block is at the back — spin the cube'); }
  });
  el.addEventListener('pointermove',function(e){
    if(e.pointerType==='touch') return;
    lastInteract=performance.now();
    hoverIdx=pick(e.clientX,e.clientY);
    el.style.cursor=(hoverIdx>=0&&!board[hoverIdx]&&isHumanTurn())?'pointer':'grab';
  });
  el.addEventListener('pointerleave',function(){ hoverIdx=-1; });
}

/* completed-line beams, one per scored line, in the scorer's colour */
function syncThree(){
  if(!cubeGroup) return;
  for(var i=0;i<27;i++){
    if(cellMeshes[i]){
      cellMeshes[i].material.color.setHex(board[i]?TINT[board[i]]:0xdfe9ff);
      cellMeshes[i].material.opacity=board[i]?0.34:0.16;
    }
  }
  if(!beamsGroup) return;
  while(beamsGroup.children.length){
    var old=beamsGroup.children.pop();
    beamsGroup.remove(old);
    if(old.geometry) old.geometry.dispose();
    if(old.material) old.material.dispose();
  }
  var counted=countLines(board);
  [['X',counted.linesX],['O',counted.linesO]].forEach(function(pair){
    pair[1].forEach(function(L){
      var a=cellPos(L[0],spacing), b=cellPos(L[2],spacing);
      var dir=b.clone().sub(a), len=dir.length()*1.35;
      var beam=new THREE.Mesh(
        new THREE.CylinderGeometry(0.05,0.05,len,10),
        new THREE.MeshBasicMaterial({color:COL[pair[0]],transparent:true,opacity:0.95})
      );
      beam.position.copy(a.clone().add(b).multiplyScalar(0.5));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
      beam.renderOrder=8;
      beamsGroup.add(beam);
    });
  });
}
function addMarker3D(i){
  if(!cubeGroup) return;
  var m=makeMarker(board[i],1);
  m.position.copy(cellPos(i,spacing));
  cubeGroup.add(m); markerGroups[i]=m;
}
function clearMarkers3D(){
  Object.keys(markerGroups).forEach(function(k){
    if(cubeGroup) cubeGroup.remove(markerGroups[k]);
  });
  markerGroups={};
}
