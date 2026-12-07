/* 유틸덕 연간 결제 손익분기 계산기. 데이터는 페이지의 #tool-data(공식 확인 가격만)에서 읽는다.
   손익분기 = 월간 결제 누적액이 연간 결제액 이상이 되는 가장 작은 개월 수. 금액마다 결제 조건을 붙인다. */
(function () {
  function fmt(n, cur) {
    if (cur === 'USD') return 'US$' + (Math.round(n * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 });
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function breakeven(m, y) { return m > 0 ? Math.ceil(y / m - 1e-9) : null; }
  function compare(m, y, n) {
    var mon = m * n, yr = y * Math.ceil(n / 12);
    return { mon: mon, yr: yr, diff: mon - yr };
  }
  var el = document.getElementById('tool-data');
  if (!el) return;
  var data = JSON.parse(el.textContent || '[]');
  var $ = function (id) { return document.getElementById(id); };
  var svc = $('ab-svc'), tier = $('ab-tier'), months = $('ab-months');
  data.forEach(function (s, i) { var o = document.createElement('option'); o.value = i; o.textContent = s.name; svc.appendChild(o); });
  function fillTier() {
    tier.innerHTML = '';
    var s = data[svc.value]; if (!s) return;
    s.pairs.forEach(function (p, i) { var o = document.createElement('option'); o.value = i; o.textContent = p.label + ' — ' + p.monthly_label + ' / ' + p.annual_label; tier.appendChild(o); });
  }
  function run() {
    var s = data[svc.value]; if (!s) return; var p = s.pairs[tier.value || 0]; if (!p) return;
    var n = Math.max(1, Math.min(36, Math.floor(+months.value) || 1)); var cur = p.currency;
    var be = breakeven(p.monthly, p.annual), c = compare(p.monthly, p.annual, n);
    $('ab-limits').innerHTML = '월간 결제 <strong>' + esc(p.monthly_label) + '</strong> · 연간 결제 <strong>' + esc(p.annual_label) + '</strong>';
    var verdict;
    if (c.diff > 0) verdict = n + '개월 쓰면 연간 결제가 <strong>' + fmt(c.diff, cur) + '</strong> 적습니다(월간 결제 ' + n + '번 ' + fmt(c.mon, cur) + ' vs 연간 결제 ' + fmt(c.yr, cur) + ').';
    else if (c.diff < 0) verdict = n + '개월만 쓰면 월간 결제가 <strong>' + fmt(-c.diff, cur) + '</strong> 적습니다(월간 결제 ' + n + '번 ' + fmt(c.mon, cur) + ' vs 연간 결제 ' + fmt(c.yr, cur) + ').';
    else verdict = n + '개월이면 두 방식의 금액이 같습니다(' + fmt(c.mon, cur) + ', 월간 결제 기준).';
    $('ab-result').innerHTML = '<p>손익분기: <strong>' + be + '개월</strong> — 월간 결제를 ' + be + '번 내면 연간 결제액 이상이 됩니다.</p><p>' + verdict + '</p>' +
      '<p class="small">연간 결제 월 환산: ' + (p.ym != null ? fmt(p.ym, cur) + '/월 상당 · 연간 결제(공식 표기).' : fmt(p.annual / 12, cur) + '/월 상당 · 연간 결제(연간 결제액 ÷ 12).') + ' 13개월 이상은 연간 결제를 다시 한 번 내는 것으로 계산했습니다.</p>';
    $('ab-basis').innerHTML = '출처: <a href="' + esc(p.m_src.src_url) + '" rel="noopener" target="_blank">' + esc(p.m_src.src_title) + '</a> (확인일 ' + esc(p.m_src.src_checked) + ') · <a href="' + esc(s.page) + '">' + esc(s.name) + ' 요금표</a>';
    var rows = '';
    [1, 3, 6, 9, 10, 12, 18, 24].forEach(function (k) {
      var x = compare(p.monthly, p.annual, k);
      var better = x.diff > 0 ? '연간 결제가 ' + fmt(x.diff, cur) + ' 적음' : (x.diff < 0 ? '월간 결제가 ' + fmt(-x.diff, cur) + ' 적음' : '같음');
      rows += '<tr><th scope="row">' + k + '개월</th><td data-label="월간 결제 누적">' + fmt(x.mon, cur) + ' · 월간 결제 기준</td><td data-label="연간 결제 누적">' + fmt(x.yr, cur) + ' · 연간 결제 기준</td><td data-label="차이">' + better + '</td></tr>';
    });
    $('ab-table').innerHTML = '<table><thead><tr><th>쓰는 기간</th><th>월간 결제 누적</th><th>연간 결제 누적</th><th>차이</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function manual() {
    var m = +$('ab-m').value, y = +$('ab-y').value, out = $('ab-mres');
    if (!(m > 0) || !(y > 0)) { out.innerHTML = ''; return; }
    var be = breakeven(m, y), c12 = compare(m, y, 12);
    out.innerHTML = '<p>손익분기: <strong>' + be + '개월</strong></p><p>12개월 기준 월간 결제 ' + fmt(c12.mon, 'KRW') + ' vs 연간 결제 ' + fmt(c12.yr, 'KRW') + ' → ' +
      (c12.diff > 0 ? '연간 결제가 ' + fmt(c12.diff, 'KRW') + ' 적습니다.' : (c12.diff < 0 ? '월간 결제가 ' + fmt(-c12.diff, 'KRW') + ' 적습니다.' : '같습니다.')) + '</p>' +
      (be > 12 ? '<p class="small">손익분기가 12개월을 넘으면 연간 결제가 1년 안에는 손해입니다. 입력값을 다시 확인하세요.</p>' : '');
  }
  svc.addEventListener('change', function () { fillTier(); run(); });
  tier.addEventListener('change', run); months.addEventListener('input', run);
  $('ab-m').addEventListener('input', manual); $('ab-y').addEventListener('input', manual);
  fillTier(); run();
  if (typeof window !== 'undefined') window.__abCalc = { breakeven: breakeven, compare: compare };
})();
