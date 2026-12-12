// Older installed packs retain their original verified bytes. Only these exact
// versions receive the compatibility patch. New pack contents pass through.
const oldKnockoutModules=new Set([
 'af70428f28675e29681549baf926f46a326d3936e37f57b30dd1bf71a4f5abe1',
 'a437cddd39934ad4966b0a40b9e8c9b084c73fe90825c60d4e8e1396aeac9814',
 'ad3231e26baf5d0d726b6656cadd97982721b7b733aa008509cf0d9cdcf8c386',
 '59d0affae12d1263271f292dfc53189a1324d7ce9c3eb0904a5a75f7b4f2e8cf',
]);
const oldKnockoutAudio=new Set([
 '10cb4eba2e8fd143e894a522f67009ea81956c9512ef446e57744f4dc39bae33',
 '338809a423f94ee4729de9a60db430671f528a1d0b71102a7459b6e5fe849f8b',
]);

async function knockoutPatch(url,original,bucket){
 const module=url.href===player+'ui-sounds.js';
 if(!module&&url.href!==player+'assets/ui/ko.wav')return original;
 const key=new URL(url);key.search=module?'mix=ko-level-v5':'mix=ko-v4';
 const hit=await bucket.match(key);if(hit)return hit;
 const bytes=await original.clone().arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 let result;
 if(module){
  if(!oldKnockoutModules.has(digest))return original;
  result=await (await caches.open(shell)).match(new URL('updates/ko-mix.js?level=5',root));
  if(!result)return original;
 }else{
  if(!oldKnockoutAudio.has(digest))return original;
  // The two pinned RIFF files use little-endian, signed 16-bit PCM.
  const samples=new DataView(bytes);
  for(let start=12;start+8<=bytes.byteLength;){
   const size=samples.getUint32(start+4,true),data=start+8;
   if(samples.getUint32(start)===0x64617461){
    for(let i=data;i<data+size;i+=2)samples.setInt16(i,Math.round(samples.getInt16(i,true)*.24),true);
    break;
   }
   start=data+size+(size%2);
  }
  result=new Response(bytes,{headers:{'Content-Type':'audio/wav','Content-Length':String(bytes.byteLength)}});
 }
 // A full phone can still play the correctly mixed response for this request.
 try{await bucket.put(key,result.clone());}catch{}
 return result;
}
