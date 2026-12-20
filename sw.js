const CACHE='dawai-shell-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method==='POST' && url.pathname.endsWith('/share-target')){
    event.respondWith((async()=>{
      const form=await event.request.formData();
      const db=await new Promise((resolve,reject)=>{
        const r=indexedDB.open('dawai-share-inbox',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id',autoIncrement:true});
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
      });
      const tx=db.transaction('items','readwrite'), store=tx.objectStore('items');
      const title=form.get('title')||'', text=form.get('text')||'', sharedUrl=form.get('url')||'';
      if(title||text||sharedUrl) store.add({name:'رسالة واتساب',type:'text/plain',text:[title,text,sharedUrl].filter(Boolean).join('\\n'),size:0,created:Date.now()});
      for(const entry of form.getAll('files')){
        if(entry && typeof entry!=='string') store.add({name:entry.name||'shared-file',type:entry.type||'application/octet-stream',blob:entry,size:entry.size||0,created:Date.now()});
      }
      await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
      return Response.redirect(new URL('./?shared=1',self.registration.scope),303);
    })());
  }
  if(event.request.method==='GET' && url.origin===location.origin){
    event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
  }
});