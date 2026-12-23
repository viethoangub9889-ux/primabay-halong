"""Cập nhật data/units.json từ file PRIMA BAY_GHC.xlsx của CĐT.
Quy tắc (Hoàng): giỏ hàng trong file chỉ là MỘT PHẦN quỹ căn -> giữ căn cũ, thêm căn mới,
bỏ căn có tên Đại lý (đã bán). Giá đổi mà không rõ lý do -> KHÔNG tự đổi, ghi vào báo cáo để hỏi.
Dùng: python3 scripts/build_units.py ghc.xlsx [ngay_file]  -> in báo cáo thay đổi."""
import json,sys,os,openpyxl,re,collections,datetime
sys.path.insert(0,os.path.dirname(__file__))
from parse_ghc import num
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA=os.path.join(ROOT,'data','units.json')
# Studio+ = căn tô màu cam trên mặt bằng CĐT (anh Hoàng 23/12/2026): trục P2-10, M1-21, M2-27.
# Trục P1-19 (41-42 m², tô hồng) là Studio dù trên 38 m². Không còn xếp Studio+ theo diện tích.
STUDIO_PLUS={'P2-10','M1-21','M2-27'}
def kind(k,a,c=None):
    k=k.strip()
    if k!='Studio': return k
    if c is None: return 'Studio+' if a and a>=38 else k
    return 'Studio+' if re.sub(r'-\w+-','-',c,count=1) in STUDIO_PLUS else k
GIO='Giỏ hàng chung (GHC)'
def axis(c): return re.sub(r'-\w+-','-',c,count=1)
def fi(f): return 13.0 if f=='12A' else float(f)
def plan(u): return 'P_floor5' if u['t']=='P' and u['f']=='05' else u['t']+'_typical'
def chican(o,units):
    """Chỉ căn cho căn mới (anh Hoàng 16/12/2026: tự làm luôn): view, chấm đỏ phối cảnh (nội suy theo trục căn
    cùng tòa-số căn), ô trên mặt bằng (lấy từ căn cùng trục, cùng loại mặt bằng). Thiếu căn cùng trục -> trả về lý do."""
    L=[u for u in units.values() if u is not o and axis(u['c'])==axis(o['c']) and u.get('loc')]
    if not L: return 'chưa có căn nào cùng trục '+axis(o['c'])+' để làm chỉ căn'
    o['v']=collections.Counter(u['v'] for u in L).most_common(1)[0][0]
    v2=[u['v2'] for u in L if u.get('v2')]
    if v2: o['v2']=collections.Counter(v2).most_common(1)[0][0]  # view phụ (vd trục 23 tòa M: hồ + biển, bến du thuyền, anh Hoàng 22/12)
    im=collections.Counter(u['loc'][2] for u in L).most_common(1)[0][0];L2=[u for u in L if u['loc'][2]==im]
    f=fi(o['f']);mf=sum(fi(u['f']) for u in L2)/len(L2)
    xy=[]
    for k in (0,1):
        my=sum(u['loc'][k] for u in L2)/len(L2);d=sum((fi(u['f'])-mf)**2 for u in L2)
        sl=sum((fi(u['f'])-mf)*(u['loc'][k]-my) for u in L2)/d if d else 0
        if not d:  # 1 căn cùng trục: lấy độ dốc theo tầng của cả ảnh phối cảnh
            A=[u for u in units.values() if u.get('loc') and u['loc'][2]==im]
            g=collections.defaultdict(list)
            for u in A: g[axis(u['c'])].append(u)
            n=dd=0
            for G in g.values():
                if len(G)<2: continue
                gf=sum(fi(u['f']) for u in G)/len(G);gy=sum(u['loc'][k] for u in G)/len(G)
                n+=sum((fi(u['f'])-gf)*(u['loc'][k]-gy) for u in G);dd+=sum((fi(u['f'])-gf)**2 for u in G)
            sl=n/dd if dd else 0
        xy.append(round(my+sl*(f-mf),4))
    o['loc']=xy+[im]
    P=[u for u in L if u.get('pf') and u['pf'][0]==plan(o)]
    if not P: return 'chưa có ô mặt bằng '+plan(o)+' cho trục '+axis(o['c'])
    o['pf']=list(P[0]['pf'])
def main(path,stamp=None):
    db=json.load(open(DATA,encoding='utf8'))
    units={u['c']:u for u in db['units']}
    wb=openpyxl.load_workbook(path)
    seen=set();sold=[];added=[];pchg=[];dl={};thieu=[]
    for ws in wb.worksheets:
        for r in ws.iter_rows(min_row=2,values_only=True):
            if not r or not r[4]: continue
            c=str(r[4]).strip()
            if not re.match(r'^[PM]\d-',c): continue
            seen.add(c)
            if r[9] not in (None,'') and str(r[9]).strip():
                dl[c]=str(r[9]).strip()
                if c in units: sold.append(c); del units[c]
                continue
            p=r[8]
            if not p: continue
            p=int(round(p)) if isinstance(p,(int,float)) else int(str(p).replace(',','').replace('.','').strip())
            a=num(r[6])
            if c in units:
                if units[c]['p']!=p: pchg.append((c,units[c]['p'],p))
            elif c not in db.get('soldLog',[]):
                units[c]={'c':c,'t':c[0],'f':c.split('-')[1],'k':kind(str(r[5]),a,c),'a':a,'p':p,'v':''}
                added.append(c)
    for c in added:
        why=chican(units[c],units)
        if why: thieu.append((c,why))
    today=stamp or datetime.date.today().isoformat()
    # Tin cho thông báo điện thoại: ai bán, ở giỏ nào; căn mới thêm (nl=1: chưa làm được chỉ căn)
    ev=[{'k':'ban','c':c,'dl':dl.get(c,''),'g':GIO,'d':today} for c in sold]
    ev+=[dict({'k':'them','c':c,'g':GIO,'d':today},**({'nl':1} if c in dict(thieu) else {})) for c in added]
    db['ev']=(db.get('ev',[])+ev)[-80:]
    db['dl']=dict(sorted({**db.get('dl',{}),**dl}.items()))
    moi={c for c,_ in thieu}  # giữ căn thiếu chỉ căn từ lần trước (trước đây mỗi lần chạy bị xoá mất)
    db['thieu']=[t for t in db.get('thieu',[]) if t['c'] in units and t['c'] not in moi and not units[t['c']].get('loc')]+[{'c':c,'ly_do':w} for c,w in thieu if c in units]
    db['soldLog']=sorted(set(db.get('soldLog',[])+sold))
    db['units']=sorted(units.values(),key=lambda u:u['c'])
    if stamp: db['updated']=stamp
    db['pending']=[{'c':c,'old':o,'new':n} for c,o,n in pchg]
    json.dump(db,open(DATA,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print(f'Còn {len(units)} căn. Bán mới: {len(sold)} {sold}. Thêm mới: {len(added)} {added}. Thiếu dữ liệu chỉ căn: {thieu}. Giá thay đổi (chưa áp dụng, cần anh Hoàng duyệt): {len(pchg)} {pchg}')
    return sold,added,pchg
if __name__=='__main__': main(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else None)
