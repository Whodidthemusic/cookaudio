async function dolphinDigest(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
const dolphinBytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
async function dolphinPatch(url,original,bucket,table=dolphinCode,revision='dolphin-v1'){
 const versions=table[url.href.slice(player.length)];
 if(!versions)return original;
 const key=new URL(url);key.searchParams.set('update',revision);
 const cached=await bucket.match(key);if(cached)return cached;
 const previous=original?new Uint8Array(await original.clone().arrayBuffer()):null;
 const recipe=versions[previous?await dolphinDigest(previous):'missing'];
 if(!recipe)return original;
 let bytes;
 if(recipe.new)bytes=dolphinBytes(recipe.new);
 else{
  const segments=[];let at=0;
  for(const [start,removed,added] of recipe.edits){
   segments.push(previous.subarray(at,start),dolphinBytes(added));at=start+removed;
  }
  segments.push(previous.subarray(at));
  bytes=new Uint8Array(await new Blob(segments).arrayBuffer());
 }
 if(await dolphinDigest(bytes)!==recipe.sha)return original;
 const type=url.pathname.endsWith('.html')?'text/html; charset=utf-8':url.pathname.endsWith('.css')?'text/css':'text/javascript';
 const response=new Response(bytes,{headers:{'Content-Type':type,'Content-Length':String(bytes.length)}});
 try{await bucket.put(key,response.clone());}catch{}
 return response;
}
