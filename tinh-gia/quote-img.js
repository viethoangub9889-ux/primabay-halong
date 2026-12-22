/* Vẽ phiếu báo giá thành ảnh PNG (1080px ngang) để gửi khách qua Zalo. */
(function(){
const F=window.PB_FMT;
const C={teal:'#1d5352',deep:'#123b3b',gold:'#c8a66a',goldl:'#e9d3a6',bg:'#f6f4ef',ink:'#16302f',mute:'#617370',line:'#e4ded2',ok:'#2f7d5f',red:'#e0261b'};
const FONT='"Be Vietnam Pro", Arial, sans-serif', SERIF='"Playfair Display", Georgia, serif';
const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
function wrap(ctx,text,maxW){const w=text.split(' ');const out=[];let line='';for(const x of w){const t=line?line+' '+x:x;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=x}else line=t}if(line)out.push(line);return out}
async function render(u,p,rows,adv){
  await (document.fonts&&document.fonts.ready);
  const W=1080,P=56,IW=W-P*2;
  const shown=rows, AR=p.proj==='ar', nL=p.lines?p.lines.length:1+(p.ck?1:0)+(p.rf?1:0);
  const yrs={},ybk={};let tbg=0,bbg=0;const LN=rows.some(r=>r.bank);for(const r of rows){if(!r.amt||r.ded)continue;if(r.date){const k=r.date.getFullYear();yrs[k]=(yrs[k]||0)+r.amt;if(r.bank)ybk[k]=(ybk[k]||0)+r.amt}else{tbg+=r.amt;if(r.bank)bbg+=r.amt}}
  const yl=Object.keys(yrs).sort().map(k=>['Năm '+k,yrs[k],0,ybk[k]||0]);if(tbg)yl.push(['Khi bàn giao / cấp sổ',tbg,1,bbg]);
  const step=e=>LN?100:(e[2]?78:56), yh=yl.reduce((t,e)=>t+step(e),0);
  const H=480+(AR?0:620)+0+150+ nL*52+6*52+40 + 90+shown.length*84+70 +(116+yh+56+62)+235;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  x.fillStyle=C.bg;x.fillRect(0,0,W,H);
  // header
  x.fillStyle=C.deep;x.fillRect(0,0,W,450);const T=120;
  x.fillStyle=C.goldl;x.font=`600 26px ${FONT}`;x.fillText(AR?'ARIA BAY':'PRIMA BAY · HALONG MARINA, BÃI CHÁY',P,74+T);
  x.fillStyle='#fff';x.font=`500 64px ${SERIF}`;x.fillText('Báo giá căn '+u.c,P,152+T);
  x.fillStyle='#cfe0dc';x.font=`400 28px ${FONT}`;x.fillText(`${u.k} · Tòa ${u.t} · Tầng ${u.f} · ${u.a} m² thông thủy${u.v?' · View '+[u.v,u.v2].filter(Boolean).join(' + '):''}`,P,202+T);
  x.fillStyle=C.goldl;x.font=`600 26px ${FONT}`;x.fillText(p.m.name.toUpperCase()+(p.rf?' + GIỚI THIỆU 2%':''),P,262+T);
  x.fillStyle='#fff';x.font=`700 46px ${FONT}`;x.fillText(F.vnd(p.total)+' đ',P,312+T);
  const save=u.p+u.p/1.1*0.02-p.total;
  if(save>0){x.textAlign='right';x.fillStyle='#9fe3c4';x.font=`600 26px ${FONT}`;x.fillText('Tiết kiệm ≈ '+F.tr(save),W-P,312+T);x.textAlign='left'}
  let y=480;
  if(!AR){const VI={'Hồ nhạc nước':['lake-marina-bay','View hồ nhạc nước'],'Biển & bến du thuyền':['official_09_view_ben_du_thuyen','View vịnh và bến du thuyền']}[u.v]||['official_05_view_ban_cong_huong_vinh','Phối cảnh hướng hồ và vịnh'];
   const KN=u.k==='Studio+'?'Studio':u.k,NT={'Studio':[['nt-studio-1','Ngủ, sinh hoạt, bếp'],['nt-studio-2','Giường và bàn ăn'],['studio-3','Phòng ngủ view vịnh'],['nt-studio-4','Phòng tắm']],'2PN':[['nt-2pn-01','Phòng khách view vịnh'],['nt-2pn-05','Phòng ngủ master'],['nt-2pn-02','Phòng khách và bếp'],['nt-2pn-08','Phòng ngủ 2 view vịnh']],'3PN':[['3pn-1','Phòng khách'],['3pn-2','Ban công view hồ và vịnh']]}[KN]||[];
   const [iv,...ins]=await Promise.all([load('../img/tongquan/'+VI[0]+'.webp'),...NT.map(n=>load('../img/canmau/'+n[0]+'.webp'))]);
   const tag=(t,tx,ty,fs)=>{fs=fs||22;x.font=`600 ${fs}px ${FONT}`;const w=x.measureText(t).width;const th=fs+18;x.fillStyle='rgba(18,59,59,.82)';x.beginPath();x.roundRect(tx,ty,w+2*fs*.6,th,th/2);x.fill();x.fillStyle='#fff';x.fillText(t,tx+fs*.6,ty+th*.68)};
   const pic=(im,bh,t)=>{const s=Math.max(IW/im.width,bh/im.height),dw=im.width*s,dh=im.height*s;x.save();x.beginPath();x.roundRect(P,y,IW,bh,22);x.clip();x.drawImage(im,P+(IW-dw)/2,y+(bh-dh)/2,dw,dh);x.restore();tag(t,P+16,y+bh-56);y+=bh+12};
   // Khung lưới gọn 3 cột: ảnh view chiếm 2 ô đầu, nội thất ở các ô còn lại (tối đa 2 hàng).
   const gi=NT.map((n,i)=>[ins[i],n[1]]).filter(e=>e[0]),G=10,cw=(IW-2*G)/3,rh=250;
   const cell=(im,cx,cy,w,h,t,fy)=>{const s=Math.max(w/im.width,h/im.height),dw=im.width*s,dh=im.height*s;x.save();x.beginPath();x.roundRect(cx,cy,w,h,16);x.clip();x.drawImage(im,cx+(w-dw)/2,cy+(h-dh)*(fy||.5),dw,dh);x.restore();tag(t,cx+10,cy+h-40,17)};
   let rows=0;if(iv){cell(iv,P,y,2*cw+G,rh,VI[1],.62);rows=1;if(gi[0])cell(gi[0][0],P+2*(cw+G),y,cw,rh,gi[0][1]);const r2=gi.slice(1,4);if(r2.length){const w2=(IW-(r2.length-1)*G)/r2.length;r2.forEach(([im,t],k)=>cell(im,P+k*(w2+G),y+rh+G,w2,rh,t));rows=2}}
   else gi.slice(0,6).forEach(([im,t],k)=>{cell(im,P+(k%3)*(cw+G),y+Math.floor(k/3)*(rh+G),cw,rh,t);rows=Math.floor(k/3)+1});
   if(rows)y+=rows*(rh+G);
   if(iv||gi.length){x.fillStyle=C.mute;x.font=`400 22px ${FONT}`;x.fillText('Ảnh minh họa của CĐT: phối cảnh dự án và nội thất căn mẫu '+KN+' Prima Bay.',P,y+20);y+=44;}}
  // location image
  if(false&&u.loc){const im=await load('../img/chican/'+u.loc[2]+'.webp');if(im){
    const bh=400,iw=im.width,ih=im.height;const s=Math.max(IW/iw,bh/ih);const dw=iw*s,dh=ih*s;
    let ox=P+IW/2-u.loc[0]*dw, oy=y+bh/2-u.loc[1]*dh; ox=Math.min(P,Math.max(P+IW-dw,ox)); oy=Math.min(y,Math.max(y+bh-dh,oy));
    x.save();x.beginPath();x.roundRect(P,y,IW,bh,22);x.clip();x.drawImage(im,ox,oy,dw,dh);x.restore();
    const dx=ox+u.loc[0]*dw,dy=oy+u.loc[1]*dh;
    x.beginPath();x.arc(dx,dy,22,0,7);x.strokeStyle='rgba(224,38,27,.45)';x.lineWidth=6;x.stroke();
    x.beginPath();x.arc(dx,dy,12,0,7);x.fillStyle=C.red;x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke();
    x.fillStyle=C.mute;x.font=`400 22px ${FONT}`;x.fillText('Chấm đỏ: vị trí tương đối của căn trên phối cảnh (minh họa).',P,y+bh+30);
    y+=bh+40;}}
  // price table
  const row=(l,v,col,b)=>{x.font=`${b?700:400} 26px ${FONT}`;x.fillStyle=b?C.teal:C.ink;x.fillText(l,P+24,y);x.textAlign='right';x.fillStyle=col||(b?C.teal:C.ink);x.fillText(v,W-P-24,y);x.textAlign='left';y+=40};
  const card=(h)=>{x.fillStyle='#fff';x.strokeStyle=C.line;x.lineWidth=2;x.beginPath();x.roundRect(P,y,IW,h,22);x.fill();x.stroke()};
  const n1=5+nL;card(80+n1*40);
  y+=54;x.fillStyle=C.ink;x.font=`700 30px ${FONT}`;x.fillText('Chi tiết giá',P+24,y);y+=48;
  row('Giá niêm yết (gồm VAT)',F.vnd(p.list));
  if(p.lines)p.lines.forEach(([l,v])=>row(l,'− '+F.vnd(v),'#9a7a3f'));
  else{row('Ưu đãi Early Bird 1%','− '+F.vnd(p.eb),'#9a7a3f');
  if(p.ck)row(`Chiết khấu ${p.m.short.toLowerCase()} ${p.m.ck*100}%`,'− '+F.vnd(p.ck),'#9a7a3f');}
  if(p.rf)row('Ưu đãi khách được giới thiệu 2%','− '+F.vnd(p.rf),'#9a7a3f');
  row('Giá sau chiết khấu (chưa VAT)',F.vnd(p.net));
  row('Thuế VAT 10%',F.vnd(p.vat));
  row('Kinh phí bảo trì 2%',F.vnd(p.kpbt));
  row('Tổng giá trị hợp đồng',F.vnd(p.total)+' đ',null,true);
  y+=12;
  // schedule: gọn, nhiều đợt thì chia 2 cột cho phiếu ngắn
  {const two=shown.length>5,n1=two?Math.ceil(shown.length/2):shown.length,RH=two?50:62,cw=two?(IW-72)/2:IW-48,top=y,h=80+n1*RH+16;card(h);
  y+=54;x.fillStyle=C.ink;x.font=`700 30px ${FONT}`;x.fillText('Lịch thanh toán',P+24,y);const y0=y+14;
  shown.forEach((r,i)=>{const c=two&&i>=n1?1:0,k=c?i-n1:i,cx=P+24+c*(cw+24),ry=y0+k*RH,gr=r.ded?'#9aa7a4':null;
    x.strokeStyle=C.line;x.lineWidth=1.5;x.beginPath();x.moveTo(cx,ry+4);x.lineTo(cx+cw,ry+4);x.stroke();
    const fs=two?21:25;x.font=`700 ${fs}px ${FONT}`;x.fillStyle=gr||C.ink;x.fillText(r.n,cx,ry+34);const nw=x.measureText(r.n).width;
    if(r.bank){const bt=two?'NH':'NGÂN HÀNG';x.font=`700 15px ${FONT}`;const bw=x.measureText(bt).width+14;x.fillStyle='#e3f0fb';x.beginPath();x.roundRect(cx+nw+8,ry+16,bw,24,12);x.fill();x.fillStyle='#1f5d8c';x.fillText(bt,cx+nw+15,ry+33)}
    const am=r.ded?'Khấu trừ':F.vnd(r.amt);x.font=`600 ${fs}px ${FONT}`;const aw=x.measureText(am).width;
    x.font=`400 ${two?18:22}px ${FONT}`;x.fillStyle=gr||C.mute;const dt=r.date?F.date(r.date):'Theo thông báo';x.fillText(dt,two?cx+cw-aw-14-x.measureText(dt).width:cx+250+(r.bank?60:0),ry+34);
    x.textAlign='right';x.font=`600 ${fs}px ${FONT}`;x.fillStyle=gr||C.ink;x.fillText(am,cx+cw,ry+34);x.textAlign='left';
    if(!two){x.font=`400 19px ${FONT}`;x.fillStyle=C.mute;x.fillText(wrap(x,(r.pct?r.pct+' · ':'')+r.note,cw)[0],cx,ry+56)}});
  y=top+h+12;}
  y+=36;
  // totals per year
  card(116+yh+56);
  y+=58;x.fillStyle=C.ink;x.font=`700 32px ${FONT}`;x.fillText('Tổng tiền thanh toán theo năm',P+24,y);
  x.textAlign='right';x.fillStyle=C.mute;x.font=`500 21px ${FONT}`;x.fillText('LŨY KẾ',W-P-24,y);x.fillText('SỐ TIỀN',W-P-260,y);x.textAlign='left';y+=58;
  let cum=0;for(const e of yl){const [l,v,bg,b]=e;cum+=v;
    x.font=`600 28px ${FONT}`;x.fillStyle=C.ink;x.fillText(l,P+24,y);
    if(LN){
      const kt='Khách đóng: '+F.vnd(v-b)+' đ';x.font=`700 25px ${FONT}`;const kw=x.measureText(kt).width;
      x.fillStyle='#fdecc8';x.beginPath();x.roundRect(P+20,y+14,kw+28,42,21);x.fill();x.fillStyle='#a3460a';x.fillText(kt,P+34,y+44);
      x.font=`400 20px ${FONT}`;x.fillStyle=C.mute;const nx=P+20+kw+28+16;let nt='Ngân hàng giải ngân '+F.vnd(b);if(bg&&nx+x.measureText(nt+' · theo thông báo CĐT').width<=W-P-24)nt+=' · theo thông báo CĐT';x.fillText(nt,nx,y+42);}
    else if(bg){x.font=`400 20px ${FONT}`;x.fillStyle=C.mute;x.fillText('theo thông báo CĐT',P+24,y+24)}
    x.textAlign='right';x.font=`600 28px ${FONT}`;x.fillStyle=C.ink;x.fillText(F.vnd(v),W-P-260,y);
    x.font=`400 26px ${FONT}`;x.fillStyle=C.mute;x.fillText(F.vnd(cum),W-P-24,y);x.textAlign='left';y+=step(e)}
  x.strokeStyle=C.line;x.lineWidth=1.5;x.beginPath();x.moveTo(P+24,y-30);x.lineTo(W-P-24,y-30);x.stroke();
  x.font=`700 30px ${FONT}`;x.fillStyle=C.teal;x.fillText('Tổng cộng',P+24,y+4);x.textAlign='right';x.fillText(F.vnd(cum)+' đ',W-P-24,y+4);x.textAlign='left';
  y+=82;
  // advisor
  x.fillStyle=C.deep;x.fillRect(0,y,W,H-y);
  let ax=P;if(adv.img){const im=await load(adv.img);if(im){x.save();x.beginPath();x.roundRect(P,y+36,120,150,16);x.clip();const s=Math.max(120/im.width,150/im.height);x.drawImage(im,P+60-im.width*s/2,y+36,im.width*s,im.height*s);x.restore();ax=P+150}}
  x.fillStyle=C.goldl;x.font=`600 24px ${FONT}`;x.fillText('CHUYÊN VIÊN TƯ VẤN',ax,y+66);
  x.fillStyle='#fff';x.font=`500 44px ${SERIF}`;x.fillText(adv.name,ax,y+120);
  x.fillStyle='#fff';x.font=`700 34px ${FONT}`;x.fillText('☎ '+F.phone(adv.phone)+'  ·  Zalo',ax,y+170);
  x.fillStyle='#9fb7b3';x.font=`400 19px ${FONT}`;wrap(x,'Phiếu tạm tính theo chính sách bán hàng hiện hành của CĐT, mang tính tham khảo; giá trị chính thức theo HĐMB.',IW).forEach((t,i)=>x.fillText(t,P,y+236+i*26));
  const out=document.createElement('canvas');out.width=W;out.height=Math.min(H,y+236+26*2+16);out.getContext('2d').drawImage(cv,0,0);return out;
}
async function save(u,p,rows,adv,toast,msg){
  const cv=await render(u,p,rows,adv);
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const name=`bao-gia-${u.c}-${p.m.id}.png`;
  const file=new File([blob],name,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){
    try{await navigator.share(msg?{files:[file],title:'Báo giá căn '+u.c,text:msg}:{files:[file],title:'Báo giá căn '+u.c});msg&&toast&&toast('Tin nhắn đã chép sẵn, dán vào Zalo nếu chưa hiện');return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast&&toast('Đã lưu ảnh '+name+(msg?' và chép sẵn tin nhắn, dán vào Zalo cùng ảnh':', gửi qua Zalo cho khách'));
}
window.PB_IMG={render,save};
})();
