const root=new URL('.',self.location.href),player=new URL('player/',root).href;
const shell='astraplay-installer-loops-227c0a971b322e9f';
const presetName=url=>['crying-dolphin','manny-dolphin'].includes(url.searchParams.get('preset'))?url.searchParams.get('preset'):null;
self.importScripts('ko-patch.js?level=5','dolphin-code.js','dolphin-patch.js','preset-code.js','video-code.js?release=video-c3b02efa648223a1','launch-code.js?release=stride-53c6df83772a01f6','stage-code.js?release=stage-0992bf3c011855b2','loops-code.js?release=loops-227c0a971b322e9f');
const discKey=new URL("devices/runman-disc-61f714872f64ec83.glb",root),discModels='astraplay-disc-models';
async function offlineDisc(){
 const bucket=await caches.open(discModels),saved=await bucket.match(discKey);
 if(saved)return saved;
 const fetched=await fetch(new Request(discKey,{integrity:"sha256-YfcUhy9k7IP9MGlpPu/VFfTQUyBa1Defj/JfYFC9MFg="}));
 if(!fetched.ok)throw Error('Disc Player model download failed.');
 const model=await fetched.blob();
 if(model.size!==12161896)throw Error('Incomplete Disc Player model.');
 const response=new Response(model,{headers:{'Content-Type':'model/gltf-binary','Content-Length':String(model.size)}});
 await bucket.put(discKey,response.clone());return response;
}
async function prepareOfflineDisc(){
 await offlineDisc();
}
const stageAssets=["assets/stage/night-drive.webp","assets/stage/lunar-ice.webp","assets/stage/sunset-reef.webp"];
const stageLoops={"assets/stage/night-drive.mp4":[10805368,"2950fd5f76998a86","sha256-KVD9X3aZioYq067vBI7Tix0tAseqCr7VYzCr/fRlfGE="],"assets/stage/lunar-ice.mp4":[10669169,"df77e07ec08c410d","sha256-33fgfsCMQQ1L3mGdbMrEWVB/qUc5B7t+s8qU/VoyZM0="],"assets/stage/sunset-reef.mp4":[10799871,"0c824b939da69fe7","sha256-DIJLk52mn+dbZ8/5kBD+8EdE9tT7gf6uc+TjiczZCS0="]};
async function stageLoop(path){
 const [size,hash,integrity]=stageLoops[path],url=new URL(path+'?rev='+hash,root);
 const bucket=await caches.open('runman-stage-loops'),saved=await bucket.match(url);
 if(saved&&Number(saved.headers.get('Content-Length'))===size)return saved;
 const fresh=await fetch(new Request(url,{integrity,cache:'no-store'}));
 if(fresh.status!==200)throw Error('Stage clip unavailable.');
 const clip=await fresh.blob();
 if(clip.size!==size)throw Error('Stage clip incomplete.');
 const headers={'Content-Type':'video/mp4','Content-Length':String(size),'Accept-Ranges':'bytes'};
 await bucket.put(url,new Response(clip,{headers}));
 return new Response(clip,{headers});
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 await (await caches.open(shell)).addAll([...stageAssets,'./','install.js?release=loops-227c0a971b322e9f','release.json','manifest.webmanifest','preset.webmanifest','three-license.txt','sprinter-180.png','sprinter-192.png','sprinter-512.png','runman-boot.js?release=stride-53c6df83772a01f6','audio/ko.wav?mix=4','updates/ko-mix.js?level=5'].map(p=>new Request(new URL(p,root),{cache:'reload'})));await Promise.all([prepareOfflineDisc(),...Object.keys(stageLoops).map(stageLoop)]);await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function privateAudio(event){
 const request=event.request;
 const windows=await self.clients.matchAll({type:'window'});
 for(const client of windows.filter(c=>c.url.startsWith(player)).sort((a,b)=>Number(b.id===event.clientId)-Number(a.id===event.clientId))){
  const port=new MessageChannel();
  const blob=await new Promise(ok=>{
   const timer=setTimeout(()=>{port.port1.close();ok(null);},1500);
   port.port1.onmessage=({data})=>{clearTimeout(timer);port.port1.close();ok(data);};
   client.postMessage({action:'read-private-track',path:request.url},[port.port2]);
  });
  if(blob instanceof Blob)return ranged(request,new Response(blob,{headers:{'Content-Type':blob.type||'application/octet-stream','Content-Length':String(blob.size)}}));
 }
 return new Response(null,{status:404});
}
async function ownVisual(req){
 const token=new URL(req.url).pathname.split('/').pop().split('.')[0];
 if(!/^[a-f0-9-]{36}$/i.test(token))return new Response(null,{status:404});
 const get=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
 const db=await get(indexedDB.open('ASTRAPLAY-Visuals'));
 try{
  const item=await get(db.transaction('items').objectStore('items').index('token').get(token));
  if(!item)return new Response(null,{status:404});
  const bytes=await get(db.transaction('data').objectStore('data').get(item.id));
  if(!bytes)return new Response(null,{status:404});
  const type=item.type||(/\.webm$/i.test(item.name)?'video/webm':/\.mov$/i.test(item.name)?'video/quicktime':'video/mp4');
  return ranged(req,new Response(bytes,{headers:{'Content-Type':type,'Content-Length':String(bytes.byteLength)}}));
 }finally{db.close();}
}
async function local(req,publicMovie){
 const state=await caches.open('astraplay-install-state'),active=await state.match(new URL('active',root));
 if(!active){
  if(publicMovie)return fetch(req);
  if(req.mode!=='navigate')return new Response(null,{status:404});
  const entry=new URL(root),preset=presetName(new URL(req.url));
  if(preset)entry.searchParams.set('preset',preset);
  else if(new URL(req.url).searchParams.get('device')==='disc')entry.searchParams.set('device','disc');
  return Response.redirect(entry.href);
 }
 const bucket=await caches.open(await active.text()),url=new URL(publicMovie||req.url);url.search='';
 let hit=await bucket.match(url.href);
 if(publicMovie)return hit?ranged(req,hit):fetch(req);
 if(url.href===player+"v2/Astra-Disc-Player.glb")return ranged(req,await offlineDisc());
 hit=await dolphinPatch(url,hit,bucket);
 hit=await dolphinPatch(url,hit,bucket,presetCode,presetRevision);
 hit=await dolphinPatch(url,hit,bucket,videoCode,videoRevision);
 hit=await dolphinPatch(url,hit,bucket,launchCode,launchRevision);
 hit=await dolphinPatch(url,hit,bucket,stageCode,stageRevision);
 hit=await dolphinPatch(url,hit,bucket,loopsCode,loopsRevision);
 if(!hit)return new Response('Available in the paired Wi-Fi player.',{status:404});
 if(req.mode==='navigate'&&url.href===player+'v2/index.html'&&presetName(new URL(req.url))){
  const path=root.pathname+'manifest.webmanifest',html=(await hit.text()).replace('href="'+path+'"','href="'+root.pathname+'preset.webmanifest"');
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
 }
 const adjusted=await knockoutPatch(url,hit,bucket);
 return ranged(req,adjusted);
}
async function ranged(req,hit){
 const headers=new Headers(hit.headers);headers.set('Accept-Ranges','bytes');
 const range=req.headers.get('Range');if(!range)return req.method==='HEAD'?new Response(null,{headers}):hit;
 const size=Number(headers.get('Content-Length')),m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m||!size||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);headers.set('Content-Length',end-start+1);
 return new Response(req.method==='HEAD'?null:(await hit.blob()).slice(start,end+1),{status:206,headers});
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(!u.href.startsWith(root.href))return;
 if(u.pathname===root.pathname+'release.json'&&u.searchParams.has('online'))return;
 const movie=u.pathname.slice(root.pathname.length).match(/^media\/crying-dolphin\/(0[1-6]\.mp4)$/);
 if(movie){e.respondWith(local(e.request,player+'assets/crying-dolphin/'+movie[1]));return;}
 if(u.pathname===root.pathname+'audio/ko.wav'){
  e.respondWith((async()=>{
   const hit=await (await caches.open(shell)).match(new URL('audio/ko.wav?mix=4',root));
   if(!hit)return fetch(e.request);
   const blob=await hit.blob();
   return ranged(e.request,new Response(blob,{headers:{'Content-Type':'audio/wav','Content-Length':String(blob.size)}}));
  })());return;
 }
 if(e.request.method==='GET'||e.request.method==='HEAD'){
  const path=u.pathname.slice(u.href.startsWith(player)?new URL(player).pathname.length:root.pathname.length);
  if(Object.hasOwn(stageLoops,path)){
   e.respondWith(stageLoop(path).then(hit=>ranged(e.request,hit)));return;
  }
 }
 if(e.request.method==='GET'&&u.href.startsWith(player+'assets/stage/')){
  const path=u.pathname.slice(new URL(player).pathname.length);
  if(stageAssets.includes(path)){
   const asset=new URL(path,root);
   e.respondWith((async()=>await (await caches.open(shell)).match(asset)||fetch(asset))());return;
  }
 }
 if(u.href.startsWith(player+'local-visual/')){e.respondWith(ownVisual(e.request));return;}
 if(u.href.startsWith(player+'local-audio/')){e.respondWith(privateAudio(e));return;}
 if(u.href.startsWith(player)){e.respondWith(local(e.request));return;}
 if(e.request.method==='GET')e.respondWith((async()=>{
  try{const r=await fetch(e.request);if(r.ok)return r;}catch{}
  return (await (await caches.open(shell)).match(e.request,{ignoreSearch:true}))||new Response(null,{status:404});
 })());
});
