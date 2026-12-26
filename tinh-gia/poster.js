/* Poster chỉ căn Prima Bay (anh Hoàng duyệt mẫu 25/12/2026): app tự vẽ khi sale bấm, giá lấy theo bảng hàng đang mở.
   Hình học (khoanh căn, chấm phối cảnh, chấm bản đồ to, hướng) xuất sẵn ở data/poster.json từ bản poster đã duyệt. */
(function(root){
const BASE=(root.PB_POSTER_BASE||'../');
let J=null,JP=null;const IMG=new Map();
const E={ // môi trường vẽ: trình duyệt (mặc định) hoặc node khi kiểm thử
 canvas:(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},
 img:src=>{if(IMG.has(src))return IMG.get(src);const p=new Promise((ok,no)=>{const im=new Image();im.decoding='async';im.onload=()=>ok(im);im.onerror=()=>{IMG.delete(src);no(new Error('img '+src))};im.src=src});IMG.set(src,p);return p},
 json:src=>fetch(src).then(r=>{if(!r.ok)throw new Error('json');return r.json()}),
 fonts:async()=>{if(!root.document||!document.fonts||!root.FontFace)return;const W={400:'Regular',500:'Medium',600:'SemiBold',800:'ExtraBold'};
  await Promise.all(Object.entries(W).map(([w,n])=>{const f=new FontFace('PBManrope','url('+BASE+'img/poster/Manrope-'+n+'.woff2) format("woff2")',{weight:w});document.fonts.add(f);return f.load()}))}
};
let fontsP=null;
const rgba=(c)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+(c.length>3?c[3]/255:1)+')';
const FONT=(w,s)=>w+' '+s+'px PBManrope';
function rr(x,X,Y,w,h,r,keep){r=Math.min(r,w/2,h/2);if(!keep)x.beginPath();x.moveTo(X+r,Y);x.lineTo(X+w-r,Y);x.arcTo(X+w,Y,X+w,Y+r,r);x.lineTo(X+w,Y+h-r);x.arcTo(X+w,Y+h,X+w-r,Y+h,r);x.lineTo(X+r,Y+h);x.arcTo(X,Y+h,X,Y+h-r,r);x.lineTo(X,Y+r);x.arcTo(X,Y,X+r,Y,r);x.closePath()}
// chữ: PIL đặt toạ độ ở đỉnh ascender, canvas đặt ở đường chân chữ
function txt(x,s,X,Y,size,w,col,asc){x.font=FONT(w,size);x.fillStyle=col;x.textBaseline='alphabetic';x.fillText(s,X,Y+size*(asc||1.07))}
function path(x,pts,close){x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));if(close)x.closePath()}
function sharpen(c,X,Y,w,h,amt){ // làm nét nhẹ như bản Python (unsharp 3x3, ngưỡng 2)
 try{const x=c.getContext('2d');const d=x.getImageData(X,Y,w,h),s=d.data,o=new Uint8ClampedArray(s);const st=w*4;
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const p=j*st+i*4;for(let k=0;k<3;k++){const q=p+k;const b=(o[q-st-4]+o[q-st]+o[q-st+4]+o[q-4]+o[q]+o[q+4]+o[q+st-4]+o[q+st]+o[q+st+4])/9;const df=o[q]-b;if(df>2||df<-2)s[q]=o[q]+amt*df}}
  x.putImageData(d,X,Y)}catch(e){}}
