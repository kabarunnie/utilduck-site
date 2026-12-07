/* 유틸덕 AI 조합 가성비 계산기. #tool-data(공식 확인 가격만). 달러는 입력 환율로 '환산 약' 원화.
   같은 종류(대화형 AI 어시스턴트) 구독이 2개 이상이면 겹침으로 표시한다. */
(function () {
  function pn(s, p) { return p.disp || (p.name.indexOf(s.name) === 0 ? p.name : s.name + ' ' + p.name); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function usd(n) { return 'US$' + (Math.round(n * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function krw(p, fx) { return p.currency === 'USD' ? p.monthly * fx : p.monthly; }
  function combo(items, fx) {
    var t = 0, u = 0, k = 0;
    items.forEach(function (it) { if (it.p.currency === 'USD') u += it.p.monthly; else k += it.p.monthly; t += krw(it.p, fx); });
    return { total: t, year: t * 12, usd: u, krw: k };
  }
  var el = document.getElementById('tool-data'); if (!el) return;
  var data = JSON.parse(el.textContent || '{}'), S = data.services || [], fxd = data.fx || {};
  var $ = function (id) { return document.getElementById(id); };
  $('ai-fx').value = fxd.rate || '';
  $('ai-fxnote').innerHTML = fxd.url ? '기본값: <a href="' + esc(fxd.url) + '" rel="noopener" target="_blank">유럽중앙은행 기준환율</a> ' + esc(fxd.date) + ' 고시로 계산한 1달러 = ' + esc(fxd.rate) + '원(환율값, 결제 금액 아님). 해외 결제 수수료는 넣지 않았습니다.' : '';
  S.forEach(function (s, i) {
    var opts = s.plans.map(function (p, j) { return '<option value="' + j + '">' + esc(p.name + ' — ' + p.label) + '</option>'; }).join('');
    var d = document.createElement('div'); d.className = 'row';
    d.innerHTML = '<label for="ai-sel-' + i + '"><input type="checkbox" id="ai-chk-' + i + '"' + (i < 2 ? ' checked' : '') + '> ' + esc(s.name) + '</label><select id="ai-sel-' + i + '">' + opts + '</select>';
    $('ai-rows').appendChild(d);
  });
  function run() {
    var fx = +$('ai-fx').value || fxd.rate || 0, items = [];
    S.forEach(function (s, i) { if ($('ai-chk-' + i).checked) items.push({ s: s, p: s.plans[+$('ai-sel-' + i).value] }); });
    var out = $('ai-result');
    if (!items.length) { out.innerHTML = '<p>AI 구독을 하나 이상 체크하세요.</p>'; return; }
    var c = combo(items, fx);
    var lines = items.map(function (it) {
      var cond = it.p.cond === '월간 결제' ? '월간 결제 기준' : '연간 결제 월 환산';
      var pre = it.p.annual && it.p.cond !== '월간 결제' ? ' · 연 ' + (it.p.currency === 'USD' ? usd(it.p.annual) : won(it.p.annual)) + ' 선불 ÷ 12' : '';
      return '<li>' + esc(pn(it.s, it.p)) + ': ' + (it.p.currency === 'USD' ? usd(it.p.monthly) + '(환산 약 ' + won(it.p.monthly * fx) + ', ' + cond + pre + ')' : won(it.p.monthly) + '(' + cond + pre + ')') + (it.p.from ? ' · 시작가' : '') +
        (it.p.src_checked ? ' <span class="small">· 확인일 ' + esc(it.p.src_checked) + '</span>' : '') + '</li>';
    }).join('');
    var chat = items.filter(function (it) { return it.s.id !== 'googleone'; }).length;
    var html = '<p>한 달 합계: <strong>환산 약 ' + won(c.total) + '</strong>(월간 결제·연간 결제 월 환산 합계) · 1년 <strong>환산 약 ' + won(c.year) + '</strong>(12개월 기준)</p>' +
      (c.usd ? '<p class="small">달러 결제분 ' + usd(c.usd) + '/월(월간 결제·월 환산 합계)은 환율 ' + fx.toLocaleString('ko-KR') + '원으로 환산했습니다.</p>' : '');
    if (chat >= 2) html += '<p class="warn">대화형 AI 구독이 ' + chat + '개입니다. 글쓰기·요약·검색처럼 겹치는 용도가 많다면 하나만 남겨도 되는지 먼저 확인해 보세요.</p>';
    out.innerHTML = html + '<ul class="reasons">' + lines + '</ul>';
  }
  var t = '';
  S.forEach(function (s) {
    s.plans.forEach(function (p) {
      t += '<tr><th scope="row"><a href="' + esc(s.page) + '">' + esc(s.name) + '</a> ' + esc(p.name.indexOf(s.name) === 0 ? p.name.slice(s.name.length).trim() || p.name : p.name) + '</th><td data-label="요금">' + esc(p.label) + '</td><td data-label="월 기준">' + (p.currency === 'USD' ? usd(p.monthly) : won(p.monthly)) + '(' + (p.cond === '월간 결제' ? '월간 결제 기준' : '연간 결제 월 환산') + ')</td></tr>';
    });
  });
  $('ai-table').innerHTML = '<table><thead><tr><th>요금제</th><th>요금</th><th>월 기준</th></tr></thead><tbody>' + t + '</tbody></table>';
  $('calc').addEventListener('change', run); $('calc').addEventListener('input', run);
  run();
  if (typeof window !== 'undefined') window.__aiCalc = { combo: combo };
})();
