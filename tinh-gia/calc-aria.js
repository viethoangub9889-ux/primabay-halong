/* Công thức Aria Bay theo phiếu tính giá CĐT "PTG theo CSBH từ ngày 16.04.2026 - Aria bay sk 18.4".
   Cần PB (calc.js) nạp trước để dùng chung workday/addDays. */
(function(g){
const R=Math.round, PB=g.PB;
const CSBH='CSBH từ 16/04/2026';
const LSD='Ưu đãi 2% ổn định lãi suất (cọc từ 15/4/26)';
const METHODS=[
 {id:'95',name:'Thanh toán sớm 95%',short:'Sớm 95%',lsd:.02,ck:.16,desc:'Ưu đãi 2% + CK 16%',r:1},
 {id:'50',name:'Thanh toán sớm 50%',short:'Sớm 50%',lsd:.02,ck:.10,desc:'Ưu đãi 2% + CK 10%',r:1},
 {id:'td',name:'Thanh toán theo tiến độ',short:'Tiến độ',lsd:.02,ck:.04,desc:'Ưu đãi 2% + CK 4%',r:0},
 {id:'nh',name:'Vay ngân hàng (không chọn ổn định lãi suất)',short:'Vay NH · ưu đãi 2%',lsd:.02,ck:0,desc:'Ưu đãi 2%, không chọn ổn định LS',r:1,loan:1,lsdLabel:'Ưu đãi 2% (không chọn ổn định lãi suất)'},
 {id:'nh0',name:'Vay ngân hàng (không ưu đãi 2%)',short:'Vay NH · không 2%',lsd:0,ck:0,desc:'Không chiết khấu',r:1,loan:1}
];
function price(list,mid){
  const m=METHODS.find(x=>x.id===mid)||METHODS[0];
  const rr=m.r?R:(x=>x);
  const pre=list/1.1;
  const lsd=m.lsd?rr(pre*m.lsd):0;
  const ck=m.ck?rr((pre-lsd)*m.ck):0;
  const net=pre-lsd-ck, vat=net*0.1, withVat=net+vat, kpbt=net*0.02, total=withVat+kpbt;
  const lines=[];
  if(lsd)lines.push([m.lsdLabel||LSD,lsd]);
  if(ck)lines.push(['Chiết khấu '+m.short.toLowerCase()+' '+R(m.ck*100)+'%',ck]);
  return {m,list,pre,eb:0,ck,rf:0,lsd,net,vat,withVat,kpbt,total,lines,proj:'ar'};
}
function schedule(p,d0,ttdc){
  const G=p.withVat, id=p.m.id, rows=[], addDays=PB.addDays;
  const add=(n,pct,amt,date,note,extra)=>rows.push(Object.assign({n,pct,amt,date,note},extra||{}));
  const paid=()=>rows.reduce((s,r)=>s+(r.amt||0),0);
  add('Tiền đặt chỗ','',ttdc,d0,'Ký thỏa thuận đặt cọc (TTĐC), khấu trừ vào Đợt 1');
  const d1=PB.workday(d0,7);
  add('Đợt 1','10%',R(0.1*G)-ttdc,d1,'Trong 7 ngày làm việc kể từ ngày ký TTĐC, ký HĐMB');
  const L9='Theo thông báo bàn giao, CĐT trả lãi 9%/năm đến khi gửi thông báo cung cấp hồ sơ cấp GCN';
  if(id==='95'){
    add('Đợt 2','85%',R(0.85*G),addDays(d1,20),'Đợt 1 + 20 ngày');
    add('Đợt 3','KPBT + VAT của 5%',p.kpbt+p.vat*0.05,null,'Theo thông báo bàn giao');
    add('Đợt 4','5% chưa VAT',p.net*0.05,null,L9);
    add('Đợt 5','5% chưa VAT',0,null,'Thông báo cấp GCN, khấu trừ khoản 5% đã đóng',{ded:true});
  }else if(id==='50'){
    let d=addDays(d1,20);add('Đợt 2','40%',R(0.4*G),d,'Đợt 1 + 20 ngày');
    d=addDays(d,60);add('Đợt 3','10%',R(0.1*G),d,'Đợt 2 + 60 ngày');
    d=addDays(d,60);add('Đợt 4','10%',R(0.1*G),d,'Đợt 3 + 60 ngày');
    add('Đợt 5','25% + KPBT + VAT của 5%',R(0.25*G)+p.kpbt+p.vat*0.05,null,'Theo thông báo bàn giao');
    add('Đợt 6','5% chưa VAT',p.net*0.05,null,L9);
    add('Đợt 7','5% chưa VAT',0,null,'Thông báo cấp GCN, khấu trừ khoản 5% đã đóng',{ded:true});
  }else if(id==='td'){
    let d=d1;const st=[[30,.1],[30,.1],[60,.05],[60,.05],[60,.05],[90,.05],[90,.05],[90,.05],[90,.05],[120,.05]];
    st.forEach((s,i)=>{d=addDays(d,s[0]);add('Đợt '+(i+2),R(s[1]*100)+'%',R(s[1]*G),d,'Đợt '+(i+1)+' + '+s[0]+' ngày')});
    add('Đợt 12','25% + KPBT + VAT của 5%',R(0.25*G+p.kpbt+p.vat*0.05),null,'Theo thông báo bàn giao');
    add('Đợt 13','5% chưa VAT',p.total-paid(),null,L9);
    add('Đợt 14','5% chưa VAT',0,null,'Thông báo cấp GCN, khấu trừ từ Đợt 13',{ded:true});
  }else{ // vay NH
    let d=addDays(d1,30);add('Đợt 2','10%',R(0.1*G),d,'Đợt 1 + 30 ngày');
    d=addDays(d,30);add('Đợt 3','10%',R(0.1*G),d,'Đợt 2 + 30 ngày');
    d=addDays(d,45);add('Đợt 4','65%',R(0.65*G),d,'Ngân hàng giải ngân, hỗ trợ lãi suất tối đa 65% trong 24 tháng · trong 45 ngày kể từ Đợt 3',{bank:true});
    add('Đợt 5','KPBT + VAT của 5%',p.kpbt+p.vat*0.05,null,'Thông báo bàn giao nhà');
    add('Đợt 6','5% chưa VAT',p.net*0.05,null,'Thông báo cấp GCN, ngân hàng giải ngân (không hỗ trợ lãi suất)',{bank:true});
  }
  return rows;
}
g.AR={METHODS,price,schedule,CSBH,workday:PB.workday,addDays:PB.addDays};
})(typeof window!=='undefined'?window:globalThis);
