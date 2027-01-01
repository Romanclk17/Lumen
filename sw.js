const SHELL = "lumen-shell-v4";
const DATA = "lumen-data-rv1909-v1";
const CORE = ["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./assets/icon.svg","./assets/portadas/portadas.json","./assets/portadas/amanecer.svg","./assets/portadas/cruces-atardecer.jpg","./data/rv1909/index.json"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(CORE)));
  self.skipWaiting();
});
self.addEventListener("activate",event=>{
  // Solo borra versiones viejas de la interfaz; la Biblia descargada se conserva.
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("lumen-shell-")&&k!==SHELL).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch",event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin)return;
  const isData=url.pathname.includes("/data/rv1909/");
  const save=response=>{
    if(response.ok){const copy=response.clone();event.waitUntil(caches.open(isData?DATA:SHELL).then(c=>c.put(req,copy)))}
    return response;
  };
  if(isData){
    // Texto bíblico: primero lo guardado.
    event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(save)));
  }else{
    // Interfaz: primero la red, para recibir actualizaciones; sin conexión, lo guardado.
    event.respondWith(fetch(req).then(save).catch(()=>caches.match(req).then(c=>c||(req.mode==="navigate"?caches.match("./index.html"):Response.error()))));
  }
});
