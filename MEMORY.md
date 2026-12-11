# MEMORY — Cờ Tướng Nhập Môn

> File này trả lời câu "tại sao lại làm thế này" — cái mất đi khi context bị compact.
> Append-only, ghi nhớ đầy đủ — không tự xoá/archive.

## Quyết định & lý do

### Cách làm việc với người dùng
- Người dùng nói tiếng Việt, xưng "mình"; trả lời bằng tiếng Việt, ngắn gọn, ít thuật ngữ.
- Người dùng muốn **Artifact luôn được cập nhật** sau mỗi thay đổi giao diện (publish `dist/co-tuong.html` lên
  https://claude.ai/artifact/2Q3tvYxR3sbNeBAuW4yKKp, capability `downloads`).
- Chỉ tạo PR / merge khi người dùng bảo. PR #1, #2 đã merge. Sau khi PR merge: dựng lại nhánh làm việc từ `origin/main`.
- Có điểm chưa rõ thì hỏi (người dùng nói "Nếu có gì chưa rõ thì hỏi mình").

### Kỹ thuật
- **Build:** `src/` → `dist/co-tuong.html` bằng `tools/build.js` (một file tự chứa). CI kiểm `dist/` khớp `src/` → luôn
  `npm run build` rồi commit cả `dist/`. Mã Web Worker (`XQ_WORKER_SRC`) tự sinh từ `04-xqsearch.js` + `worker-shim.js`.
- **Địa chỉ server Sa trường** chèn lúc build qua `/*@@ONLINE_SERVER@@*/''`: biến môi trường `ONLINE_SERVER`, nếu không có
  thì `src/online.json`. Workflow deploy tự lấy URL từ log `wrangler deploy`.
- **Server = trọng tài:** `server/src/room.js` (RoomCore) dùng lại đúng `00-engine.js`, `01-notation.js`, `02-game.js`
  (ghép bởi `tools/build-server.js`), nên luật ván ở server và app không bao giờ lệch.
  `tools/online-dev-server.js` chạy cùng RoomCore bằng Node để test e2e.
- **Durable Object dùng SQLite** (`new_sqlite_classes`) vì gói miễn phí Cloudflare chỉ có loại này; dùng WebSocket Hibernation
  + `setWebSocketAutoResponse('ping','pong')` để không tốn tiền khi người chơi đang nghĩ.
- **Người chơi Sa trường v1** nhận diện bằng token ngẫu nhiên trong localStorage (`xq_online_token`), không gửi token cho ai.
- **Xếp hạng nước đi** theo mức tụt "cơ hội thắng" `winChance(cp)=2/(1+e^(-0.003cp))-1`: <0.03 tốt nhất, <0.1 tốt,
  <0.2 `?!`, <0.3 `?`, còn lại `??`; "nước duy nhất" (nước thứ 2 kém ≥0.25) → `!`, kèm thí quân → `!!`.
  Bỏ lỡ đòn thắng mà vẫn đang hơn → chỉ `?!`. Ngưỡng nhỏ hơn Lichess vì người mới mất một Mã khi cân bằng là lỗi nặng.
- **Thang cấp máy** đo bằng `tools/ladder.js`; LEVEL_MEASURED {2:83,3:84,4:75,5:84,6:84,7:96,8:85,9:85,10:74}.
- **Spec v3 (chờ duyệt):** mật khẩu băm PBKDF2-SHA256 600k vòng **ở trình duyệt** rồi server băm thêm SHA-256 + muối riêng —
  vì Worker gói miễn phí giới hạn ~10ms CPU/request, không chạy nổi PBKDF2 đủ mạnh ở server. Phiên dùng Bearer token
  (web `github.io` và server `workers.dev` khác tên miền → cookie bị chặn). Không email → có **mã khôi phục** để lấy lại mật khẩu.

## Gotcha / bài học
- `pkill -f <mẫu>` có thể giết chính shell đang chạy lệnh (mẫu khớp dòng lệnh của nó) → tìm PID bằng `ps | awk` với mẫu không khớp chính lệnh.
- Không dùng `npm test | grep` trong chuỗi `&&` để quyết định commit: grep thành công che mất test thất bại → chạy `npm test > log; echo $?`.
- jsdom: thiếu `scrollIntoView` (đã stub trong `test/helpers/load.js`); mảng tạo trong jsdom khác realm → so bằng `JSON.stringify` hoặc `[...x]`.
- Re-render bàn cờ giữa mousedown và mouseup làm hỏng click → chỉ vẽ lại khi focus bằng bàn phím (`:focus-visible`).
- E2E kiểm hiệu ứng đúng mốc 60ms bị lỗi khi máy bận → dùng `waitForFunction` chờ tối đa 1s.
- Thông báo chat dưới bàn cờ từng che kết quả ván → chat dùng dòng riêng (`#olToast`), kết quả ván luôn ưu tiên.
- Lúc khởi động, `showTab()` ghi đè `xq_zone` → phải đọc khu đã lưu **trước** khi gọi `showTab`.
- Artifact trên Claude không kết nối ra ngoài được → Sa trường trong Artifact dừng thử lại sau 2 lần và chỉ sang bản web.
- Container phiên Claude **không truy cập được `*.workers.dev`** (proxy chặn) → không tự kiểm server thật; nhờ người dùng mở URL.
- GitHub Pages: môi trường `github-pages` từng chặn nhánh `main` ("not allowed to deploy… protection rules") → người dùng
  phải thêm `main` trong Settings → Environments → github-pages.
- Lần đầu người dùng lỡ tạo app `cotuong` qua "Create application → Import repository" trên Cloudflare → không cần, đã hướng dẫn xoá.
  Token tự sinh kiểu `round-night-a7ab` không xem lại được chuỗi bí mật → phải tự tạo token mẫu "Edit Cloudflare Workers".
- Token Cloudflare mẫu "Edit Cloudflare Workers" **không có quyền D1** → khi làm tài khoản cần thêm "D1 Edit".

## 2026-10-08 (phiên 2)
- **Spec v3 đã duyệt nguyên trạng** (giữ: mã khôi phục, Elo không xin đi lại, K=40→24 sau 20 ván, ≥5 ván mới xếp hạng, ≤10 ván Elo/ngày/cặp).
- **Bỏ bước Figma / design-instruction**: người dùng bảo "design luôn bằng html" → thiết kế thẳng trong code app (`src/`),
  xem trước qua Artifact thay cho Figma.
- **Khung 3 phần (đã làm):** `.app-header` dính trên cùng ở mọi kích thước (thanh trên + `.tabs[data-zone-tabs]`);
  Sa trường có thẻ con `.st-btn[data-stab]` / `[data-stpanel]`; Tôi = `section[data-zone-panel="toi"]` (cài đặt + chuyển tiến độ,
  thay cho menu ⚙️ cũ). Theme lưu `xq_theme` (light/dark/auto → bỏ `data-theme`).
- **Bảng phụ có thẻ:** `.side-panel[data-side-default]` > `.side-tab[data-side-tab]` + `.side-pane[data-side-pane]`;
  `sideTabFor(sel)` mở thẻ chứa phần tử, `sideTabNotify(sel)` hiện chấm đỏ. Thanh công cụ ván đã chuyển xuống **dưới** bàn cờ,
  không còn dính (sticky) → `revealBoard` giờ tính cả thanh công cụ phía dưới.
- Gotcha: `.tab-btn` giờ gồm cả thẻ Sa trường → chọn thẻ Kỳ viện bằng `.tab-btn[data-tab]`. Chat online nằm ở thẻ ẩn →
  e2e phải bấm `[data-side-tab="chat"]` trước khi bấm câu chat nhanh.
- Container phiên này cần `npm install` trước `npm test`; Chromium e2e: `CHROMIUM_PATH=/opt/pw-browsers/chromium-1194/chrome-linux/chrome`.

## 2026-10-08 (phiên 2, góp ý khung 3 phần)
- Người dùng: **bỏ cài đặt "Chữ trên quân cờ"** (luôn dùng chữ Hán); **review lại giao diện tối**;
  **wording dễ hiểu, không dùng emoji làm icon** cho nút/thẻ/tiêu đề → dùng icon SVG nét (inline) hoặc chỉ chữ.
- Người dùng không tìm thấy chỗ sửa quyền token Cloudflare → hướng dẫn phải kèm link trực tiếp + tên nút chính xác + cách khác (tạo token mới).
- Người dùng đã thêm quyền **D1 Edit** cho token Cloudflare (2026-10-08).
- **Icon:** `ICON_PATHS` + `icon(name)` trong `07-ui-common.js` (nét kiểu Lucide, sprite `<symbol id="i-…">` chèn đầu body).
  Trong shell.html viết thẳng `<svg class="ic"><use href="#i-…"></use></svg>`. Bước tư duy (`thinkStepsHTML`) nhận `ic` là **tên icon**.
  Nút có icon mà đổi chữ bằng JS → dùng `innerHTML` (vd. lưu `RESIGN_HTML`), không dùng `textContent`.
- Lời trên giao diện: "server"→"máy chủ", "Biên bản"→"Các nước đã đi", "Lật"→"Xoay bàn", "Trainer"→"Tự đi lại",
  "FEN"→"Sao chép thế cờ", "Sảnh"→"Rời phòng", "Tái đấu"→"Đấu ván nữa". Tiêu đề app chỉ còn "Cờ Tướng" (bỏ "Nhập Môn").
- Giao diện tối: bàn cờ có bộ màu riêng (gỗ/giấy dịu hơn, số cột sáng) qua biến `--b-*`, `--b-file-red/black`.
- Điện thoại: thanh công cụ ván xếp 1 hàng lưới, icon trên chữ (tránh nút rơi xuống dòng 2).

## 2026-10-08 — Server tài khoản (thiết kế)
- **API HTTP JSON** trong cùng Worker (`/api/*`), logic ở `server/src/accounts.js` (thuần Web API: Request/Response/crypto.subtle)
  → chạy được cả Cloudflare lẫn Node (test + `online-dev-server`). DB truy cập qua giao diện kiểu D1
  (`prepare().bind().first/all/run`, `batch`); ở Node dùng `tools/d1-shim.js` bọc `node:sqlite` (Node ≥22).
- **Bỏ Durable Object "Sảnh" ở bản đầu**: online = `last_seen` trong 2 phút (app gửi nhịp 60s), lời mời đấu/kết bạn lấy bằng
  hỏi định kỳ 15–20s khi app mở. Lý do: đơn giản, rẻ, gói miễn phí D1 đủ (5M đọc, 100k ghi/ngày) cho nhóm bạn bè. Cần thì thêm DO sau.
- **Elo do GameRoom ghi thẳng vào D1** khi ván xong (DO có `env.DB`); ghế gắn `user_id` khi join kèm phiên đăng nhập.
- **D1 trong CI:** `wrangler.toml` để `database_id` giữ chỗ; workflow tìm/tạo DB `cotuong` (`wrangler d1 list --json` / `d1 create`),
  thay id vào toml rồi `d1 migrations apply --remote` trước `wrangler deploy`.
- **Đã kiểm trên workerd thật** (`wrangler dev --persist-to`, sau `d1 migrations apply --local`): API + ván tính Elo qua WS chạy đúng.
  Proxy của container chặn telemetry/update của wrangler ("Request was cancelled") — bỏ qua được.
- Gotcha: lịch sử ván khi một bên rỗng vẫn phải sắp xếp lại (mergeKey không được trả nguyên bản chưa sort) — nếu không,
  bước cắt 512 KB sẽ cắt nhầm ván mới. Test gộp phải dùng chuỗi nước **không lặp thế** (lặp 3 lần → hoà, ván dừng sớm).
- Phòng: `seatFor(conn)` (token hoặc uid) thay `seatOf(token)` ở mọi chỗ; `st.report` (ván vừa xong) → adapter gọi
  `Accounts.recordGame` rồi `room.setElo(r)`; `markLeft/markBack` để tính "rời ván 5 phút"; lý do kết thúc mới `abandon`.

## 2026-10-08 — Giao diện tài khoản
- Module `src/js/29-account.js` (Account): gọi API qua `fetch(base()+path)`, base = địa chỉ máy chủ Sa trường đổi `ws→http`.
  Không có máy chủ hoặc đang trong Artifact → `available()=false`: nút đăng nhập tắt, trang Tôi chỉ đường sang bản web.
- Phiên hết hạn nhận biết bằng `error==='unauthorized'` (KHÔNG theo mã 401 — sai mật khẩu ở đổi mật khẩu cũng trả 401).
- Đồng bộ: `LS_HOOK` trong `safeLS_set` ghi `xq_sync_meta.t[key]` rồi hẹn gửi sau 5s; `applyRemote` bật cờ `applying` để không ghi đè thời điểm.
  Có thay đổi từ máy khác → thông báo nổi "Tải lại để xem" (không tự tải lại giữa chừng). Lần đăng nhập đầu: hai bên đều có tiến độ
  thì hỏi Gộp / Bỏ qua, xong thì tải lại trang (`Account.api.reload`, test thay bằng bộ đếm).
- Mời đấu: người mời tạo phòng ngay (`Online.enterRoom(code,{color,rated})`), người được mời thấy thông báo khi hỏi `/api/inbox`
  (20s, và khi quay lại tab — `visibilitychange`).
- Test jsdom tài khoản: `load({setup})` gắn `window.fetch` → `Accounts.handle` (D1 giả), `crypto` = Node webcrypto, `TextEncoder` của Node;
  PBKDF2 hạ còn 1000 vòng trong test. Đóng cửa sổ jsdom ở `test.after` (đóng giữa test làm timer còn chạy → lỗi sau khi test xong).
- Gotcha lặp lại: đừng `pkill -f` theo tên tệp test — giết luôn shell đang chạy.
- Người dùng xem bản web github.io (bản main cũ) và tưởng chưa sửa → nhắc: bản web chỉ đổi sau khi merge.
- **Góp ý vòng 3 (điện thoại khi đánh cờ):** thanh trên tự ẩn khi cuộn xuống trên điện thoại (`initAutoHideHeader`, lớp `body.hdr-hide`);
  bàn cờ tràn sát mép card (`.card .board-shell{margin-inline:-12px}`); đầu phòng đấu một dòng (nút chỉ icon trên điện thoại);
  nút ván online dùng chung `.board-toolbar` ngay dưới bàn; máy tính: bàn cờ co theo chiều cao màn hình
  (`min(580px, (100vh-330px)*0.92)`) để thấy cả bàn + thanh nút. Sảnh Sa trường bỏ đoạn mô tả, ẩn mục rỗng (Phòng gần đây/Ván đã đấu).
- **Góp ý vòng 4:** bỏ nút **Xoay bàn** (đấu máy + online; bàn tự quay theo màu của mình) và **Mời bạn** (hộp mời tự hiện khi đang chờ đối thủ).
  Màn ván đấu: thanh người chơi chung `setPlayerBar` (tên, cấp/Elo, quân đã ăn, sáng xanh + "tới lượt"/"đang nghĩ…");
  đang đánh chỉ có thanh nút chính (đấu máy: Đi lại/Gợi ý/Đầu hàng), xong ván mới hiện Ván mới/Phân tích/Sao chép thế cờ;
  kết quả theo góc nhìn người chơi ("Bạn thắng!"); đầu hàng online xác nhận 2 bước (bỏ confirm()); giữ màn hình sáng (Wake Lock) khi đang đánh online.
  Xem lại khai cuộc/ván danh thủ vẫn giữ nút xoay bàn (là màn xem, không phải đánh).
- PR #3 mở ngày 2026-10-08 cho toàn bộ spec v3 + góp ý giao diện.
- **2026-10-08: PR #3 merge + deploy xanh.** Workflow tạo D1 `cotuong` (id 1055ca1a-d0bf-4e94-b344-9bdd2b52dbef, vùng ENAM),
  `migrations apply --remote` tự chấp nhận khi không tương tác ("Using fallback value in non-interactive context: yes").
  Lần deploy sau `d1 list` sẽ tìm thấy DB có sẵn. Container không truy cập được github.io (curl trả 000) — giống workers.dev.
- Bỏ mục "Máy chủ (nâng cao)" khỏi giao diện (người dùng không hiểu mục đích). Vẫn đổi máy chủ được bằng ?server= trên link (dùng cho test/dev) hoặc xq_online_server cũ.
- **Đề xuất hạng đấu máy (chờ người dùng chọn):** 8 bậc tên quân cờ Tốt → Sĩ → Tượng → Mã → Pháo → Xe → Tướng → Kỳ vương,
  mỗi bậc (trừ Kỳ vương) chia III/II/I mỗi 50 điểm; dùng chung Elo (khởi điểm 1200 = Sĩ II). Mỗi cấp máy có Elo cố định ước tính
  (cấp 1: 900 … cấp 10: 2150), ghép máy cấp gần Elo người chơi nhất (hơi cao hơn). Ván xếp hạng với máy: không gợi ý, không đi lại.
  Elo giữa các cấp đo bằng self-play chênh quá lớn (80% ≈ +240) nên phải nén lại; hiệu chỉnh dần theo ván thật.

## 2026-10-08 — Đấu xếp hạng (spec v4, docs/spec-v4-dau-xep-hang.md)
- Người dùng chốt: Elo chung; chờ người 5–10s (chọn 8s) rồi ghép máy; máy mang nick giống người thật kiểu game thủ Việt;
  thêm nhiều cấp máy (20 cấp xếp hạng); đổi tên bậc → mình chọn bậc kiểu game Việt (Đồng → Thách Đấu), người dùng có thể đổi.
- Thiết kế: hàng chờ ghép trận trong D1 (`match_queue`, hỏi định kỳ), không dùng Durable Object; ván với máy chạy trên trình duyệt
  (dựng "phòng ảo" cùng dạng state với phòng online để dùng chung giao diện), máy chủ kiểm lại nước đi + kết quả khi nộp (`bot_games`).
- Tên cấp phòng tập đổi thành: Mới tập, Làm quen, Biết chơi, Khá, Vững vàng, Giỏi, Rất giỏi, Cao thủ, Kiện tướng, Đại kiện tướng (người dùng thấy tên thang Trung Quốc khó hiểu); mỗi cấp có elo ước tính để hiện "Ngang bậc …".
- Đấu xếp hạng (client): `Online.startSearch` hỏi `/api/match/join` mỗi 1,5s, quá 8s gọi `/api/match/bot`; ván với máy dùng `st.bot` +
  `send()` chặn lại xử lý cục bộ (`botHandle`), dựng state giống phòng online (`botRoomView`) rồi `apply()` → dùng chung toàn bộ giao diện.
  Ván dở lưu `xq_ranked_bot` (không đồng bộ, không xuất) để tải lại trang vào tiếp. Phòng xếp hạng: ẩn "Đấu ván nữa", hiện "Tìm trận mới".
- Thắng tự nhiên (chiếu bí…) được nhận dù < 10 nửa nước; chỉ "máy đầu hàng" mới cần ≥ 10 nửa nước và hơn ≥ 6 điểm quân.
- Kiểm nhanh 20 cấp máy bằng ladder.js (6 cặp ván, giới hạn 600ms): cấp 3 thắng cấp 1 71%, cấp 7 thắng cấp 5 100%.
- Tên cấp phòng tập (người dùng chọn kiểu "Võ tướng cổ", chê bản trước "phèn"): Tiểu Tốt, Ngũ Trưởng, Thập Trưởng, Bách Hộ, Thiên Hộ, Hiệu Úy, Tướng Quân, Đại Tướng, Thượng Tướng, Nguyên Soái.
- **Bắt buộc đăng nhập** (người dùng yêu cầu): màn `#authGate` che toàn app khi `available() && !signedIn()`; Artifact (không có máy chủ)
  không bị che. Mở link mời khi chưa đăng nhập → đăng nhập xong tự vào phòng (`accountchange` trong Online).
  Test e2e giờ phải đăng ký trước: helper `test/e2e/helpers.js` (`registerUI`, `chromiumPath`, `PAGE`); browser.e2e chạy kèm dev server.
  Rủi ro đã biết: máy chủ sập thì người chưa đăng nhập không vào được app (kể cả phần học).
- **2026-10-08: PR #4 merge + deploy xanh**: D1 cũ được tìm thấy, chỉ chạy 0002_ranked.sql; Worker có DB + ROOMS; Pages lên bản mới.
- Người dùng quyết định **không** thêm dòng "có thể được ghép với đối thủ máy" vào luật xếp hạng (2026-10-08). Đừng đề xuất lại.
- Điện thoại (≤767px): 3 mục chính chuyển xuống bottom nav cố định (.zone-switch position:fixed), thanh trên còn logo + tên + đồng bộ; ẩn thanh trên khi cuộn dùng top âm (--hdr-h) thay transform (transform làm hỏng position:fixed bên trong). Đã rà 320/360/390/412/768px: không tràn ngang.

## 2026-10-08 — Batch: bỏ đồng bộ, kết bạn nhanh, bàn to trên máy tính, nền + nhạc, ván song song
- Bỏ nút đồng bộ (gây rối) — dữ liệu vẫn tự đồng bộ ngầm; thẻ "Chuyển tiến độ" ẩn khi đã đăng nhập.
- Đối thủ rời ván: không xử thắng, không giới hạn thời gian (bỏ claim/ABANDON_MS, bỏ xử thua ván máy sau 2h).
- **Ván xếp hạng với máy song song**: người dùng muốn tìm trận mới khi còn ván dở, các ván cùng tồn tại (đã thử "đóng ván cũ thành bỏ dở" — người dùng bác). `/api/match/bot` luôn tạo ván mới; client lưu `xq_ranked_bot` là MẢNG ván dở (đọc được dạng object cũ), mỗi ván một nút "Vào tiếp".
- Nền: `body::before` (dấu vị trí quân kiểu bàn cờ, lặp 96px, màu --ink) + `body::after` (mây cát tường ở 2 góc, màu --gold), vẽ bằng CSS mask + SVG data URI để đổi màu theo theme. Phải để body nền trong suốt (chỉ html có nền), nếu không lớp z-index:-1 bị che.
- Nhạc nền: module `Music` (26-ux.js) tự sinh bằng Web Audio — ngũ cung Rê, tiếng gảy kiểu đàn tranh (triangle + bồi âm, nhấn dây, rung cuối nốt), thỉnh thoảng lướt dây, nền ngân trầm, vang bằng Convolver. Không tệp ngoài. Mặc định tắt (`xq_music`), nút nốt nhạc ở thanh trên + mục Cài đặt; bật lại sau tải trang thì chờ lần chạm đầu (luật autoplay). Tạm dừng khi ẩn tab. Đo bản ghi 45s: trung bình ≈ -29 dB (nhỏ, làm nền).
- **2026-10-08: PR #5 merge + deploy xanh** (không có migration mới).

## 2026-10-08 — Dọn giao diện cho người mới (feedback "khó dùng với người nontech")
- Người dùng chọn: **chỉ dọn gọn, giữ nguyên cấu trúc** tab và vị trí nội dung; nội dung nâng cao **giữ chỗ cũ**, chỉ gom nhóm. (Đã bác phương án thêm màn hình "Bắt đầu" và phương án tách mục "Nâng cao".)
- Mẫu dùng lại: `<details class="more-box">` — khối "xem thêm" có mũi tên xoay, dùng cho mọi đoạn giải thích dài (từ ngữ, nguồn, bàn phím, chuyển tiến độ bằng tay, bộ lọc bài tập, mục lục bài học).
- Chọn cấp máy: bỏ 10 thẻ radio 3 dòng → 10 chip 1 hàng (`.level-chip`), mô tả + "Ngang bậc X" chỉ hiện cho cấp đang chọn.
- Bài tập: `PZ_PAGE=24`, nút "Xem thêm bài (còn N)"; `pz.shown/shownKey` reset khi đổi bộ lọc.
- Tab điện thoại: đổi nhãn "Đấu với máy" → "Đấu máy" + giảm padding ≤420px → 5 tab vừa màn hình 390px, hết cuộn ngang.
- Trang Học luật trên điện thoại rút từ ~4036px xuống ~2600px.
- **Gotcha (2026-10-08)**: máy làm việc có thể bị khởi động lại giữa các lượt — commit đã push vẫn còn trên GitHub nhưng thư mục làm việc quay về bản cũ. Đầu mỗi lượt nên `git fetch` và so `git log origin/<nhánh>` với HEAD trước khi sửa/commit; lệch thì rebase lên remote rồi build lại.

## 2026-10-08 — Nhạc nền mới + rà UI/UX toàn bộ
- Người dùng muốn đổi nhạc → bài "Trúc lâm": tiêu (sine+triangle, vuốt nốt, rung cuối nốt, tiếng hơi qua bandpass Q=3) thổi các câu soạn sẵn
  trên điệu Vũ (La Đô Rê Mi Sol), ~52 nhịp/phút; cổ cầm gảy trầm theo câu; thỉnh thoảng bồi âm như chuông; vang 4,5s. Tiếng hơi lúc đầu quá to (phổ nhiễu rộng) → đã giảm.
- Cách rà UI: script playwright chụp ~20 màn × (390, 390 tối, 360, 768, 1366, 1366 tối, 1920) có đăng nhập qua online-dev-server; giao 3 trợ lý xem ảnh song song, tự kiểm lại lỗi họ báo trước khi sửa (vài lỗi họ báo sai, vd. thông báo nổi đè hộp thoại — thật ra z-index đã đúng).
- **Lỗi thật đã sửa**: báo "Tiến độ vừa được cập nhật từ máy khác" khi chỉ dùng 1 máy — do máy chủ gộp xong trả cùng dữ liệu khác thứ tự (union) hoặc thêm trường mặc định (`best:0` ở xq_daily). Giờ chỉ báo khi có thông tin mới thật (`hasNew`). Đồng thời: khoá nào trên máy đổi trong lúc chờ máy chủ thì giữ bản trên máy (trước đây có thể bị ghi đè mất).
- Chữ kết quả "Đen thắng — đối phương đầu hàng" gây hiểu nhầm khi chính mình đầu hàng → "Đen thắng — Đỏ đầu hàng".
- Nút 2 bước dùng chung `confirmTap(btn, run)`: lần 1 đổi thành nút đỏ "Chắc chắn?", bỏ qua lần bấm thứ hai trong 400ms (chống chạm đúp), 3s tự trở lại. Test e2e phải chờ 450ms giữa 2 lần bấm.
- `makeClickController.render()` tự bỏ quân đang chọn khi không còn được đi (hết ván/hết lượt).
- `revealBoard` trên điện thoại: cuộn < 60px thì thanh trên không tự ẩn → phải chừa chỗ cho nó (trước đây che thanh đối thủ ở màn 360px).
- Bài tập trên máy tính dùng chung bố cục 2 cột `.play-layout`; cột bàn + cột phải được canh giữa thành một cặp (`--bw`).
- Phân tích ván < 6 nước của mình: không chấm %, không đoán phong cách, không vẽ biểu đồ.
- Cấp máy mặc định cho người mới: 2 (trước là 5 — quá khó). Bài tập xếp dễ → khó. "Bài tiếp" chỉ nổi bật khi đã giải xong.
- **2026-10-09**: người dùng chê nhạc "Trúc lâm" (điệu Vũ, thứ) **hơi buồn** → đổi sang "Xuân phong": điệu Cung (ngũ cung trưởng trên Rê), 72 nhịp/phút, câu nhạc đi lên kết về chủ âm, thêm đàn tranh rải hợp âm khe khẽ, vang ngắn hơn. Tránh điệu thứ/chậm nếu làm nhạc tiếp.
- **Bố cục bài học** (người dùng: "phải cuộn xuống mới dùng được bàn cờ, không nắm được ngữ cảnh"): ≥768px chữ trái + bàn cờ phải `position:sticky`, cỡ bàn `--lbw` tính theo chiều cao màn (vừa một màn ở 1366×768); nhiều ví dụ → nút "Ví dụ 1/2" (một bàn mỗi lúc); câu hướng dẫn + "Làm lại" cùng hàng; tiêu đề bài nằm trong cột chữ; điện thoại: bàn cờ `order:-1` lên trước, tiêu đề thẻ "Bài n/19: Tên bài". Thẻ bài học đưa lên đầu tab, phần 7 loại quân và bảng tiến độ xuống dưới.
- **2026-10-09 (tiếp)**: người dùng thấy bàn cờ bài học nhỏ, chữ quá to → bàn chiếm ~56% bề ngang (`--lbw` tối đa 700px, tính theo chiều cao `(100vh - 270px)/1.12`), chữ cột trái 14.5px; câu hướng dẫn + "Làm lại" xuống dưới bàn; "Chọn bài khác" thành nút nhỏ góc phải hàng tiêu đề. Lưu ý `.board-shell{max-width:460px}` chung — phải gỡ cho `.lesson-demos`. Kết quả: 1366×768 bàn ~445px, 1920×1080 bàn 700px, đều vừa một màn kèm câu hướng dẫn.
- Người dùng gửi link YouTube muốn lấy nhạc: container không vào được YouTube; đã giải thích không tải nhạc YouTube vào app (điều khoản YouTube + bản quyền) và đưa 3 cách (nhạc có giấy phép do người dùng gửi file / nhúng trình phát YouTube / soạn lại theo mô tả) — đang chờ người dùng chọn.
- **2026-10-09 — nhạc "Kỳ đình"** (người dùng chọn: hợp đánh cờ, đủ 5 nhạc cụ đàn tranh/sáo trúc/đàn nhị/tỳ bà/cổ cầm, du dương, không u ám, tĩnh tâm). Điệu Cung trên Rê, 66 nhịp/phút; 4 đoạn mỗi đoạn một nhạc cụ dẫn (sáo → nhị → tỳ bà gảy vê → sáo), đàn tranh lướt dây mở đoạn + rải hợp âm, cổ cầm đệm trầm. Nhị = sawtooth + lowpass + peaking 1.1kHz + luyến 0.2s + rung 5.8Hz, kéo thấp 1 quãng tám; tỳ bà = triangle+square tắt nhanh, nốt ≥1.4 phách thì vê 75ms. Đã cân độ to giữa các đoạn (nhị 0.078, tỳ bà 0.09). Link YouTube người dùng gửi chỉ làm tham khảo phong cách — không dùng nhạc gốc.
- **2026-10-09: PR #6 merge + deploy xanh** (không có migration mới).
- **2026-10-09 — 2 phần để ngỏ đã làm**: thanh dưới (bottom nav) mở rộng tới ≤899px (máy tính bảng dọc), `isPhone()` giờ là ≤899px (thanh trên tự ẩn khi cuộn); 768–899 thu hẹp hàng nút dưới (`padding-inline: 50vw-260px`). `addNotationHelp()` (07-ui-common) gắn `NOTATION_HELP` (details "Cách đọc ký hiệu nước đi") sau mọi `.movelog` trừ `.demo-log` của bài học, và thay `#openingNotationHelp` ở tab Khai cuộc.
- **2026-10-09: PR #7 merge + deploy xanh** (không có migration mới).
- **2026-10-09 — chọn cấp máy** (người dùng: danh sách cấp "hơi thô"): thay 10 chip bằng thẻ lớn (nhóm, "Cấp n/10", tên, mô tả, "Ngang bậc" + nút ‹ ›) và thang 10 cột cao dần, tô màu theo nhóm `LEVEL_GROUPS` (1–3 Dễ, 4–6 Vừa sức, 7–8 Khó, 9–10 Cao thủ; class `lvl-easy/mid/hard/pro` — tránh `lvl-top` vì trùng hàng tiêu đề). Vẫn giữ radio `name="aiLevel"`; đặt cấp từ ngoài bằng sự kiện `levelset` trên `#aiLevelPicker`.
- Người dùng chê thang 10 cột "tốn diện tích minh hoạ mà không có ý nghĩa" → thu về một thẻ gọn (~120px): ‹ tên · Cấp n/10 · nhóm · ngang bậc / mô tả › + vạch mảnh 10 nấc bấm được (`.lvl-seg`). Bài học: tránh trang trí lớn không mang thông tin.
- Dòng thông tin cấp máy (người dùng: "dài dòng") → chỉ còn tên + nhãn nhóm màu + mô tả; "Cấp n/10 · ngang bậc…" chuyển vào tooltip (title) của khối chọn cấp.

## 2026-10-09 — Đợt rà UI/UX có hệ thống (người dùng: "lên plan review lại toàn bộ UI/UX")
- Người dùng chọn: báo cáo trước, duyệt từng mục rồi mới sửa; ưu tiên gọn > dễ cho người mới > bàn cờ to > nhất quán.
- Script chụp: scratchpad/review2.js (7 cỡ, ~40 màn/cỡ, đo pageH, bàn cờ vừa màn, chữ <12px, nút <40px). Chạy 1 tiến trình/cỡ song song cho nhanh (mỗi cỡ ~6–7 phút vì chờ ghép trận).
- Thông báo nổi tự tắt sau 5s — trợ lý xem ảnh tưởng nó "đứng lì" do chụp liên tiếp nhanh; chỉ giữ ý "che nút trong vài giây".
- Đã loại khỏi báo cáo/đánh dấu riêng các đề xuất đụng quyết định cũ: nhãn "Máy" cho đối thủ bot (người dùng từ chối), đổi tên cấp võ tướng, bỏ chữ Elo; "Kỳ viện/Sa trường" để mục C9 cho người dùng tự quyết.
- Trang báo cáo: Artifact riêng có `db` + `user`; collection `approvals`.

## 2026-10-09 — Sửa cả 37 mục báo cáo rà UI/UX (người dùng: "Xử lý hết")
- **C9 đã đổi theo yêu cầu**: nhãn "Kỳ viện"→"Học", "Sa trường"→"Chơi"; thẻ "Đấu máy" chuyển sang hàng thẻ của Chơi (cạnh "Đấu người" = Phòng đấu cũ).
  Mã nội bộ GIỮ NGUYÊN `kyvien`/`satruong` (localStorage xq_zone, test, e2e dùng). `PLAY_TABS=['may']` trong 24-tabs.js:
  panel `may` vẫn là section[data-panel] nhưng thuộc zone satruong; showTab('may') ẩn section[data-zone-panel=satruong];
  nhớ thẻ con của Chơi ở `xq_last_stab` (có thể là 'may'), thẻ của Học ở `xq_last_tab` (không bao giờ 'may').
  Gotcha: từ Phân tích ván online bấm Quay lại phải `showStab('phong')`, không `showZone('satruong')` (sẽ về Đấu máy).
- Cỡ bàn: desktop `--bw` theo `(100vh - --sticky-top - 30px)/1.1` (≈578px ở 1366×768); tablet 601–899 bàn rộng hết khung;
  ≥1500px khung 1440. Mở trang chi tiết (khai cuộc, danh thủ, bài tập, phân tích) gọi thêm `revealBoard()` để bàn vào tầm nhìn.
- `revealBoard(el, snap)`: snap=true (vào ván đấu máy/online) → điện thoại luôn cuộn sát + ẩn thanh trên. Tạo phòng chờ bạn thì KHÔNG snap
  (để thấy nút mời ở hàng tiêu đề).
- `confirmTap` giờ hiện thêm nút "Huỷ" (.btn-cancel) cạnh "Chắc chắn?", tự trở lại sau 4s.
- `wireDemoTabs(host, slots, labels)` (07-ui-common) dùng chung cho bài học và sát cục (một bàn, chuyển Ví dụ/Bài n).
- Bài học: tiêu đề + hàng ‹ [Bài n/19 ▾] Bài tiếp › cùng hàng; nút giữa mở danh sách bài (#lessonToc là div hidden, không còn details).
  Điện thoại: .lesson-foot position:fixed trên thanh dưới.
- Tiến độ (#progressDash) chuyển từ Học luật sang Tôi; `wdlText(w,d,l)` → "1 thắng · 1 thua". Đã bỏ #meStats.
- Phân tích ván: nhãn chỉ dùng chữ (clsTag bỏ ký hiệu !! ?! ??), tóm tắt 1 dòng (#reviewSummary .rv-sum), "Nhận xét cả ván" ở #reviewMore dưới bàn,
  biểu đồ #reviewChart nằm trong play-board (cột phải desktop), ẩn khi không có lỗi; bỏ nút #rvStart (dùng nút thanh công cụ).
- Nút phụ "Sao chép thế cờ / Đấu với máy từ thế này" gom vào `<details class="more-box tool-more">Thêm`.
- Thông báo nổi ≤899px hiện ở đầu màn; toast 3s.

## 2026-10-09 — PR #8 (rà UI/UX 37 mục) đã merge vào main.

## 2026-10-09 — Giữ tên "Kỳ viện" / "Sa trường" (người dùng chốt, sau khi C9 đã đổi sang Học/Chơi)
- KHÔNG đổi tên hai khu nữa. Phần cấu trúc của C9 vẫn giữ: thẻ "Đấu máy" nằm ở hàng thẻ Sa trường (cạnh "Đấu người").

## 2026-10-09 — Nhạc: người dùng chê 'tiếng kèn hơi ghê'
- Nguyên nhân: giọng đàn nhị dùng sóng răng cưa + đỉnh 1.1kHz (+5dB) → nghe như kèn đồng.
- Sửa: nhị = tam giác + 18% răng cưa, lowpass ≤1600Hz (f*3), đỉnh 700Hz chỉ +2dB, vào chậm 0.25s. KHÔNG quay lại sawtooth thuần cho giọng chính.

## 2026-10-09 — Tên đối thủ máy (đấu xếp hạng) phải giống nick người thật
- Người dùng: tên kiểu "Cờ Thủ Nam Định" nhìn là biết bot. Ranked.botNick (src/js/30-ranked.js, dùng chung server qua build-server) giờ chỉ sinh:
  tên riêng, họ + tên, tên + họ, tuan1998, hungnguyen, hung.nguyen, khanh_96, tlong02, "Hiếu P.". KHÔNG dùng tên chủ đề (Cờ Thủ, Pháo Đầu, địa danh, xX..Xx, Bé Mèo Ú…).
- rng xorshift: seed gần nhau ra số đầu giống nhau → bỏ 4 số đầu. Ván dở cũ giữ tên đã lưu.

## 2026-10-09 — Giật trang khi bấm 'Nước tiếp' (khai cuộc, điện thoại/máy tính bảng)
- Nguyên nhân: renderMoveLog dùng act.scrollIntoView({block:'nearest'}) → kéo cả trang tới dòng biên bản mới (biên bản nằm dưới bàn, không giới hạn chiều cao trên ≤899px).
- Sửa: chỉ cuộn bên trong khung biên bản (khi khung tự cuộn được). markTabRow cũng bỏ scrollIntoView, chỉ cuộn ngang hàng thẻ.
- KHÔNG dùng scrollIntoView cho phần tử con khi chỉ muốn cuộn trong khung. Test: test/e2e/scroll.e2e.js.

## 2026-10-09 — Tự đi lại khai cuộc: nhận nước đối xứng trái ↔ phải
- Người dùng muốn luyện Pháo trái (P8-5) khi bài là Pháo phải (P2-5). trainer.other = mirrorLine(mỗi biến) (cột c → 8-c);
  khi người chơi đi đúng bản đối xứng (mọi nước đã đi khớp bản đó) thì hoán trainer.lines/other, máy đi theo hướng mới.
  Máy cũng tự chọn ngẫu nhiên hướng (50%) khi thế cờ còn đối xứng. mirrorCaption đổi ký hiệu (cột đầu 10-n; số cuối đổi khi '-' hoặc M/T/S),
  'cột N'/'Tốt N' → 10-N, '<quân|bên|cánh…> trái/phải' đổi chiều (không đổi chữ 'phải' nghĩa 'cần'). Test: test/trainer-mirror.test.js.

## 2026-10-11 — Nhạc nền đổi sang tệp nhạc người dùng gửi (Relax TMD, người dùng xác nhận ĐÃ ĐƯỢC PHÉP dùng)
- Nguồn: file 27MB/91 phút → cắt 6 phút (1.3s–361.3s), mono 32kHz, mp3 40kbps, loudnorm, fade vào 3s/ra 5s → src/assets/nhac-nen.mp3 (1.8MB).
- tools/build.js chép src/assets/* cạnh trang (dist/, _site/). App KHÔNG nhúng nhạc: Audio preload='none', chỉ tải khi bật nhạc (người dùng dặn giữ app nhẹ).
- Không tải được tệp (thiếu file, mất mạng) → tự dùng nhạc tự sinh 'Kỳ đình' cũ (giữ code làm dự phòng).
- Artifact app: publish kèm files {'nhac-nen.mp3': 'dist/nhac-nen.mp3'}.

## 2026-10-11 — Nhạc dự phòng 'Kỳ đình' chỉnh theo phong cách tệp nhạc chính (người dùng hỏi)
- Phân tích bài gốc (numpy/scipy): ~68 bpm, 3,5 tiếng gảy/giây, giọng quanh Fa, trầm <250Hz ~38%, chủ yếu đàn tranh + sáo trúc.
- Synth: BEAT 60/68, dịch giọng Rê→Fa (TR=2^(3/12) cho SC, BASS, drone), dẫn giai điệu chỉ sáo trúc + đàn tranh (zhengLead: gảy, vuốt từ dưới, vê nốt dài);
  BỎ hẳn đàn nhị và tỳ bà; tranh rải 8 tiếng/4 phách; cổ cầm thêm quãng tám dưới. Đo lại: 3,47 tiếng/giây, trầm 38% (khớp bài gốc).
- Không chép giai điệu bài gốc, chỉ phong cách.

## 2026-10-11 — Bỏ hẳn nhạc tự sinh 'Kỳ đình' (người dùng: không cần, chỉ dùng file đã gửi)
- Music module giờ chỉ phát nhac-nen.mp3 (Audio, preload none, lặp, fade). Không tải được → tự tắt (nút về 'Tắt'), không có dự phòng.
- Bỏ toàn bộ code Web Audio của nhạc (flute/zheng/qin/bell/arp…): app nhỏ đi ~12KB. Âm thanh nước đi (Sound) vẫn giữ.

## 2026-10-13 — Đổi nhạc nền sang 'Vô Ưu Tịnh Độ' (ZenMusics), người dùng xác nhận ĐÃ ĐƯỢC PHÉP
- Cắt 6 phút từ giây thứ 2 (file gốc 86 phút), mono 32kHz 40kbps, loudnorm, fade vào 3s/ra 5s → src/assets/nhac-nen.mp3 (1.8MB), thay bài Relax TMD cũ. Giữ nguyên tên tệp/cách phát (preload none, lặp, thiếu tệp thì tự tắt).

## 2026-12-06 — Bản máy tính không full chiều ngang, chữ phân tích ván nhỏ (người dùng báo)
- Nguyên nhân: .app-main/.topbar/.tabs bị chặn max-width 1180px (1440px khi ≥1500px) → màn 1920 trống ~264px mỗi bên; cột bảng phụ cố định 320/380px, chữ review-detail 14,5px.
- Sửa (src/style.css, ≥900px): max-width:none, lề --pg:clamp(24px,3vw,64px); cột bảng phụ minmax(340px,560px) → 400–640px (≥1500) → 440–780px (≥1900); chữ review-detail 16,5/18/19px, side-tab, movelog, rv-sum to hơn theo cỡ màn.
- Bàn cờ vẫn bị giới hạn theo chiều cao màn (--bw ≤ 880px) nên màn 2560 vẫn còn khoảng trống hai bên cụm bàn+bảng (căn giữa) — chủ ý, KHÔNG kéo bàn cờ quá chiều cao màn.
- Thử ảnh chụp bằng playwright: đăng ký qua registerUI (tên đăng nhập ≥ ~5 ký tự, 'v1' bị từ chối); mở phân tích bằng openReview(gameToRecord()) vì nút #aiReviewBtn ẩn khi ván chưa kết thúc.

## 2026-12-06 — Rà wording nút bấm
- Trong app "máy" = đối thủ máy tính → KHÔNG đặt nhãn kiểu "Theo máy" cho giao diện (đổi thành "Theo thiết bị").
- Thống nhất: nút bắt đầu ván với máy từ một thế luôn là "Đấu với máy từ thế này" (reviewPlayBtn trước đó là "Chơi lại từ thế này"). Nút phải có danh từ rõ: "Vào phòng", "Nhập tiến độ", "Danh sách chiến thuật".
- Giữ nguyên có chủ ý: chính tả "Huỷ/hoà/Xoá" (cả app dùng một kiểu), "Đi lại" (thuật ngữ cờ = xin đi lại/takeback), "Lỗi tiếp theo (2/5)" trong khung chi tiết (có bộ đếm) so với "Lỗi tiếp" trên thanh nút hẹp.

## 2026-12-06 — Rà Phân tích ván sau một ván chơi hết (3 ván thử, Đỏ = máy cấp 2 giả người, Đen = cấp 4)
- ĐÃ SỬA: .tl-body (danh sách tổng quan) là flex column nên nhãn xếp loại (Đáng ngờ / Sai lầm…) bị kéo thành thanh dài với độ rộng lộn xộn → thêm align-items:flex-start.
- CHƯA SỬA, chờ người dùng quyết:
  1) Độ chính xác bị thổi phồng khi đã thua: 86% / 91% / 91% dù Thua bằng chiếu bí, vì sau khi đã bị thế thua hẳn, các nước còn lại gần như không mất điểm (đường thế cờ nằm sát đáy). Hiện chỉ có 1 dòng giải thích "nhiều nước tốt dồn lại" trong Nhận xét cả ván (13-review.js ~241), chưa đúng nguyên nhân. Hướng: tính độ chính xác chỉ tới khi thế cờ còn cứu được, hoặc hiển thị kèm "tính đến nước X".
  2) "Lỗi đắt nhất" có lúc chỉ xếp "Đáng ngờ" (ván 1: nước 38 X2-3, gắn "bước ngoặt") trong khi có 3 nước "Sai lầm nặng" → mâu thuẫn nhãn. Xảy ra khi thế đã thua (classifyPly nén điểm). Lời giải thích của nước đó cũng không nhắc nguy cơ bị chiếu bí.
  3) Ký hiệu "Xt-4", "Xt.1", "Xt.2" (Xe trước) xuất hiện trong chuỗi "Máy có thể đáp lại" mà không giải thích ở chỗ đó; ngoài ra "nước chuyển quân thầm lặng" nghe gượng (gợi ý: "nước đi chậm: không ăn, không chiếu, chưa tạo đe doạ").
- Ngoài ra: Tổng kết và Nhận xét cả ván lặp nguyên "Thói quen cần luyện" (2 chỗ cùng nội dung).

## 2026-12-06 — Đã sửa 3 vấn đề nội dung Phân tích ván (src/js/13-review.js, 05-coach.js)
- Độ chính xác: summarizeAnalysis chỉ tính tới nước đầu tiên mà winChance(bestScore) ≤ LOST_WIN (-0.8, ≈ thua hơn một Xe), cần ≥ ACC_MIN_MOVES (5) nước; hiện "tính đến nước X, sau đó thế cờ đã thua hẳn" (an.accTo). Ván phân tích từ bản cũ được cập nhật lại a.accuracy khi mở (applyStoredAnalysis). KHÔNG tính cả những nước sau khi đã thua hẳn — chúng không "mất điểm" nên kéo độ chính xác lên ảo.
- turningPoint (lỗi đắt nhất / "bước ngoặt"): xếp theo xếp loại (blunder>mistake>inacc) rồi tới mức tụt winChance; KHÔNG dùng p.loss điểm thô (khi đã thua hẳn điểm thô tụt mạnh dù cơ hội thắng không đổi → nhãn mâu thuẫn).
- tsNote: tự thêm dòng giải thích khi ký hiệu có t/g/s thay số cột. "thầm lặng" → "đi chậm". Màn Tổng kết chỉ nhắc 1 thói quen + trỏ sang Nhận xét cả ván (không lặp danh sách). Dòng "nhưng vẫn thua" đổi lý do cho đúng: ván thua do vài nước sai lầm lớn, không phải do trung bình cộng.
- 4 test mới trong test/review.test.js.
## 2026-11-28 — Trang Sát cục/Chiến thuật/Tàn cuộc bị khuất đáy trên laptop cao ~944px (người dùng gửi ảnh)
- Nguyên nhân: --lbw (cỡ bàn ở .lesson-body) trừ 270px chiều cao, nhưng tiêu đề + nút Danh sách + thẻ ví dụ + chú thích chiếm ~330px → chú thích/nút Làm lại/Xem lời giải và hàng Trước/Tiếp tụt dưới mép màn, phải cuộn.
- Sửa: --lbw trừ 335px (đo: 1548×944, 1366×768, 1920×969 đều vừa một màn); hàng .lesson-foot (Trước/Tiếp) chuyển vào cuối .lesson-text bằng JS ở 21/22/23 (cột trái đang trống; điện thoại vẫn position:fixed dính đáy).
- Gotcha: phần dính (sticky) của cột bàn không có tác dụng khi cột chữ ngắn hơn cột bàn — đừng trông cậy vào sticky để giữ bàn trong màn.
- Gotcha: test cần `npm ci` (thiếu jsdom thì 11 test fail, không phải do code). Cổng đăng nhập bắt buộc server; khi đo bố cục bằng Playwright thì remove #authGate rồi gọi showTab('chienthuat'); openSatcuc(...).

## 2026-11-29 — Phân tích ván: cuộn đọc giải thích làm mất bàn cờ (người dùng gửi ảnh, màn ~1386×942)
- Nguyên nhân: #reviewDetail (khung Giải thích) cao ~1500px nên phải cuộn cả trang; bàn cờ (cột trái của .play-layout) không dính → trôi mất.
- Sửa (src/style.css, trong @media ≥900px): bàn cờ review position:sticky dưới thanh trên; .side-pane[explain] có max-height = 100vh − sticky-top − 480px (tối thiểu 200px) + overflow-y:auto → cột phải vừa một màn hình, nút Lỗi trước/tiếp không trôi.
- Gotcha: .play-layout cho bàn span 40 hàng; đổi sang span 5 thì chiều cao bàn bị chia đều vào các hàng cột phải (giãn khoảng cách) → phải thêm grid-template-rows:repeat(4,min-content) minmax(0,1fr) và align-self:start cho side-panel (chỉ trong #aiReviewCard).
- Hằng số 480px = chiều cao các phần phía trên khung giải thích trong cột phải (bước, thanh nút, biểu đồ, Thêm, tab) — nếu thêm/bớt phần ở cột phải thì chỉnh lại.
- Chưa làm: điện thoại/máy tính bảng (<900px) giữ nguyên (bảng phụ nằm dưới bàn, cuộn trang như cũ). Đo bằng ván mẫu test/fixtures/review-game.json: addInitScript đặt localStorage xq_ai_history, remove #authGate, showTab('may'); openReview(loadHistory()[0]); reviewGo(reviewErrors()[0].k).

## 2026-11-29 — Rà soát lỗi tương tự (bàn cờ trôi mất khi cuộn) trên mọi màn có bàn cờ
- Đo bằng Playwright ở 1386×942, 1366×650, 1920×969, 1024×768, 900×700. Lỗi thật: Ván danh thủ (cột giải thích nước ~23 cao 611px → layout 1294px, bàn mất khi cuộn) và biên bản (.movelog cố định 520px) ở màn thấp ≤~700px (đấu máy, khai cuộc, trainer, phòng Sa trường dùng chung .play-layout).
- Sửa chung (src/style.css, ≥900px): .play-layout > .play-board > .board-shell sticky; .side-pane[explain] max-height theo 100vh − sticky-top − var(--side-above,480px) (đặt #masterCard{--side-above:400px}); .play-side .movelog max-height = min(520px, max(160px, 100vh − sticky-top − 310px)).
- KHÔNG phải lỗi: Khai cuộc cuộn dài vì dưới bàn còn mục tóm tắt + thông tin + nút 'Tự đi lại' (trainer-cta) — bàn rời màn khi cuộn tới đó là đúng. Học luật đã có sticky riêng (.lesson-demos).
- Chưa kiểm chứng: phòng Sa trường (cần server, mạng chặn) — chỉ suy từ CSS dùng chung với đấu máy. Điện thoại/tablet dọc (<900px) giữ nguyên (bảng phụ nằm dưới bàn).
- Gotcha: span 40 hàng của bàn cờ trong .play-layout khiến cột phải dài có ~390px trống cuối (khoảng cách hàng); đã né cho #aiReviewCard bằng span 5 + hàng cuối 1fr.

## 2026-10-27 — Sửa 14 mục review UX (docs/ux-review-2026-10-24.md, người dùng: "Fix tất cả")
- **Bỏ cổng bắt buộc đăng nhập** (người dùng chốt, thay quyết định "Bắt buộc đăng nhập" ngày 2026-10-08): học + đấu máy dùng không cần tài khoản,
  tiến độ lưu trên máy; chỉ Đấu người / Bạn bè / Xếp hạng cần đăng nhập. Đăng nhập sau thì dùng cơ chế gộp tiến độ sẵn có.
- **Hộp hỏi trình độ 1 lần** (người dùng chọn, KHÔNG phải màn "Bắt đầu" đã bị bác): hộp thoại 3 lựa chọn lúc mới vào, không thêm tab/màn.
- Đã làm cả 14 mục: gỡ `#authGate` (+ CSS, test); nút chính mọi chỗ mời tài khoản = "Tạo tài khoản", "Đã có tài khoản? Đăng nhập" là link phụ.
  Form đăng ký: bỏ "Nhập lại mật khẩu", "Tên hiển thị" gập trong `<details id="rgNameBox">`; `fieldHTML(...,hint)` — lỗi thay chỗ gợi ý bằng CSS.
  Mã khôi phục: dòng `#rcWhy` dưới nút mờ, nút Chia sẻ (navigator.share, không có ở Artifact). Lời chào sau đăng ký chỉ nói "đã lưu tiến độ" khi máy có tiến độ.
- Hộp hỏi trình độ: `initOnboarding(hadProgress)` ở 25-boot, cờ `xq_onboarded`. PHẢI đo `hadProgress` trước `renderLesson()` vì mở bài 1 là ghi `xq_lessons_done`.
  Test jsdom: `load()` mặc định đặt `xq_onboarded='1'`; e2e dùng `skipOnboarding(page)` (addInitScript) trước `goto`.
- Sa trường lần đầu mở Đấu máy (`currentStab` mặc định 'may'); link `?room=` gọi `showStab('phong')`, KHÔNG `showZone('satruong')` (sẽ rơi vào Đấu máy).
- Elo: chưa đủ 5 ván xếp hạng (`user.ranked` false) → Tôi/thẻ xếp hạng/bảng xếp hạng hiện "Chưa xếp hạng · còn N ván" (`Account.unrankedLeft`).
- Bài tập trùng tên đánh "số n" (`puzzleNo`); chip chủ đề hiện đã giải/tổng; chuỗi ngày luôn hiện ở thẻ Bài hôm nay; `#todayStrip` đầu Học luật chỉ hiện khi chưa làm bài hôm nay VÀ (chuỗi>0 hoặc đã xem ≥3 bài).
- Bài học điện thoại: `LESSON_LEADS` (câu chốt) trên bàn cờ; mục lục là bảng nổi dưới thanh Bài trước/Bài tiếp (z-index 34 < 35 để nằm dưới thanh).
- Link kết bạn `?ketban=<tên>`: `Online.appLink`, đã đăng nhập thì thông báo "Kết bạn", chưa thì mời tạo tài khoản rồi hỏi lại.
- Nút nhạc trên đầu có chữ "Nhạc bật/tắt". "Đăng xuất mọi thiết bị" thành link phụ (kể cả máy này).

## 2026-12-11 — Đợt rà UI/UX (nhánh claude/ui-ux-pass-dec11)
- Máy tính ≥900px: vào khai cuộc/Tự đi lại/đấu máy/bài tập thì revealBoard cuộn bàn lên đầu → nút quay lại + tên + nhánh bị khuất dưới header. Sửa: bọc chúng trong `.play-head` đặt TRONG `.play-layout` (cột 2, ở trên thanh nút). Dưới 900px giữ thứ tự cũ.
- revealBoard (07-ui-common.js) giờ lấy top = min(dải người chơi, bàn), bottom = max — vì trên máy tính dải người chơi có thể nằm thấp hơn đỉnh bàn.
- Khai cuộc: tóm tắt/Ý chính/Bẫy/Tự đi lại chuyển vào `.play-extra` (cột phải); trên máy tính CTA "Tự đi lại" lên đầu bằng CSS order:-1 (DOM giữ nguyên để điện thoại không đổi thứ tự). Tab biên bản khai cuộc đổi "Các nước trong thế này" (cũ "Các nước đã đi" sai vì liệt kê cả nước chưa đi).
- Học luật: chữ to hơn chỉ trong `.lesson-card` (15.5px, max 68ch; ≥1500px 17px) — KHÔNG áp cho .lesson-body chung vì phá vừa-một-màn của Chiến thuật/Sát cục/Tàn cuộc (PR #17).
- Đấu máy: ≥1100px chia 2 cột (thiết lập | Các ván đã chơi).
- Bài tập: `puzzleNo` đánh số theo đúng thứ tự hiển thị (độ khó rồi chỉ số) nên lưới hiện số 1, 2, 3 tăng dần; thẻ Bài hôm nay dùng `puzzleName` (có "· số n") cho khớp tên khi mở bài.
- Điện thoại ≤600px: nút toolbar xếp dọc (icon trên chữ) — các nút chữ-trước-icon (#masterNext,#openingNext,#reviewNextMistake,#puzzleNextBtn) phải đặt `order:-1` cho .ic theo id; selector `.ic:last-child:not(:first-child)` KHÔNG ăn vì text node không tính là phần tử.
- Chưa đổi: Ván danh thủ, Phân tích ván, phòng Sa trường (cần server).
- Sa trường: tab "Đấu máy" đứng đầu, trước "Đấu người" (người dùng đồng ý 2026-12-11), khớp với việc lần đầu vào Sa trường mở Đấu máy.
- CI e2e `ranked.e2e.js` (đoạn tải lại trang rồi chờ `[data-resume]`) từng đỏ một lần rồi xanh lại trên cùng commit aed85f8 → nhạy thời gian, không do giao diện.
