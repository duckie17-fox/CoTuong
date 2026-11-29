# STATE — cập nhật lần cuối: 2026-11-29

## Đang làm
PR #16 (review UX) và #17 (bố cục: bàn cờ không khuất / không trôi khi cuộn ở Sát cục, Chiến thuật, Tàn cuộc, Phân tích ván, Ván danh thủ, đấu máy…) đã merge vào main (4b94adc); chờ deploy xanh.

## Next step
- Người dùng thử trên máy thật sau deploy; chờ góp ý tiếp.
- Lỗi nền (có sẵn trên main, không thuộc #17): test e2e online.e2e.js dòng 86 thỉnh thoảng timeout sau B.reload() (chờ vào lại ghế Đen) — ~1/6 lần chạy; chưa tìm nguyên nhân gốc, nghi cách tự vào lại phòng khi trang chạy dạng file:// (không có ?room=).

## Blocker
- Không.
