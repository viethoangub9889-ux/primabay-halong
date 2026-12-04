"""Cập nhật quỹ độc quyền trong tinh-gia/index.html.
  python3 scripts/quy.py tht <file THT .xlsx>   -> TỰ cập nhật quỹ THT (YQ): bỏ căn đã bán/khoá, thêm căn mới,
                                                  giá lấy theo bảng hàng CĐT (data/units.json) nếu có; căn không có
                                                  trong bảng CĐT mà giá file THT đổi -> KHÔNG tự đổi, in ra để hỏi anh Hoàng.
  python3 scripts/quy.py srt <file SRT .xlsx>   -> CHỈ BÁO CÁO khác biệt quỹ SRT (XQ), không sửa (quỹ SRT do anh Hoàng chọn căn).
Quy tắc: căn nằm ở cả 2 quỹ thì chỉ để SRT. Không bịa số liệu."""
import sys,os,re,json,collections,openpyxl
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML=os.path.join(ROOT,'tinh-gia','index.html')
UNITS={u['c']:u for u in json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf8'))['units']}
H={'ĐN':'Đông Nam','TN':'Tây Nam','TB':'Tây Bắc','ĐB':'Đông Bắc','ĐN-TN':'Đông Nam – Tây Nam','TN-TB':'Tây Nam – Tây Bắc'}
CODE=re.compile(r'^[PM]\d-\w+-\w+$')
def num(v):
    if v is None: return None
    s=str(v).strip().replace(',','').replace('.0','') if isinstance(v,float) else str(v).strip()
    if isinstance(v,(int,float)): return float(v)
    s=s.replace(' ','')
    if re.match(r'^\d{1,3}([.,]\d{3})+$',s): return float(re.sub(r'[.,]','',s))
    try: return float(s.replace(',','.'))
    except: return None
def fillc(c): return c.fill.fgColor.rgb if c.fill and c.fill.fill_type else None
def get(name):
    s=open(HTML,encoding='utf8').read();i=s.index('const '+name+'=')+len(name)+7
    arr,end=json.JSONDecoder().raw_decode(s[i:]);return s,i,i+end,arr
def put(name,arr):
    s,i,j,_=get(name);s=s[:i]+json.dumps(arr,ensure_ascii=False,separators=(',',':'))+s[j:]
    open(HTML,'w',encoding='utf8').write(s)
# vị trí chấm đỏ trên phối cảnh: nội suy theo trục căn (cùng tòa-block-số căn) trong bảng CĐT
def fi(f): return 13.0 if f=='12A' else float(f)
def axis(c): return re.sub(r'-\w+-','-',c,count=1)
AX=collections.defaultdict(list)
for u in UNITS.values():
    if u.get('loc'): AX[axis(u['c'])].append(u)
SL={}
for k in (0,1):
    n=collections.defaultdict(float);d=collections.defaultdict(float)
    for L in AX.values():
        mf=sum(fi(u['f']) for u in L)/len(L);my=sum(u['loc'][k] for u in L)/len(L)
        for u in L: im=u['loc'][2];n[im]+=(fi(u['f'])-mf)*(u['loc'][k]-my);d[im]+=(fi(u['f'])-mf)**2
    SL[k]={im:(n[im]/d[im] if d[im] else 0) for im in n}
def place(o):
    L=AX.get(axis(o['c']))
    if not L: return
    im=L[0]['loc'][2];f=fi(o['f']);mf=sum(fi(u['f']) for u in L)/len(L)
    o['loc']=[round(sum(u['loc'][k] for u in L)/len(L)+SL[k][im]*(f-mf),4) for k in (0,1)]+[im]
    o['v']=collections.Counter(u['v'] for u in L).most_common(1)[0][0]
def tht(path):
    ws=openpyxl.load_workbook(path,data_only=True)['Quỹ PRIMA THT']
    _,_,_,old=get('YQ');OLD={x['c']:x for x in old};_,_,_,xq=get('XQ');SRT={x['c'] for x in xq}
    new=[];pend=[];seen=set()
    for r in range(1,ws.max_row+1):
        v=ws.cell(r,3).value
        if not v: continue
        c=str(v).strip().rstrip('.')
        if not CODE.match(c): continue
        note=' '.join(str(ws.cell(r,j).value or '') for j in range(14,17))
        if fillc(ws.cell(r,3))=='FFFF0000' or re.search(r'bán|khóa|khoá',note,re.I) or not ws.cell(r,8).value: continue
        if c in SRT or c in seen: continue
        seen.add(c)
        p=num(ws.cell(r,7).value);a=num(ws.cell(r,6).value) if not hasattr(ws.cell(r,6).value,'year') else None
        k=str(ws.cell(r,4).value or '').replace(' ','').replace('góc','').rstrip('-')
        u=UNITS.get(c)
        if u: o={x:u[x] for x in ('c','t','f','k','a','p','v')}
        else:
            o=dict(c=c,t=c[0],f=c.split('-')[1],k=k,a=round(a,2) if a else None,p=int(p) if p else None,v='')
            place(o)
            if c in OLD and OLD[c].get('p') and p and int(p)!=OLD[c]['p']:
                pend.append((c,OLD[c]['p'],int(p)));o['p']=OLD[c]['p']
            if c in OLD and o['a'] is None: o['a']=OLD[c].get('a')
        h=str(ws.cell(r,5).value or '').strip();o['h']=H.get(h,h);o['vt']=str(ws.cell(r,13).value or '').strip()
        if 'CHECK ADMIN' in note.upper(): o['ca']=1
        if not o.get('a') or not o.get('p'): print('THIẾU DỮ LIỆU (CẦN BỔ SUNG):',c,o.get('a'),o.get('p'))
        new.append(o)
    added=[o['c'] for o in new if o['c'] not in OLD];removed=[c for c in OLD if c not in seen]
    if added or removed or [o for o in new if OLD.get(o['c'])!=o]: put('YQ',new)
    print(f'QUỸ THT: {len(new)} căn. Mới thêm: {added}. Đã bỏ (bán/khoá/không còn trong file): {removed}. Giá đổi chưa áp (cần anh Hoàng duyệt): {pend}')
def srt(path):
    ws=openpyxl.load_workbook(path,data_only=True)['Bảng hàng độc quyền SRT']
    _,_,_,xq=get('XQ');OLD={x['c']:x for x in xq}
    top={};blank=0;started=False
    for r in range(1,ws.max_row+1):
        vals=[ws.cell(r,j).value for j in range(1,10)]
        if not any(v not in (None,'') for v in vals):
            blank+=1
            if started and blank>=3: break
            continue
        blank=0;c=str(ws.cell(r,5).value or '').strip()
        if CODE.match(c): started=True;top[c]=(num(ws.cell(r,9).value),fillc(ws.cell(r,5)))
    added=[c for c in top if c not in OLD];gone=[c for c in OLD if c not in top]
    price=[(c,OLD[c]['p'],int(p)) for c,(p,_) in top.items() if c in OLD and p and abs(int(p)-OLD[c]['p'])>2]
    print(f'QUỸ SRT (chỉ báo cáo, không tự sửa): bảng đầu có {len(top)} căn, app đang có {len(OLD)} căn. Căn có trong bảng SRT mà app chưa có: {added}. Căn app có mà bảng SRT không còn: {gone}. Giá khác: {price}')
if __name__=='__main__':
    {'tht':tht,'srt':srt}[sys.argv[1]](sys.argv[2])
