"""Cập nhật data/aria.json từ Google Sheet ARIABAY_GHC của CĐT Aria Bay (tải về dạng .xlsx).
Chỉ đọc 2 tab 'GHC TÒA M' và 'GHC TÒA S' (anh Hoàng chọn; các tab GIỎ ĐẶC BIỆT, MINI..., tab ẩn = bảng cũ, bỏ qua).
Quy tắc giống Prima: giữ căn cũ, thêm căn mới, bỏ căn có tên Đại lý (đã bán).
Giá đổi -> KHÔNG tự đổi, ghi vào "pending" để hỏi anh Hoàng.
Dùng: python3 scripts/build_aria.py aria.xlsx [ngay_file YYYY-MM-DD]"""
import json,sys,os,re,openpyxl
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA=os.path.join(ROOT,'data','aria.json')
SHEETS=['GHC TÒA M','GHC TÒA S']
CODE=re.compile(r'^[MS]-\w+-\w+$')
KIND={'STU':'Studio','STUDIO':'Studio','1PN':'1PN','1PN+1':'1PN+1','2PN':'2PN','3PN':'3PN'}
def num(v):
    if v is None or v=='': return None
    if isinstance(v,(int,float)): return float(v)
    s=str(v).strip().replace(' ','')
    if re.match(r'^\d{1,3}([.,]\d{3})+$',s): return float(re.sub(r'[.,]','',s))
    return float(s.replace(',','.'))
def main(path,stamp=None):
    db=json.load(open(DATA,encoding='utf8')) if os.path.exists(DATA) else {'units':[],'soldLog':[]}
    units={u['c']:u for u in db['units']}
    wb=openpyxl.load_workbook(path,data_only=True)
    sold=[];added=[];pchg=[];bad=[]
    for name in SHEETS:
        if name not in wb.sheetnames: raise SystemExit(f'LỖI: file không còn tab "{name}" (có thể đã đổi tên). Tab hiện có: {wb.sheetnames}')
        for r in wb[name].iter_rows(min_row=2,values_only=True):
            if not r or not r[1]: continue
            c=str(r[1]).strip()
            if not CODE.match(c): continue
            if r[6] not in (None,'') and str(r[6]).strip():
                if c in units: sold.append(c); del units[c]
                continue
            p=num(r[5]);a=num(r[3]);k=KIND.get(str(r[2] or '').strip().upper())
            if not p or not a or not k: bad.append((c,r[2],r[3],r[5])); continue
            p=int(round(p))
            if c in units:
                if units[c]['p']!=p and (c,units[c]['p'],p) not in pchg: pchg.append((c,units[c]['p'],p))
            elif c not in db.get('soldLog',[]):
                units[c]={'c':c,'t':c[0],'f':c.split('-')[1],'k':k,'a':round(a,2),'p':p,'v':''}
                added.append(c)
    db['soldLog']=sorted(set(db.get('soldLog',[])+sold))
    db['units']=sorted(units.values(),key=lambda u:u['c'])
    if stamp: db['updated']=stamp
    db['pending']=[{'c':c,'old':o,'new':n} for c,o,n in pchg]
    db={'updated':db.get('updated',''),'units':db['units'],'soldLog':db['soldLog'],'pending':db['pending']}
    json.dump(db,open(DATA,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print(f'ARIA: còn {len(units)} căn. Bán mới: {len(sold)} {sold}. Thêm mới: {len(added)} {added if len(added)<40 else str(len(added))+" căn"}. Giá thay đổi (chưa áp dụng, cần anh Hoàng duyệt): {len(pchg)} {pchg}')
    if bad: print('THIẾU DỮ LIỆU (bỏ qua, cần kiểm tra):',bad)
if __name__=='__main__': main(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else None)
