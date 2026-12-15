# Thông báo căn đã bán (iPhone)

- `Code.gs`: Google Apps Script của anh Hoàng (dán vào script.google.com, chạy `caiDat`, triển khai Ứng dụng web).
  Tự tạo khoá thông báo, Google Sheet danh sách máy, và 10 phút xem `soldLog` trong `data/units.json` + `data/aria.json` 1 lần.
  Có căn mới bán thì gửi thông báo (chỉ mã căn + dự án) tới máy đã bật trong app tính giá.
- `tinh-gia/push.js` + `sw.js`: nút "Bật thông báo" trong app (iPhone: thêm vào MH chính từ Safari, iOS 16.4+).
- Bản thử: `tinh-gia-thu/` (app id `pb-tinhgia-thu`). Bản thật: `tinh-gia/` (app id `pb-tinhgia`).
