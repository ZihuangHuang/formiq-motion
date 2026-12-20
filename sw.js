
const scope=self.registration.scope
const prefix='formiq-'+scope+'-'
const version=prefix+'v3-4ed6db03fc915c2c'
const absolute=path=>new URL(path,scope).href
const core=new Map(Object.entries({"./assets/index-AjMhP_QF.css":"9124db8c96f65fe711ea52e0c12d98c40d761fae077ce229509539fb3310eaeb","./assets/index-BWgKab5o.js":"18ef6d6b51b9789c53566285eddbd2d3c66e2ffaac0ef37ecce122dffe558a09","./assets/pose.worker-BcuDk8x0.js":"752a05fdf1bdd98fd54676f4121e10fe4ef90444e3828b24d6182ae92fc41b0b","./assets/src-n3h6ngj2.js":"fe185f2dcc90012b6e477e989a5fd38490e3c3a3a6f3072c7fd00765e07c67ce","./index.html":"65fe51615b2636075ff2e8bf80ed586e44c3fd24174f3057440eea0e0405ba38"}).map(([p,d])=>[absolute(p),d]))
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
