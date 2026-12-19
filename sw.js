
const prefix='formiq-'+self.registration.scope+'-'
const version=prefix+'v2-80ade4036e0211'
const assets=new Set(["./FormIQ-QR.png","./assets/index-BBWlcAOr.js","./assets/index-CVT8bwYQ.css","./assets/pose.worker-CHggjVzs.js","./assets/src-C7WU02oR.js","./assets/vision-DPalmlpc.js","./icon-192.png","./icon-512.png","./index.html","./licenses.txt","./manifest.webmanifest","./mark.svg","./models/pose_landmarker_lite.task","./wasm/vision_wasm_internal.js","./wasm/vision_wasm_internal.wasm","./wasm/vision_wasm_module_internal.js","./wasm/vision_wasm_module_internal.wasm"].map(p=>new URL(p,self.registration.scope).href))
const indexURL=new URL('index.html',self.registration.scope).href
const validPage=r=>r.status===200&&!r.redirected&&r.headers.get('content-type')?.includes('text/html')
// A rolling deployment can briefly serve a different HTML file. Only install a matching shell.
// Never skipWaiting: a recording or replay in an existing tab must keep its own worker.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const page=await fetch(indexURL,{cache:'reload'})
 if(!validPage(page))throw Error('Missing FormIQ page')
 const bytes=await crypto.subtle.digest('SHA-256',await page.clone().arrayBuffer())
 const digest=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
 if(digest!=='cc5f20546e82a46171df9a4f9edcc04e8d5c3880fcdb58a746a13227f0b0737f')throw Error('FormIQ release mismatch')
 const cache=await caches.open(version)
 await cache.addAll(["./FormIQ-QR.png","./assets/index-BBWlcAOr.js","./assets/index-CVT8bwYQ.css","./assets/pose.worker-CHggjVzs.js","./assets/src-C7WU02oR.js","./assets/vision-DPalmlpc.js","./icon-192.png","./icon-512.png","./manifest.webmanifest","./mark.svg"].map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))
 await cache.put(indexURL,page)
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('range')) return
 const url=new URL(req.url)
 const home=req.mode==='navigate'&&(url.origin+url.pathname===self.registration.scope||url.origin+url.pathname===indexURL)
 if(home)url.href=indexURL
 if(!assets.has(url.href))return
 event.respondWith((async()=>{
   const c=await caches.open(version)
   const hit=await c.match(url.href)
   // Show live HTML when available. Never overwrite the matching offline shell with newer HTML.
   if(home){
    const abort=new AbortController()
    const timer=setTimeout(()=>abort.abort(),hit?1500:10000)
    try{
     const page=await fetch(indexURL,{cache:'no-store',signal:abort.signal})
     if(validPage(page)||!hit)return page
    }catch(error){if(!hit)throw error}
    finally{clearTimeout(timer)}
   }
   if(hit)return hit
   const r=await fetch(req)
   if(r.ok&&r.status===200&&!r.redirected&&!r.headers.get('content-type')?.includes('text/html')){
    try{await c.put(url.href,r.clone())}catch{/* use network if storage is full */}
   }
   return r
 })())
})
