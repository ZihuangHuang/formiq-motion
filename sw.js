
const scope=self.registration.scope
const prefix='formiq-'+scope+'-'
const version=prefix+'v3-9a24b057427a67d2'
const absolute=path=>new URL(path,scope).href
const core=new Map(Object.entries({"./assets/index-BSHArEX7.css":"88d87b3a54de47585a5c51785471aad3332a7303d94b8d68296313aba8005cb1","./assets/index-Dwu3iKvq.js":"637408f3567be58d33919b8fdc4dfa78ed8f80474fd9ec5e30b037b435f4de0f","./assets/pose.worker-Civ-qjzf.js":"a0a821f72a499605a7974374209588df68be68079991d94967ab789c1b523e38","./assets/src-CXucaTNF.js":"d63cc7142f93d2eb6f7fc71355e9abc29eb4cf0fa5313ebe9322e9054fef6bb9","./index.html":"17be7be45a8520ef43e476f399621dd3947f9888d5b6e760c563856b241f9b42"}).map(([p,d])=>[absolute(p),d]))
const optional=new Set(["./FormIQ-QR.png","./icon-192.png","./icon-512.png","./manifest.webmanifest","./mark.svg"].map(absolute))
const indexURL=absolute('./index.html')

// Only the document is mutable. Reuse the browser's copies of hashed JS and CSS.
// A truncated script or HTML fallback must never replace the last usable release.
async function checked(url,digest,cache=url===indexURL?'reload':'force-cache'){
 const page=url===indexURL
 const r=await fetch(url,{cache})
 const type=(r.headers.get('content-type')||'').toLowerCase()
 const expected=page?'text/html':url.endsWith('.css')?'text/css':'javascript'
 if(r.status===200&&!r.redirected&&type.includes(expected)){
   const bytes=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
   const actual=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
   if(actual===digest)return [url,r]
 }
 if(cache==='force-cache')return checked(url,digest,'reload')
 throw Error('FormIQ release mismatch')
}

// Stage a complete release in its own cache. Existing tabs stay on their worker.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const files=await Promise.all(Array.from(core,([url,digest])=>checked(url,digest)))
 const cache=await caches.open(version)
 await Promise.all(files.map(([url,r])=>cache.put(url,r)))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))

// Always serve a matching document and scripts. Normal service worker update
// checks can install a replacement without blocking navigation on slow links.
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('range'))return
 const url=new URL(req.url)
 if(req.mode==='navigate'&&(url.origin+url.pathname===scope||url.origin+url.pathname===indexURL))
   url.href=indexURL
 if(!core.has(url.href)&&!optional.has(url.href))return
 event.respondWith((async()=>{
   let cache
   try{
     cache=await caches.open(version)
     const hit=await cache.match(url.href)
     if(hit)return hit
   }catch{/* Cache storage can become unavailable. Continue online. */}
   const r=await fetch(req)
   // Icons and the QR are cached on demand. Never mix a new live document
   // into a release cache if the browser has evicted its installed copy.
   if(cache&&optional.has(url.href)&&r.status===200&&!r.redirected&&!r.headers.get('content-type')?.includes('text/html')){
     try{await cache.put(url.href,r.clone())}catch{/* offline decoration is optional */}
   }
   return r
 })())
})
