// Phân tích ván: đi qua các lỗi theo thứ tự ván (tổng quan → lỗi 1 → … → tổng kết),
// lời giải thích có mục đích và cách nghĩ. Dùng một ván đã phân tích sẵn (fixtures) để chạy nhanh.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { load } = require('./helpers/load');

const HIST = fs.readFileSync(path.join(__dirname, 'fixtures', 'review-game.json'), 'utf8');
const txt = el => el.textContent.replace(/\s+/g, ' ').trim();

function open() {
  const r = load({ fresh: true, storage: { xq_ai_history: HIST } });
  r.window.eval('showTab("may"); openReview(loadHistory()[0]);');
  const errs = () => [...r.window.eval('reviewErrors()')].map(p => p.k);
  return { ...r, errs, step: () => txt(r.document.querySelector('#reviewStep')), det: () => r.document.querySelector('#reviewDetail') };
}

test('mở phân tích ở trang tổng quan (không nhảy tới lỗi lớn nhất)', () => {
  const { document, errs, step, det } = open();
  assert.match(step(), /^Tổng quan/);
  const items = [...det().querySelectorAll('.tl-phase .tl-item')].map(b => +b.dataset.k);
  assert.ok(items.length >= 5);
  assert.deepEqual(items, errs());
  assert.deepEqual(items, [...items].sort((a, b) => a - b), 'dòng thời gian phải theo thứ tự ván');
  assert.ok(det().querySelector('.tl-star'), 'thiếu đánh dấu lỗi đắt nhất');
  assert.match(document.querySelector('#reviewNextMistake').textContent, /Bắt đầu/);
});

test('đi qua từng lỗi theo thứ tự rồi tới tổng kết; lùi lại được tới tổng quan', () => {
  const { document, errs, step, window } = open();
  const list = errs(), next = () => document.querySelector('#reviewNextMistake').click();
  for (let i = 0; i < list.length; i++) {
    next();
    assert.equal(window.eval('review.idx'), list[i]);
    assert.match(step(), new RegExp(`^Lỗi ${i + 1}/${list.length}`));
  }
  next();
  assert.match(step(), /^Tổng kết/);
  assert.equal(document.querySelector('#reviewNextMistake').disabled, true, 'không quay vòng về lỗi đầu');
  for (let i = list.length - 1; i >= 0; i--) {
    document.querySelector('#reviewPrevMistake').click();
    assert.equal(window.eval('review.idx'), list[i]);
  }
  document.querySelector('#reviewPrevMistake').click();
  assert.match(step(), /^Tổng quan/);
});

test('mỗi lỗi có đoạn nối, lý do, mục đích và cách nghĩ của nước nên đi', () => {
  const { document, errs, det } = open();
  for (let i = 0; i < Math.min(6, errs().length); i++) {
    document.querySelector('#reviewNextMistake').click();
    const t = txt(det());
    assert.match(t, /Từ đầu ván|Kể từ lỗi trước/, 'thiếu đoạn nối');
    assert.match(t, /Vì sao chưa tốt|Bỏ lỡ cơ hội gì/);
    assert.match(t, /Thế cờ: trước nước này .+ → sau nước này/);
    assert.match(t, /Mục đích:/);
    assert.match(t, /Cách nghĩ:/);
    assert.doesNotMatch(t, /undefined|NaN/);
  }
});

test('lọc "chỉ sai lầm lớn" bỏ các nước không chính xác', () => {
  const { window, errs, det } = open();
  const all = errs().length;
  const box = det().querySelector('#rvOnlyBig');
  box.checked = true; box.dispatchEvent(new window.Event('change'));
  const big = errs().length;
  assert.ok(big < all && big > 0, `${big} / ${all}`);
  assert.equal(window.localStorage.getItem('xq_review_big'), '1');
});

test('Coach.intent: ăn quân miễn phí, chiếu bí, cứu quân đều có mục đích và cách nghĩ', () => {
  const { T } = load();
  const { Coach, PUZZLES } = T;
  const mate = PUZZLES.find(p => p.type === 'mate');
  assert.equal(Coach.intent(mate.board, mate.solution)[0].key, 'mate');
  const cap = PUZZLES.find(p => p.id === 'free-horse');
  const it = Coach.intent(cap.board, cap.solution)[0];
  assert.equal(it.key, 'capture-free');
  assert.match(it.goal, /Pháo Đen cột/);
  assert.ok(it.think.length > 20);
});

test('xếp hạng nước theo cơ hội thắng: !!, !, (không dấu), ?!, ?, ??', () => {
  const { window } = load();
  const c = o => window.eval(`classifyPly(${JSON.stringify(o)})`);
  const base = { inBook: false, sameAsBest: false, second: null };
  assert.equal(c({ ...base, inBook: true, best: 0, played: -900 }), 'book');
  assert.equal(c({ ...base, sameAsBest: true, best: 50, played: 50 }), 'best');
  assert.equal(c({ ...base, best: 50, played: 20 }), 'good');
  assert.equal(c({ ...base, best: 0, played: -80 }), 'inacc');
  assert.equal(c({ ...base, best: 0, played: -160 }), 'mistake');
  assert.equal(c({ ...base, best: 0, played: -300 }), 'blunder', 'thế cân bằng mà mất một Mã là sai lầm nghiêm trọng');
  // đang thắng đậm, bỏ lỡ chiếu bí nhưng vẫn hơn hẳn → chỉ "?!", không phải "??"
  assert.equal(c({ ...base, best: 29990, played: 900 }), 'inacc');
  // đang thắng đậm rồi đánh rơi hết → vẫn là "??"
  assert.equal(c({ ...base, best: 900, played: -100 }), 'blunder');
  // nước duy nhất: nước thứ hai kém hẳn
  assert.equal(c({ ...base, sameAsBest: true, best: 0, played: 0, second: -400 }), 'great');
  assert.equal(c({ ...base, sameAsBest: true, best: 0, played: 0, second: -400, sacrifice: true }), 'brilliant');
  assert.equal(c({ ...base, sameAsBest: true, best: 0, played: 0, second: -400, recapture: true }), 'best', 'ăn lại quân không tính là nước hay');
  assert.equal(c({ ...base, sameAsBest: true, best: 0, played: 0, second: -400, forced: true }), 'best', 'nước bắt buộc không tính là nước hay');
});

