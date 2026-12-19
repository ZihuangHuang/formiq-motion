
const scope=self.registration.scope
const prefix='formiq-'+scope+'-'
const version=prefix+'v3-e099c53c9c072a1a'
const absolute=path=>new URL(path,scope).href
const core=new Map(Object.entries({"./assets/index-C0WqDFi9.js":"aa89d238e614a719c59eadc6a686b3af2d61db936d605b4510476aafbd7e740e","./assets/index-C8A58z24.css":"835f4aff863c4778013ff73d551c4f444f87543f3cb68a69a260e0210b2e530a","./assets/pose.worker-BcuDk8x0.js":"752a05fdf1bdd98fd54676f4121e10fe4ef90444e3828b24d6182ae92fc41b0b","./assets/src-CXJ7hTXW.js":"92e0a3078aaeb02ed7da766bac56abe73aa1e437a1b34e7ce6562de4a6250c48","./index.html":"e9e6e04c19c7b0eec9cea024e7fc41be40ae934dfb9a34f0a197347206fee1ed"}).map(([p,d])=>[absolute(p),d]))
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
