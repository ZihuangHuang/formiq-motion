
const prefix='formiq-'+self.registration.scope+'-'
const version=prefix+'ec0510f878b201'
const assets=new Set(["./FormIQ-QR.png","./assets/index-BwEKc9C8.js","./assets/index-CdzcNLRC.css","./assets/pose.worker-CHggjVzs.js","./assets/src-D2HrR9CK.js","./assets/vision-DPalmlpc.js","./icon-192.png","./icon-512.png","./index.html","./licenses.txt","./manifest.webmanifest","./mark.svg","./models/pose_landmarker_lite.task","./wasm/vision_wasm_internal.js","./wasm/vision_wasm_internal.wasm","./wasm/vision_wasm_module_internal.js","./wasm/vision_wasm_module_internal.wasm"].map(p=>new URL(p,self.registration.scope).href))
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(["./FormIQ-QR.png","./assets/index-BwEKc9C8.js","./assets/index-CdzcNLRC.css","./assets/pose.worker-CHggjVzs.js","./assets/src-D2HrR9CK.js","./assets/vision-DPalmlpc.js","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./mark.svg"]))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('range')) return
 const url=new URL(req.url)
 if(req.mode==='navigate' && url.pathname===new URL(self.registration.scope).pathname){url.search='';url.pathname+='index.html'}
 if(!assets.has(url.href))return
 event.respondWith((async()=>{
   const c=await caches.open(version)
   const hit=await c.match(url.href)
   if(hit)return hit
   const r=await fetch(req)
   if(r.ok&&r.status===200&&!r.redirected&&!r.headers.get('content-type')?.includes('text/html')){
    try{await c.put(url.href,r.clone())}catch{/* use network if storage is full */}
   }
   return r
 })())
})
