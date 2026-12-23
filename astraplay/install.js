const pick=document.getElementById('pack'),statusLine=document.getElementById('status'),progress=document.getElementById('progress');
const requestedPreset=new URLSearchParams(location.search).get('preset');
const preset=['manny-dolphin','crying-dolphin'].includes(requestedPreset)?requestedPreset:null;
if(preset){
 document.querySelector('link[rel=manifest]').href='preset.webmanifest';
 document.getElementById('preset-link')?.setAttribute('hidden','');
 const description=document.getElementById('description');
 if(description)description.textContent='Dark v2 · Crying Dolphin. Play the six-clip visual to your music.';
}
const standalone=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
if(standalone)document.getElementById('install-tip').hidden=true;
let promptEvent;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;document.getElementById('install').hidden=false;});
document.getElementById('install').onclick=async()=>{if(promptEvent)await promptEvent.prompt();promptEvent=null;document.getElementById('install').hidden=true;};
async function ready(){
 if(!window.isSecureContext||!navigator.serviceWorker)throw Error('Open the HTTPS installer in Safari or Chrome.');
 const workerURL=new URL('sw.js?release=loops-227c0a971b322e9f',location.href).href;
 const registration=await navigator.serviceWorker.getRegistration(location.href);
 const previous=registration?.scope===new URL('./',location.href).href?registration:null;
 let reg=previous,updateOnline=false;
 if(navigator.onLine||!previous?.active){
  try{
   reg=await navigator.serviceWorker.register(workerURL,{scope:'./',updateViaCache:'none'});
   updateOnline=true;
  }catch(error){if(!previous?.active)throw error;}
 }
 if((preset||navigator.serviceWorker.controller)&&updateOnline&&navigator.serviceWorker.controller?.scriptURL!==workerURL){
  statusLine.textContent=preset?'Preparing the Crying Dolphin preset…':'Preparing RUNMAN…';
  await new Promise((ok,no)=>{
   const worker=navigator.serviceWorker;
   const finish=()=>{worker.removeEventListener('controllerchange',check);clearTimeout(timer);};
   const check=()=>{if(worker.controller?.scriptURL===workerURL){finish();ok();}};
   const timer=setTimeout(()=>{finish();no(Error('The preset update is still loading. Reopen this link online.'));},75000);
   worker.addEventListener('controllerchange',check);check();
  });
  statusLine.textContent='';
 }
 if(navigator.serviceWorker.controller&&updateOnline){
  // On a cold launch, give a small in-place update time to take control before
  // the new player document imports its audio modules.
  const refresh=async()=>{
   if(!reg.installing&&!reg.waiting)await reg.update();
   const worker=reg.installing||reg.waiting;
   if(worker&&!['activated','redundant'].includes(worker.state))await new Promise(ok=>{
    worker.addEventListener('statechange',()=>{if(['activated','redundant'].includes(worker.state))ok();});
   });
  };
  await Promise.race([refresh().catch(()=>{}),new Promise(ok=>setTimeout(ok,2500))]);
 }
 await navigator.serviceWorker.ready;
 if(!navigator.serviceWorker.controller)await new Promise(ok=>navigator.serviceWorker.addEventListener('controllerchange',ok,{once:true}));
}
const control=ready();
const launch=()=>{
 const target=new URL('player/v2/index.html',location.href);
 if(preset)target.searchParams.set('preset',preset);
 else if(new URLSearchParams(location.search).get('device')==='disc')target.searchParams.set('device','disc');
 location.replace(target);
};
const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
const decoder=new TextDecoder();
async function activeCache(){
 const shell=await caches.open('astraplay-install-state'),r=await shell.match(new URL('active',location.href));
 if(!r)return null;
 const name=await r.text();
 if(!await caches.has(name))return null;
 return (await (await caches.open(name)).match(new URL('player/v2/index.html',location.href)))?name:null;
}
const openButton=document.querySelector('#open');
async function getRelease(onlineOnly=false){
 const r=await fetch(onlineOnly?'release.json?online=1':'release.json',{cache:'no-store'});if(!r.ok)throw Error('Could not load this release. Try again online.');return r.json();
}
let busy=false;
control.then(async()=>{
 const active=await activeCache();
 if(active&&!new URLSearchParams(location.search).has('setup')){
  const state=await caches.open('astraplay-install-state'),installed=await caches.open(active);
  const version=await installed.match(new URL('pack-version',location.href))||await state.match(new URL('kind',location.href));
  const previous=version?await version.text():null;
  if(!navigator.onLine){launch();return;}
  const current=await Promise.race([getRelease(true).catch(()=>null),new Promise(ok=>setTimeout(()=>ok(null),1600))]);
  if(!current||previous===current.public.indexHash||[current.indexHash,...(current.compatiblePrivate||[])].some(hash=>previous==='private-'+hash)){launch();return;}
  const keep=document.createElement('button');keep.textContent='Open installed player';keep.onclick=launch;openButton.after(keep);
  if(previous==='private'||previous?.startsWith('private-')){
   document.querySelector('details').open=true;openButton.hidden=true;
   statusLine.textContent='A private player update is ready. Download the latest pack from your computer’s Wi-Fi QR, then choose it here.';
   return;
  }
 }
 const r=await getRelease();
 if(r.public)openButton.textContent='Download & open · '+Math.ceil((r.public.bytes+12161896+32274408)/1048576)+' MB';
}).catch(e=>statusLine.textContent=e.message);
async function prepare(load){
 if(busy)return;busy=true;pick.disabled=true;openButton.disabled=true;progress.hidden=false;progress.value=0;
 let staging;
 try{
  await control;const release=await getRelease();const {file,expected}=await load(release);
  statusLine.textContent='Checking player files…';
  const header=new Uint8Array(await file.slice(0,16).arrayBuffer());
  if(header.length!==16||decoder.decode(header.subarray(0,12))!=='ASTRAPLAY01\n')throw Error('Choose the .astraplay pack from the Wi-Fi download page.');
  const size=new DataView(header.buffer).getUint32(12,true);
  if(size<1||size>2097152)throw Error('Incomplete pack header.');
  const raw=await file.slice(16,16+size).arrayBuffer();
  const digest=await hash(raw);
  if(!(Array.isArray(expected)?expected.includes(digest):digest===expected))throw Error('This pack belongs to another release. Download the current pack from your computer.');
  const entries=JSON.parse(decoder.decode(raw));let offset=16+size;
  if(entries.reduce((total,e)=>total+e.bytes,offset)!==file.size)throw Error('The file is incomplete. Download it again.');
  staging='astraplay-pack-'+crypto.randomUUID();const bucket=await caches.open(staging);progress.max=file.size;
  for(const e of entries){
    const url=new URL(e.path,new URL('player/',location.href));if(!url.href.startsWith(new URL('player/',location.href).href))throw Error('Invalid pack path.');
    const blob=file.slice(offset,offset+e.bytes,e.type);
    if(await hash(await blob.arrayBuffer())!==e.hash)throw Error('A file failed verification. Download the pack again.');
    await bucket.put(url,new Response(blob,{headers:{'Content-Type':e.type,'Content-Length':String(e.bytes)}}));
    offset+=e.bytes;progress.value=offset;statusLine.textContent='Installing eyeOS · '+Math.round(offset/file.size*100)+'%';
  }
  const state=await caches.open('astraplay-install-state'),activeURL=new URL('active',location.href);
  const kind=Array.isArray(expected)?'private-'+digest:digest;
  await bucket.put(new URL('pack-version',location.href),new Response(kind));
  const previous=await state.match(activeURL);await state.put(activeURL,new Response(staging));staging=null;
  await state.put(new URL('kind',location.href),new Response(kind));
  if(previous){const name=await previous.text();if(name.startsWith('astraplay-pack-'))await caches.delete(name);}
  navigator.storage?.persist?.().catch(()=>{});launch();
 }catch(e){if(staging)await caches.delete(staging);statusLine.textContent=e.name==='QuotaExceededError'?'Free up some space and try again.':e.message;}
 finally{busy=false;pick.disabled=false;openButton.disabled=false;pick.value='';progress.hidden=true;}
}
pick.onchange=()=>{const file=pick.files[0];if(file)prepare(async r=>({file,expected:[r.indexHash,...(r.compatiblePrivate||[])]}));};
openButton.onclick=()=>prepare(async release=>{
 const info=release.public,parts=[];let loaded=0;progress.max=info.bytes;statusLine.textContent='Downloading player and visuals…';
 for(const part of info.parts){
  const response=await fetch(part.path);if(!response.ok)throw Error('Download interrupted. Check your connection and try again.');
  const blob=await response.blob();if(blob.size!==part.bytes||await hash(await blob.arrayBuffer())!==part.hash)throw Error('Incomplete download. Try again.');
  parts.push(blob);loaded+=blob.size;progress.value=loaded;statusLine.textContent='Downloading visuals · '+Math.round(loaded/info.bytes*100)+'%';
 }
 return {file:new Blob(parts),expected:info.indexHash};
});
