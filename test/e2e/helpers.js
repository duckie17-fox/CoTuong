// Tiện ích chung cho test trên trình duyệt thật.
const fs = require('fs');
const path = require('path');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'dist', 'co-tuong.html');
function chromiumPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (!fs.existsSync(base)) return undefined;
  for (const d of fs.readdirSync(base).filter(d => /^chromium-\d+$/.test(d)))
    for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome']) { const p = path.join(base, d, sub); if (fs.existsSync(p)) return p; }
  return undefined;
}
// Bỏ qua hộp hỏi trình độ lần đầu (gọi trước page.goto)
async function skipOnboarding(page) { await page.addInitScript(() => { try { if (!localStorage.getItem('xq_onboarded')) localStorage.setItem('xq_onboarded', '1'); } catch (e) {} }); }
// Mở trang rồi tạo tài khoản từ trang Tôi (PBKDF2 hạ vòng lặp cho nhanh)
async function registerUI(page, url, username, displayName) {
  await skipOnboarding(page);
  await page.goto(url);
  await page.evaluate(() => { Account.api.iterations = 1000; });
  await page.click('.zone-btn[data-zone="toi"]');
  await page.click('#meAuthBtns [data-open-register]');
  await page.fill('#rgUser', username);
  if (displayName) { await page.click('#rgNameBox summary'); await page.fill('#rgName', displayName); }
  await page.fill('#rgPass', 'matkhau123');
  await page.click('#dlgBody button[type=submit]');
  await page.waitForSelector('#rcCode'); await page.check('#rcOk'); await page.click('#rcNext');
  await page.waitForFunction(() => Account.signedIn());   // mở từ link mời thì vào thẳng phòng, không ở lại trang Tôi
}
// Tải lại trang rồi kiểm tra app tự vào lại phòng/phiên đăng nhập. Trong môi trường test (Chromium, context in-memory),
// các khoá localStorage vừa ghi (xq_auth, xq_user, xq_online_token…) thỉnh thoảng KHÔNG tới được tài liệu mới nếu tải lại
// quá sớm sau khi ghi: đo được ~1/4 lần chạy, sự kiện DOMStorage cho thấy khoá được ghi, KHÔNG có lệnh xoá nào (app không
// hề removeItem các khoá đó), và đợi thêm 10 giây vẫn không xuất hiện lại. Trình duyệt thật giữ phiên qua lần tải lại,
// nên ở đây ta chụp localStorage ngay trước khi tải và gieo lại các khoá còn thiếu trước khi script của trang chạy.
async function reloadKeepingStorage(page) {
  const snap = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  await page.addInitScript(s => { try { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); } catch (e) {} }, snap);
  await page.reload();
}
module.exports = { PAGE, chromiumPath, registerUI, skipOnboarding, reloadKeepingStorage };