test('nhãn bằng chữ (không ký hiệu), nước tốt có gợi ý hay hơn, phân tích phong cách dưới bàn cờ', () => {
  const { document, window, det } = open();
  const top = document.querySelector('#reviewSummary');
  const sum = document.querySelector('#reviewMore');
  const legend = txt(sum.querySelector('.cls-legend'));
  for (const s of ['Sai lầm nặng', 'Đáng ngờ', 'nước duy nhất', 'thí quân']) assert.ok(legend.includes(s), s);
  // nước "tốt" khác nước máy chọn → có mục "Nước tối ưu hơn" với mục đích
  const good = [...window.eval('review.an.plies')].find(p => p.color === window.eval('review.rec.human') && p.cls === 'good' && p.bestMove);
  assert.ok(good, 'ván mẫu cần có nước "tốt"');
  assert.ok(det().querySelector(`.better-list .tl-item[data-k="${good.k}"]`), 'tổng quan thiếu danh sách nước tốt còn tối ưu hơn');
  window.eval(`reviewGo(${good.k})`);
  const t = txt(det());
  assert.match(t, /Nước hay hơn/);
  assert.match(t, /Mục đích:/);
  assert.ok(document.querySelector('#rvShowBest'), 'thiếu nút xem nước tốt hơn');
  // phong cách + đề xuất thế khai cuộc mở được
  const st = txt(sum.querySelector('.style-box'));
  assert.match(st, /Phong cách của bạn/);
  assert.match(st, /Tấn công|Cân bằng|Chắc chắn/);
  assert.match(st, /Nên học tiếp/);
  assert.doesNotMatch(st, /undefined|NaN/);
  assert.doesNotMatch(txt(top) + legend, /[★✓✗📖]|\?\?|\?!/, 'nhãn chỉ dùng chữ');
  const op = sum.querySelector('[data-op]');
  op.click();
  assert.equal(document.querySelector('#openingDetailCard').hidden, false);
});

test('"lỗi đắt nhất" (bước ngoặt) luôn là lỗi có xếp loại nặng nhất, khớp nhãn hiển thị', () => {
  const { window, errs } = open();
  const rank = { inacc: 1, mistake: 2, blunder: 3 };
  const cls = window.eval('reviewErrors().map(p=>p.cls)');
  const tpCls = window.eval('turningPoint().cls');
  assert.equal(rank[tpCls], Math.max(...[...cls].map(c => rank[c])));
  assert.ok(errs().length > 0);
});

test('độ chính xác chỉ tính tới khi thế cờ còn cứu được (thua hẳn rồi thì không kéo điểm lên ảo)', () => {
  const { window } = open();
  const r = JSON.parse(window.eval(`(() => {
    const rec = { human: 'red' };
    const mk = (k, best, played) => ({ k, color: k % 2 ? 'black' : 'red', cls: 'best', bestScore: best, played });
    // 8 nước đầu hơi mất điểm, từ nước thứ 9 thế đã thua hẳn (-1500) và đi gì cũng "không mất điểm"
    const early = [...Array(8)].map((_, i) => mk(i * 2, 0, -300));
    const late = [...Array(20)].map((_, i) => mk(16 + i * 2, -1500, -1500));
    const lostGame = summarizeAnalysis(rec, [...early, ...late], -2000);
    const onlyEarly = summarizeAnalysis(rec, early, -2000);
    const shortLoss = summarizeAnalysis(rec, [...early.slice(0, 3), ...late], -2000);   // thua quá sớm: không đủ nước để chấm riêng
    return JSON.stringify({ lost: lostGame.accuracy, early: onlyEarly.accuracy, accTo: lostGame.accTo, noCut: onlyEarly.accTo, shortCut: shortLoss.accTo });
  })()`));
  assert.equal(r.lost, r.early, 'phần sau khi thua hẳn không được tính vào độ chính xác');
  assert.equal(r.accTo, 9);
  assert.equal(r.noCut, null);
  assert.equal(r.shortCut, null);
  assert.ok(r.lost < 80);
});

test('chú thích t/s/g chỉ hiện khi ký hiệu có chữ t/g/s thay số cột', () => {
  const { window } = open();
  assert.match(window.eval('tsNote("Máy <b>Xt-4</b> → Bạn <b>X2.1</b>")'), /Chữ.*thay cho số cột/);
  assert.match(window.eval('tsNote("<b>Bg.1</b>")'), /Chữ/);
  assert.equal(window.eval('tsNote("<b>X2-4</b> và <b>Tg5.1</b>")'), '');
});

test('màn Tổng kết chỉ nhắc 1 thói quen và trỏ sang "Nhận xét cả ván", không lặp cả danh sách', () => {
  const { document, errs, det } = open();
  for (let i = 0; i <= errs().length; i++) document.querySelector('#reviewNextMistake').click();
  assert.equal(det().querySelectorAll('.lesson-list li').length, 1);
  assert.match(txt(det()), /Nhận xét cả ván/);
});
