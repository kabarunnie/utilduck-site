/* 유틸덕 광고형 요금제 절감액 계산기. #tool-data(공식 확인 가격만)를 읽는다. 금액은 모두 월간 결제 기준.
   동시 시청(기기 수)은 사람 수 한도와 구분해 '동시 시청'으로만 표시한다. */
(function () {
  function fmt(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function streams(v) { return v ? v + '대' : '미확인'; }
  function saving(cur, ads) { return { m: cur.amount - ads.amount, y: (cur.amount - ads.amount) * 12 }; }
  var el = document.getElementById('tool-data'); if (!el) return;
  var data = JSON.parse(el.textContent || '[]');
  var rowsEl = document.getElementById('ad-rows');
  data.forEach(function (s, i) {
    var opts = s.plans.map(function (p, j) { return '<option value="' + j + '">' + esc(p.name + ' — ' + p.label) + '</option>'; }).join('');
    var d = document.createElement('div'); d.className = 'row';
    d.innerHTML = '<label for="ad-sel-' + i + '"><input type="checkbox" id="ad-chk-' + i + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(s.name) + ' 지금 요금제</label><select id="ad-sel-' + i + '">' + opts + '</select>';
    rowsEl.appendChild(d);
  });
  function run() {
    var tm = 0, ty = 0, lines = [], any = false;
    data.forEach(function (s, i) {
      if (!document.getElementById('ad-chk-' + i).checked) return;
      any = true;
      var p = s.plans[+document.getElementById('ad-sel-' + i).value], sv = saving(p, s.ads);
      tm += sv.m; ty += sv.y;
      var st = (p.streams && s.ads.streams && p.streams !== s.ads.streams) ? ' · 동시 시청 ' + streams(p.streams) + ' → ' + streams(s.ads.streams) : '';
      var word = sv.m >= 0 ? fmt(sv.m) + ' 적음' : fmt(-sv.m) + ' 많음';
      lines.push('<li>' + esc(s.name) + ': ' + esc(p.name) + ' ' + esc(p.label) + ' → ' + esc(s.ads.name) + ' ' + esc(s.ads.label) + ' = 월 ' + word + '(월간 결제 기준)' + st + '</li>');
    });
    var out = document.getElementById('ad-result');
    if (!any) { out.innerHTML = '<p>서비스를 하나 이상 체크하세요.</p>'; return; }
    out.innerHTML = '<p>모두 광고형으로 바꾸면 월 <strong>' + fmt(tm) + '</strong>, 1년 <strong>' + fmt(ty) + '</strong> 줄어듭니다(월간 결제 기준, 12개월 단순 합계).</p><ul class="reasons">' + lines.join('') + '</ul>' +
      '<p class="small">광고 시청 외에 화질·다운로드 등 다른 차이는 각 서비스 요금표의 공식 표기를 확인하세요.</p>';
  }
  var t = '';
  data.forEach(function (s) {
    s.plans.forEach(function (p) {
      var sv = saving(p, s.ads);
      t += '<tr><th scope="row">' + esc(s.name) + ' ' + esc(p.name) + '</th><td data-label="지금 요금">' + esc(p.label) + '</td><td data-label="광고형 요금">' + esc(s.ads.label) + '</td><td data-label="차액">월 ' + fmt(sv.m) + ' · 1년 ' + fmt(sv.y) + '(월간 결제 기준)</td><td data-label="동시 시청">' + streams(p.streams) + ' → ' + streams(s.ads.streams) + '</td></tr>';
    });
  });
  document.getElementById('ad-table').innerHTML = '<table><thead><tr><th>지금 요금제</th><th>지금 요금</th><th>광고형 요금</th><th>차액</th><th>동시 시청</th></tr></thead><tbody>' + t + '</tbody></table>';
  rowsEl.addEventListener('change', run);
  run();
  if (typeof window !== 'undefined') window.__adCalc = { saving: saving };
})();
