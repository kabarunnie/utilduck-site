/* 유틸덕 월 구독료 진단. #tool-data(공식 확인 가격만)를 읽는다. 금액마다 결제 조건을 붙이고,
   함께 쓰는 사람 수로는 공식 한도 안에서 나눌 수 있는 요금제만 나눈다(동시 시청 대수와 구분). */
(function () {
  function pn(s, p) { return p.disp || (p.name.indexOf(s.name) === 0 ? p.name : s.name + ' ' + p.name); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function usd(n) { return 'US$' + (Math.round(n * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function krw(p, fx) { return p.currency === 'USD' ? p.monthly * fx : p.monthly; }
  // 나눌 수 있는가: 가족·가구 요금제이고 공식 최대 인원 안(가구형은 최대 인원 표기가 없으면 같은 가구 조건으로 허용)
  function splittable(p, n) {
    if (n <= 1 || p.share === 'unclear') return false;
    if (p.stype === 'family') return !!p.max && n <= p.max;
    if (p.stype === 'household') return p.max == null || n <= p.max;
    return false;
  }
  // 공식 최대 인원이 있는 가족·가구 요금제인데 입력 인원이 그보다 많으면 금액을 계산하지 않는다(/calculator.html과 같은 방식)
  function overLimit(p, n) { return (p.stype === 'family' || p.stype === 'household') && p.share !== 'unclear' && !!p.max && n > p.max; }
  function diagnose(items, n, fx) {
    var total = 0, mine = 0, usdPart = false, groups = {}, notSplit = [], unclear = [], over = [];
    items.forEach(function (it) {
      var v = krw(it.p, fx); total += v; if (it.p.currency === 'USD') usdPart = true;
      if (overLimit(it.p, n)) over.push(it);
      if (splittable(it.p, n)) mine += v / n; else { mine += v; if (n > 1 && it.p.share === 'unclear') unclear.push(it.s.name); else if (n > 1 && !overLimit(it.p, n)) notSplit.push(it.s.name); }
      (groups[it.s.genre] = groups[it.s.genre] || []).push({ s: it.s, p: it.p, v: v });
    });
    return { total: total, year: total * 12, mine: over.length ? null : mine, usd: usdPart, groups: groups, notSplit: notSplit, unclear: unclear, over: over };
  }
  var el = document.getElementById('tool-data'); if (!el) return;
  var data = JSON.parse(el.textContent || '{}'), S = data.services || [], fxd = data.fx || {};
  var $ = function (id) { return document.getElementById(id); };
  $('md-fx').value = fxd.rate || '';
  $('md-fxnote').innerHTML = fxd.url ? '기본값: <a href="' + esc(fxd.url) + '" rel="noopener" target="_blank">유럽중앙은행 기준환율</a> ' + esc(fxd.date) + ' 고시로 계산한 1달러 = ' + esc(fxd.rate) + '원(환율값, 결제 금액 아님). 카드 결제액은 결제일 환율·수수료에 따라 다릅니다.' : '';
  var rows = $('md-rows');
  S.forEach(function (s, i) {
    var opts = s.plans.map(function (p, j) { return '<option value="' + j + '">' + esc(p.name + ' — ' + p.label) + '</option>'; }).join('');
    var d = document.createElement('div'); d.className = 'row';
    d.innerHTML = '<label for="md-sel-' + i + '"><input type="checkbox" id="md-chk-' + i + '"' + (i < 2 ? ' checked' : '') + '> ' + esc(s.name) + ' <span class="small">(' + esc(s.genre) + ')</span></label><select id="md-sel-' + i + '">' + opts + '</select>';
    rows.appendChild(d);
  });
  function picked() {
    var out = [];
    S.forEach(function (s, i) { if ($('md-chk-' + i).checked) out.push({ s: s, p: s.plans[+$('md-sel-' + i).value] }); });
    return out;
  }
  function run() {
    var items = picked(), n = Math.max(1, Math.min(10, Math.floor(+$('md-ppl').value) || 1)), fx = +$('md-fx').value || fxd.rate || 0;
    var out = $('md-result');
    if (!items.length) { out.innerHTML = '<p>구독을 하나 이상 체크하세요.</p>'; $('md-table').innerHTML = ''; return; }
    var r = diagnose(items, n, fx), approx = r.usd ? '환산 약 ' : '';
    var lines = items.map(function (it) {
      var cond = it.p.cond === '월간 결제' ? '월간 결제 기준' : '연간 결제 월 환산';
      var v = it.p.currency === 'USD' ? usd(it.p.monthly) + '(환산 약 ' + won(it.p.monthly * fx) + ', ' + cond + ')' : won(it.p.monthly) + '(' + cond + ')';
      return '<li>' + esc(pn(it.s, it.p)) + ': ' + v + (it.p.src_checked ? ' <span class="small">· 확인일 ' + esc(it.p.src_checked) + '</span>' : '') + '</li>';
    }).join('');
    var dup = Object.keys(r.groups).filter(function (k) { return r.groups[k].length > 1; });
    var html = '<p>한 달 합계: <strong>' + approx + won(r.total) + '</strong>(월간 결제·연간 결제 월 환산 합계) · 1년이면 <strong>' + approx + won(r.year) + '</strong>(12개월 기준)</p>';
    if (n > 1 && r.over.length) html += '<p class="warn">' + r.over.map(function (it) { return esc(pn(it.s, it.p)) + '은(는) 공식 최대 ' + it.p.max + '명'; }).join(', ') +
      '입니다. 입력한 ' + n + '명은 공식 한도를 넘어 1인당 금액(본인 몫)을 계산하지 않습니다. 사람 수를 ' + Math.min.apply(null, r.over.map(function (it) { return it.p.max; })) + '명 이하로 줄이거나 해당 구독의 체크를 빼 보세요.</p>';
    else if (n > 1) html += '<p>' + n + '명이 함께 쓸 때 본인 몫: <strong>' + approx + won(r.mine) + '</strong>/월(나눌 수 있는 요금제만 ' + n + '명으로 나눔)</p>' +
      (r.notSplit.length ? '<p class="small">나누지 않고 전액으로 계산한 구독: ' + esc(r.notSplit.join(', ')) + ' — 개인용이거나, 가구 밖 사람을 추가 회원 요금으로 따로 붙이는 방식이거나, 공유 인원이 공식 출처로 확인되지 않았습니다. 동시 시청 대수는 함께 쓰는 사람 수와 다른 한도라 나누는 근거로 쓰지 않았습니다.</p>' : '') +
      (r.unclear.length ? '<p class="small">공유 범위 미확인(나누지 않음): ' + esc(r.unclear.join(', ')) + ' — 저장 공간 공유는 공식 안내가 있지만 AI 기능을 몇 명이 함께 쓰는지는 이 사이트에서 확인하지 못했습니다.</p>' : '');
    var hh = items.filter(function (it) { return it.p.stype === 'household' && splittable(it.p, n); }).map(function (it) { return it.s.name; });
    if (hh.length) html += '<p class="small">같은 가구 구성원끼리만 나눌 수 있는 구독(공식 유의사항): ' + esc(hh.join(', ')) + '</p>';
    if (dup.length) html += '<p class="warn">같은 분류가 2개 이상: ' + dup.map(function (k) { return esc(k) + ' ' + r.groups[k].length + '개'; }).join(', ') + '. 겹치는 구독부터 정리 후보로 보세요.</p>';
    out.innerHTML = html + '<ul class="reasons">' + lines + '</ul>';
    var t = '';
    Object.keys(r.groups).forEach(function (k) {
      var g = r.groups[k], sum = g.reduce(function (a, x) { return a + x.v; }, 0);
      t += '<tr><th scope="row">' + esc(k) + '</th><td data-label="구독 수">' + g.length + '개</td><td data-label="월 합계">' + approx + won(sum) + '(월간 결제·월 환산 합계)</td><td data-label="구독">' +
        g.map(function (x) { return '<a href="' + esc(x.s.page) + '">' + esc(x.s.name) + '</a>'; }).join(', ') + '</td></tr>';
    });
    $('md-table').innerHTML = '<table><thead><tr><th>분류</th><th>구독 수</th><th>월 합계</th><th>구독</th></tr></thead><tbody>' + t + '</tbody></table>';
  }
  $('calc').addEventListener('change', run); $('calc').addEventListener('input', run);
  run();
  if (typeof window !== 'undefined') window.__mdCalc = { diagnose: diagnose, splittable: splittable };
})();
