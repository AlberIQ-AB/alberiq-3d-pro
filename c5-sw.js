self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
 const a=e.data?.json()||{};
 e.waitUntil(self.registration.showNotification(a.title||'AlberiQ 3D Pro',{body:a.body,icon:'/creator5/icon.svg',tag:String(a.time),data:{url:'/creator5/#events'}}))
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(clients.openWindow('/creator5/#events'))
})