function price(list,mid){const ck={'95':.16,td:.05,nh:0}[mid];const pre=list/1.1,eb=Math.round(pre*.01),c=ck?Math.round((pre-eb)*ck):0;const net=mid==='nh'?pre-eb:Math.round(pre-(eb+c));return net*1.1}
const ty=v=>(v/1e9).toFixed(3).replace('.',',')+' Tỷ';
async function load(){if(J)return J;if(!JP)JP=E.json(BASE+'data/poster.json?v=2').then(j=>J=j).catch(e=>{JP=null;throw e});return JP}
async function has(c){try{const j=await load();return !!j.units[c]}catch(e){return false}}
function drawOps(x,ops,u,k){for(const o of ops){const t=o[0];
 if(t==='poly'){path(x,o[1],1);x.fillStyle=rgba(o[2]);x.fill()}
 else if(t==='line'){path(x,o[1]);x.strokeStyle=rgba(o[2]);x.lineWidth=o[3];x.lineCap='butt';x.stroke()}
 else if(t==='pline'){path(x,o[1],1);x.strokeStyle=rgba(o[2]);x.lineWidth=o[3];x.lineJoin='round';x.stroke()}
 else if(t==='rect'){const b=o[1],w=o[3];x.strokeStyle=rgba(o[2]);x.lineWidth=w;x.lineJoin='miter';x.strokeRect(b[0]+w/2,b[1]+w/2,b[2]-b[0]+1-w,b[3]-b[1]+1-w)}
 else if(t==='dot'){const X=o[1],Y=o[2],r=o[3];x.fillStyle='rgba(226,32,26,'+(90/255)+')';x.beginPath();x.arc(X,Y,r+8,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(X,Y,r,0,7);x.fill();x.fillStyle='rgb(226,32,26)';x.beginPath();x.arc(X,Y,r-5,0,7);x.fill()}
 else if(t==='label'){const lx=o[1],ly=o[2],tw=o[3];rr(x,lx+1,ly+1,tw+26,42,9);x.fillStyle='rgba(18,70,72,'+(235/255)+')';x.fill();x.strokeStyle='rgba(255,255,255,'+(230/255)+')';x.lineWidth=2;x.stroke();txt(x,'CĂN '+u.c+' · TẦNG '+u.f.replace(/^0+/,'')+(o[4]?' · '+o[4]:''),lx+14,ly+7,26,800,'#fff')}
 else if(t==='fill'){redFill(x,o[1])}
 else if(t==='tag'){tag(x,u,o[1],o[2],o[3],o[4],o[5])}}}
function redFill(x,poly){const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);const X=Math.max(0,Math.floor(Math.min(...xs))-2),Y=Math.max(0,Math.floor(Math.min(...ys))-2);
 const w=Math.min(x.canvas.width-X,Math.ceil(Math.max(...xs))+3-X),h=Math.min(x.canvas.height-Y,Math.ceil(Math.max(...ys))+3-Y);
 const m=E.canvas(w,h),mx=m.getContext('2d');mx.translate(-X,-Y);path(mx,poly,1);mx.fillStyle='#fff';mx.fill();const M=mx.getImageData(0,0,w,h).data;
 const d=x.getImageData(X,Y,w,h),s=d.data;for(let i=0;i<s.length;i+=4){if(M[i+3]>127){const l=(s[i]+s[i+1]+s[i+2])/3/255,f=0.35+0.65*l;s[i]=226*f;s[i+1]=32*f;s[i+2]=26*f}}x.putImageData(d,X,Y)}
function tag(x,u,tx,ty_,dr,lw,k){const fs=Math.floor(10.5*k),th=fs;const c0=E.canvas(10,10).getContext('2d');c0.font=FONT(800,fs);const tw=c0.measureText(u.c).width;
 const px=8*k*0.5,py=4*k*0.5,pw=Math.floor(tw+2*px)+4,ph=Math.floor(th+2*py)+4;const p=E.canvas(pw,ph),q=p.getContext('2d');
 const ow=Math.max(2,Math.floor(lw/2));rr(q,1,1,pw-3,ph-3,Math.floor(4*k));q.fillStyle='rgb(226,32,26)';q.fill();rr(q,1+ow/2,1+ow/2,pw-3-ow,ph-3-ow,Math.floor(4*k)-ow/2);q.strokeStyle='#fff';q.lineWidth=ow;q.stroke();
 txt(q,u.c,px+2,py+2-th*0.12,fs,800,'#fff');let rw=pw,rh=ph,bx,by;const rot=dr==='l'||dr==='r';if(rot){rw=ph;rh=pw}
 if(rot){bx=dr==='r'?tx+lw*1.5:tx-lw*1.5-rw;by=ty_-rh/2}else{bx=tx-rw/2;by=dr==='d'?ty_+lw*1.5:ty_-lw*1.5-rh}
 bx=Math.min(Math.max(4,bx),x.canvas.width-4-rw);by=Math.min(Math.max(4,by),x.canvas.height-4-rh);bx=Math.floor(bx);by=Math.floor(by);
 if(rot){x.save();x.translate(bx,by+rh);x.rotate(-Math.PI/2);x.drawImage(p,0,0);x.restore()}else x.drawImage(p,bx,by)}
