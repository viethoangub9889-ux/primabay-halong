/* Service worker: nhận thông báo căn đã bán và mở app khi bấm. Không lưu cache trang.
   Thông báo đến không kèm nội dung; máy tự lấy nội dung mới nhất (mã căn + dự án) từ địa chỉ u. */
const U=new URL(location.href).searchParams.get('u')||'';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let d={};
  try{if(e.data)d=e.data.json()}catch(x){}
  if(!d.title&&U){try{const s=await self.registration.pushManager.getSubscription();d=await (await fetch(U+(U.includes('?')?'&':'?')+'latest=1&t='+Date.now()+(s?'&ep='+encodeURIComponent(s.endpoint):''))).json()}catch(x){}}
  return self.registration.showNotification(d.title||'Prima Bay · có căn vừa bán',{body:d.body||'Mở app để xem bảng hàng mới.',tag:'ban-'+(d.id||Date.now()),icon:'icons/tinhgia-192.png',data:{da:d.da||''}});
})()));
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const da=(e.notification.data||{}).da;const url=self.registration.scope+(da?'?da='+da:'');
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{for(const c of L){if(c.url.startsWith(self.registration.scope)&&'focus' in c){if(c.navigate)c.navigate(url);return c.focus()}}return self.clients.openWindow(url)}));
});
