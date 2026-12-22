/* Ảnh "Bài toán cho thuê" theo căn đang chọn, để gửi khách qua Zalo. */
(function(){
const F=window.PB_FMT;
const C={deep:'#123b3b',gold:'#c8a66a',goldl:'#e9d3a6',bg:'#f6f4ef',ink:'#16302f',mute:'#617370',line:'#e4ded2',ok:'#2f7d5f',red:'#b3261e',card:'#ffffff'};
const FONT='"Be Vietnam Pro", Arial, sans-serif', SERIF='"Playfair Display", Georgia, serif';
const money=n=>{const s=n<0?'−':'',a=Math.abs(n);return s+(a>=1e9?(a/1e9).toLocaleString('vi-VN',{maximumFractionDigits:2})+' tỷ':Math.round(a/1e6).toLocaleString('vi-VN')+' triệu')};
const vnd=n=>(n<0?'−':'')+Math.round(Math.abs(n)).toLocaleString('vi-VN')+' đ';
function calc(u,v,occ){const price=u.p,loan=price*v.loan/100,own=price-loan,interest=loan*v.rate/100,rev=v.rent*365*occ/100,netop=rev*(1-v.op/100),cash=netop-interest;
  return {price,loan,own,interest,rev,netop,cash,yld:netop/price*100,roe:own?cash/own*100:0}}
function wrap(x,t,w){const ws=t.split(' ');const o=[];let l='';for(const s of ws){const z=l?l+' '+s:s;if(x.measureText(z).width>w&&l){o.push(l);l=s}else l=z}if(l)o.push(l);return o}
async function render(u,v,adv){
  await (document.fonts&&document.fonts.ready);
  const W=1080,P=56,IW=W-P*2,H=1900;const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');if(!x.roundRect)x.roundRect=function(a,b,c,d){this.rect(a,b,c,d)};
  const r=calc(u,v,v.occ);
  x.fillStyle=C.bg;x.fillRect(0,0,W,H);x.fillStyle=C.deep;x.fillRect(0,0,W,300);
  x.fillStyle=C.goldl;x.font=`600 26px ${FONT}`;x.fillText('PRIMA BAY · BÀI TOÁN CHO THUÊ',P,78);
  x.fillStyle='#fff';x.font=`500 66px ${SERIF}`;x.fillText('Căn '+u.c,P,165);
  x.fillStyle='#cfe0dc';x.font=`400 28px ${FONT}`;x.fillText(`${u.k} · ${u.a} m² · Tòa ${u.t} · Tầng ${u.f}${u.v?' · View '+[u.v,u.v2].filter(Boolean).join(' + '):''}`,P,215);
  x.fillStyle=C.goldl;x.font=`600 30px ${FONT}`;x.fillText('Giá niêm yết (gồm VAT): '+vnd(u.p),P,262);
  let y=340;
  x.fillStyle=C.ink;x.font=`700 30px ${FONT}`;x.fillText('Giả định',P,y);y+=18;
  const asm=[['Giá thuê',vnd(v.rent)+'/đêm'],['Công suất lấp đầy',v.occ+'%'],['Vay ngân hàng',v.loan+'% giá căn'],['Lãi vay',v.rate+'%/năm'],['Chi phí vận hành',v.op+'% doanh thu']];
  x.font=`400 27px ${FONT}`;asm.forEach(([k,val])=>{y+=46;x.fillStyle=C.mute;x.fillText(k,P,y);x.fillStyle=C.ink;x.textAlign='right';x.fillText(val,W-P,y);x.textAlign='left'});
  y+=50;
  const box=(bx,by,bw,label,val,sub,col)=>{x.fillStyle=C.card;x.beginPath();x.roundRect(bx,by,bw,150,22);x.fill();x.strokeStyle=C.line;x.stroke();
    x.fillStyle=C.mute;x.font=`500 24px ${FONT}`;x.fillText(label,bx+26,by+44);x.fillStyle=col||C.ink;x.font=`700 44px ${FONT}`;x.fillText(val,bx+26,by+100);
    if(sub){x.fillStyle=C.mute;x.font=`400 21px ${FONT}`;x.fillText(sub,bx+26,by+132)}};
  const bw=(IW-20)/2;
  box(P,y,bw,'Vốn tự có cần chuẩn bị',money(r.own),vnd(r.own));box(P+bw+20,y,bw,'Khoản vay',money(r.loan),vnd(r.loan));y+=170;
  box(P,y,bw,'Doanh thu cho thuê/năm',money(r.rev),money(r.rev/12)+'/tháng');box(P+bw+20,y,bw,'Sau chi phí vận hành/năm',money(r.netop),money(r.netop/12)+'/tháng');y+=170;
  box(P,y,bw,'Lãi vay/năm',money(r.interest),money(r.interest/12)+'/tháng');box(P+bw+20,y,bw,'Dòng tiền ròng/năm',money(r.cash),money(r.cash/12)+'/tháng',r.cash>=0?C.ok:C.red);y+=190;
  x.fillStyle=C.ink;x.font=`700 30px ${FONT}`;x.fillText('Theo công suất lấp đầy',P,y);y+=24;
  const cols=[P,P+220,P+480,P+760];const hd=['Lấp đầy','Doanh thu/năm','Dòng tiền ròng/năm','Lợi suất'];
  x.fillStyle=C.deep;x.beginPath();x.roundRect(P,y,IW,58,12);x.fill();x.fillStyle='#fff';x.font=`600 23px ${FONT}`;hd.forEach((h,i)=>x.fillText(h,cols[i]+18,y+38));y+=58;
  [50,58,65,72].forEach((o,i)=>{const s=calc(u,v,o);x.fillStyle=o===v.occ?'#fbf3e3':(i%2?'#fff':'#faf8f4');x.fillRect(P,y,IW,62);
    x.font=`${o===v.occ?700:400} 26px ${FONT}`;x.fillStyle=C.ink;x.fillText(o+'%',cols[0]+18,y+41);x.fillText(money(s.rev),cols[1]+18,y+41);
    x.fillStyle=s.cash>=0?C.ok:C.red;x.fillText(money(s.cash),cols[2]+18,y+41);x.fillStyle=C.ink;x.fillText(s.yld.toFixed(1)+'%/năm',cols[3]+18,y+41);y+=62});
  y+=20;x.fillStyle=C.mute;x.font=`400 21px ${FONT}`;wrap(x,'Lợi suất = doanh thu sau chi phí vận hành / giá niêm yết. Dòng tiền ròng = doanh thu sau vận hành − lãi vay (chưa tính trả gốc).',IW).forEach(t=>{y+=30;x.fillText(t,P,y)});
  x.fillStyle=C.deep;x.fillRect(0,H-250,W,250);
  x.fillStyle=C.goldl;x.font=`600 22px ${FONT}`;x.fillText('TƯ VẤN VIÊN',P,H-195);
  x.fillStyle='#fff';x.font=`500 44px ${SERIF}`;x.fillText(adv.name,P,H-140);
  x.font=`700 34px ${FONT}`;x.fillText('☎ '+F.phone(adv.phone)+'  ·  Zalo',P,H-92);
  x.fillStyle='#9fb7b3';x.font=`400 19px ${FONT}`;x.fillText('Giả định minh họa, không phải cam kết lợi nhuận của chủ đầu tư.',P,H-36);
  return cv;
}
function text(u,v,adv){const r=calc(u,v,v.occ);
  return `BÀI TOÁN CHO THUÊ – CĂN ${u.c} PRIMA BAY
${u.k} · ${u.a} m² · Giá niêm yết ${vnd(u.p)}
Giả định: thuê ${vnd(v.rent)}/đêm, lấp đầy ${v.occ}%, vay ${v.loan}% lãi ${v.rate}%/năm, vận hành ${v.op}%
• Vốn tự có: ${money(r.own)} (${vnd(r.own)})
• Doanh thu/năm: ${money(r.rev)}
• Sau vận hành/năm: ${money(r.netop)}
• Lãi vay/năm: ${money(r.interest)}
• Dòng tiền ròng/năm: ${money(r.cash)} (~${money(r.cash/12)}/tháng)
• Lợi suất trên giá: ${r.yld.toFixed(1)}%/năm
Theo lấp đầy: ${[50,58,65,72].map(o=>o+'% → '+money(calc(u,v,o).cash)).join(' | ')}
(Giả định minh họa, không phải cam kết lợi nhuận của CĐT)
Tư vấn: ${adv.name} – ${F.phone(adv.phone)}`}
async function save(u,v,adv,toast){const cv=await render(u,v,adv);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const name=`cho-thue-${u.c}.png`,file=new File([blob],name,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){try{await navigator.share({files:[file],title:'Bài toán cho thuê căn '+u.c});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast&&toast('Đã lưu ảnh '+name)}
window.PB_RENT={money,save,text};
})();
