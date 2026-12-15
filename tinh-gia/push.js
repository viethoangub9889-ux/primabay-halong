/* Thông báo căn đã bán (Web Push). Cấu hình: window.PB_PUSH={app,url,vapid}. Cần sw.js cùng thư mục với trang.
   iPhone: phải "Thêm vào MH chính" từ Safari (iOS 16.4+), mở app từ MH chính rồi bấm Bật. */
(()=>{
const C=window.PB_PUSH||{};if(!C.app)return;
const $=s=>document.querySelector(s);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const appName=(document.querySelector('meta[name=apple-mobile-web-app-title]')||{}).content||'Tính giá PB';
const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const css=document.createElement('style');css.textContent=`.pbn{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#fff;border:1px solid var(--line,#e4ded2);border-radius:12px;padding:8px 12px;margin:0 0 12px;font-size:13.5px;color:var(--ink,#16302f)}
.pbn b{font-weight:600}.pbn .t{flex:1 1 220px}.pbn small{display:block;color:var(--mute,#617370);font-size:12.5px;margin-top:2px}
.pbn button{border:0;border-radius:999px;background:var(--teal,#1d5352);color:#fff;font:inherit;font-weight:600;padding:7px 14px;cursor:pointer}
.pbn button.g{background:#fff;color:var(--teal,#1d5352);border:1px solid var(--line,#e4ded2)}.pbn .x{background:none;border:0;color:var(--mute,#617370);padding:4px 6px;font-size:18px;line-height:1}`;
document.head.appendChild(css);
const bar=document.createElement('div');bar.className='pbn';bar.id='pbn';
const k=$('#kpis');if(k&&k.parentNode)k.parentNode.insertBefore(bar,k.nextSibling);else return;
const me=()=>{const key=ls.get('pb_sale');const T=window.PB_TEAM||{};return key&&T[key]?{key,name:T[key].name}:null};
const b64=s=>{const p='='.repeat((4-s.length%4)%4);const r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
const post=o=>fetch(C.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)}).then(r=>r.json()).catch(()=>({ok:false}));
function show(html,hide){bar.innerHTML=html;bar.hidden=!!hide}
async function reg(){return navigator.serviceWorker.register('sw.js?u='+encodeURIComponent(C.url||''))}
async function current(){try{const r=await navigator.serviceWorker.getRegistration();return r?await r.pushManager.getSubscription():null}catch(e){return null}}
async function enable(){
  const m=me();if(!m){show('<span class="t">Đăng nhập số điện thoại trước rồi bật thông báo.</span>');return}
  if(!C.url){show('<span class="t">Thông báo đang được cài đặt, chưa bật được.</span>');return}
  show('<span class="t">Đang bật thông báo…</span>');
  try{
    const r=await reg();await navigator.serviceWorker.ready;
    const p=await Notification.requestPermission();
    if(p!=='granted'){render();return}
    const vk=C.vapid||(await (await fetch(C.url+'?vapid=1')).json()).key;
    const s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(vk)});
    const res=await post({action:'sub',app:C.app,staff:m.key,name:m.name,sub:s.toJSON(),ua:navigator.userAgent.slice(0,120)});
    if(!res.ok)throw new Error('save');
    ls.set('pbn_on',C.app);render();
  }catch(e){show('<span class="t">Chưa bật được thông báo. Thử lại sau ít phút.</span><button type="button" id="pbnGo">Thử lại</button>');$('#pbnGo').onclick=enable}
}
async function disable(){const s=await current();if(s){await post({action:'unsub',app:C.app,endpoint:s.endpoint});try{await s.unsubscribe()}catch(e){}}ls.set('pbn_on','');render()}
async function render(){
  if(ls.get('pbn_hide')==='1'&&!(ls.get('pbn_on'))){show('',true);return}
  const close='<button type="button" class="x" id="pbnX" aria-label="Ẩn">×</button>';
  if(iOS&&!standalone){show(`<span class="t">🔔 <b>Nhận thông báo căn đã bán</b><small>Trên iPhone: bấm nút Chia sẻ của Safari → "Thêm vào MH chính", rồi mở app từ màn hình chính và bấm Bật.</small></span>${close}`)}
  else if(!supported){show(`<span class="t">🔔 Máy này chưa nhận được thông báo. iPhone cần iOS 16.4 trở lên.</span>${close}`)}
  else if(Notification.permission==='denied'){show(`<span class="t">🔔 Thông báo đang bị tắt.<small>Mở Cài đặt → Thông báo → ${appName} để bật lại.</small></span>${close}`)}
  else{const s=Notification.permission==='granted'?await current():null;
    if(s){show(`<span class="t">🔔 <b>Đã bật</b> thông báo căn đã bán</span><button type="button" class="g" id="pbnOff">Tắt</button>`);$('#pbnOff').onclick=disable;return}
    show(`<span class="t">🔔 <b>Nhận thông báo căn đã bán</b><small>Có căn bán là điện thoại báo ngay mã căn.</small></span><button type="button" id="pbnGo">Bật thông báo</button>${close}`);$('#pbnGo').onclick=enable}
  const x=$('#pbnX');if(x)x.onclick=()=>{ls.set('pbn_hide','1');show('',true)};
}
if(supported&&standalone&&C.url)reg().catch(()=>{});
render();
})();
