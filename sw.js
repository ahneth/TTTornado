/* Tic-Tac-Tornado — sw.js auto-update (network-first) */
"use strict";
var VERSION='2.0.2';
var CACHE='tic-tac-tornado-v'+VERSION;
var CORE=[
  './','index.html','style.css','three.js','game-state.js','audio.js',
  'scene.js','boards-ui.js','game-flow.js','animation.js','controls.js',
  'manifest.webmanifest','favicon.ico','favicon.svg','favicon-32.png',
  'apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png'
];
self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(cache){
      return Promise.all(CORE.map(function(url){
        return fetch(url,{cache:'reload'}).then(function(res){
          if(res&&res.ok) return cache.put(url,res);
        }).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});
self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k!==CACHE; })
        .map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin) return;
  e.respondWith(
    fetch(req,{cache:'no-cache'}).then(function(res){
      if(res&&res.ok){
        var copy=res.clone();
        caches.open(CACHE).then(function(cache){ cache.put(req,copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(cached){
        if(cached) return cached;
        if(req.mode==='navigate') return caches.match('index.html',{ignoreSearch:true});
        return Response.error();
      });
    })
  );
});