function cover(x,im,b,fx,fy){const w=b[2]-b[0],h=b[3]-b[1],iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,s=Math.max(w/iw,h/ih);
 const W2=Math.max(w,Math.round(iw*s)),H2=Math.max(h,Math.round(ih*s)),ox=Math.floor((W2-w)*fx),oy=Math.floor((H2-h)*fy);const sx=iw/W2,sy=ih/H2;
 x.drawImage(im,ox*sx,oy*sy,w*sx,h*sy,b[0],b[1],w,h)}
function clipR(x,b,r,fn){x.save();rr(x,b[0],b[1],b[2]-b[0],b[3]-b[1],r);x.clip();fn();x.restore()}
async function draw(u,updated){const j=await load();const P=j.units[u.c];if(!P)throw new Error('no poster');const m=j.meta,L=m.lay[u.t];
 if(!fontsP)fontsP=E.fonts().catch(()=>{});const plan=P.pk.split('|')[0],pi=m.plans_img[plan];
 const sc=P.sc||'ho';const srcs=[BASE+'img/poster/bg-'+u.t.toLowerCase()+(sc==='ho'?'':'-hqv')+'.webp?v=2',BASE+'img/'+pi[0],BASE+'img/'+P.pe[0],BASE+'img/'+P.ph[0][0],BASE+'img/'+P.ph[1][0],BASE+'img/poster/aerial-labels'+(sc==='ho'?'':'-'+sc)+'.png?v=2',BASE+'img/poster/code-glyphs.png'];
 const [bg,pl,pe,p0,p1,al,gl]=await Promise.all(srcs.map(E.img).concat([fontsP]));
 const c=E.canvas(m.W,m.H),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bg,0,0,m.W,m.H);
 // bản đồ to: mũi tên + chấm + nhãn, mờ dần ở mép trên như ảnh nền, nằm dưới khung giá
 {const ag=(m.aer&&m.aer[sc])||[m.ay0,m.ah];const a=E.canvas(m.W,ag[1]),ax=a.getContext('2d');drawOps(ax,P.ae,u);ax.drawImage(al,0,0);ax.globalCompositeOperation='destination-in';const g=ax.createLinearGradient(0,0,0,260);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');ax.fillStyle=g;ax.fillRect(0,0,m.W,ag[1]);
  x.save();x.beginPath();x.rect(0,0,m.W,m.H);const b=L.info;rr(x,b[0],b[1],b[2]-b[0],b[3]-b[1],22,1);x.clip('evenodd');x.drawImage(a,0,ag[0]);x.restore()}
 {const g=x.createLinearGradient(0,m.H-140,0,m.H);g.addColorStop(0,'rgba(4,20,24,0)');g.addColorStop(1,'rgba(4,20,24,'+(170/255)+')');x.fillStyle=g;x.fillRect(0,m.H-140,m.W,140);
  txt(x,'Phối cảnh, mặt bằng và ảnh nội thất mang tính minh họa theo tài liệu chủ đầu tư.',48,m.H-44,22,400,'rgba(255,255,255,'+(220/255)+')')}
 // mặt bằng CĐT, tô đỏ đúng căn
 {const pc=E.canvas(pi[1],pi[2]),px=pc.getContext('2d');px.drawImage(pl,0,0);drawOps(px,j.plans[P.pk],u);const b=L.plan;clipR(x,b,24,()=>x.drawImage(pc,b[0],b[1],b[2]-b[0],b[3]-b[1]))}
 txt(x,'Mặt bằng tầng '+(plan==='plan_P_floor5'?'5':'điển hình 6-30')+' tòa '+u.t+' (CĐT)',L.cap[0],L.cap[1],24,600,'rgb(235,248,245)');
 // ảnh nội thất + ảnh view
 [[p0,P.ph[0],L.ph0],[p1,P.ph[1],L.ph1]].forEach(([im,ph,b])=>{clipR(x,b,24,()=>{cover(x,im,b,ph[2],ph[3]);sharpen(c,b[0],b[1],b[2]-b[0],b[3]-b[1],.4)});
  const cx=b[0]+16,cy=b[3]-56;x.font=FONT(600,22);const tw=x.measureText(ph[1]).width;rr(x,cx,cy,tw+28,40,20);x.fillStyle='rgba(10,40,45,'+(175/255)+')';x.fill();txt(x,ph[1],cx+14,cy+7,22,600,'#fff')});
 // phối cảnh + chấm
 {const b=L.persp,w=b[2]-b[0],h=b[3]-b[1],e=P.pe;clipR(x,b,24,()=>{x.drawImage(pe,e[1],e[2],e[3],e[4],b[0],b[1],w,h);sharpen(c,b[0],b[1],w,h,.5);
   const mx=b[0]+e[5],my=b[1]+e[6],H_=h*.30,W_=w*.13;path(x,[[mx,my],[mx-W_,my+H_],[mx+W_,my+H_]],1);x.fillStyle='rgba(255,214,90,'+(105/255)+')';x.fill();
   x.strokeStyle='rgba(255,225,120,'+(200/255)+')';x.lineWidth=3;path(x,[[mx,my],[mx-W_,my+H_]]);x.stroke();path(x,[[mx,my],[mx+W_,my+H_]]);x.stroke();
   const r=15;x.fillStyle='rgba(226,32,26,'+(80/255)+')';x.beginPath();x.arc(mx,my,r+9,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(mx,my,r,0,7);x.fill();x.fillStyle='rgb(226,32,26)';x.beginPath();x.arc(mx,my,r-5,0,7);x.fill()})}
 // mã căn (chữ Canela dựng sẵn)
 {const G=m.glyph;let tw=0;for(const ch of u.c)tw+=G.adv[G.chars.indexOf(ch)]||0;let X=L.code[0]-tw/2;const Y=L.code[1];
  for(const ch of u.c){const i=G.chars.indexOf(ch);if(i<0)continue;x.drawImage(gl,i*G.gw,0,G.gw,G.gh,X-G.pad,Y-G.pad,G.gw,G.gh);X+=G.adv[i]}}
 // thông tin + giá theo bảng hàng đang mở
 {const vals=[u.k.replace('Studio+','Studio +'),P.hu,u.a.toFixed(2).replace('.',',')+' m²',u.v+(u.v2?' & '+u.v2:''),ty(price(u.p,'95')),ty(price(u.p,'td')),ty(price(u.p,'nh'))];
  vals.forEach((v,i)=>{const bold=i>=5;let w=bold?800:600,s=bold?35:33;x.font=FONT(w,s);if(x.measureText(v).width>400){w=600;s=27;x.font=FONT(w,s)}
   const vw=x.measureText(v).width;txt(x,v,L.rx[1]-vw,L.rows[i]-(bold?2:0),s,w,bold?'rgb(255,233,170)':'#fff')});
  const d=(updated||'').split('-').reverse().join('/');txt(x,'Giá đã gồm VAT, chưa gồm 2% KPBT. Bảng hàng '+d+'.',L.note[0],L.note[1],21,400,'rgb(200,228,224)')}
 return c}
root.PB_POSTER={draw,has,load,price,_env:E};
})(typeof window!=='undefined'?window:globalThis);
