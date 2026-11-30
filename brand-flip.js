/* 단 HOME 로고 띠: 멈춰 있다가 가끔 배지처럼 뒤집혀 컬러 로고로 보였다가 돌아옴(단 쌤 11/30)
   - index.html(footer ?v=bar의 .rule)과 strip.html(글 상단 띠)이 같이 씀
   - 사용: <div class="brand-flip"></div> + 이 스크립트
   - 주소 옵션: ?flip=all  → 전부 동시에 뒤집기(비교용). 기본은 왼쪽부터 물결
                ?rp=emblem → 런포트 뒷면을 심볼 대신 엠블럼(지구본 모양)으로
                ?flipdemo  → 첫 뒤집기를 0.5초 뒤에(캡처용)
   - 움직임 줄이기 설정(prefers-reduced-motion)이면 뒤집지 않음 */
(function () {
  var H = 8;              // 띠 높이(px)
  var GAP = 11;           // 로고 사이 간격(px). 예전 brand-strip.png 한 장 폭 202.8px과 맞춤
  var REST = 10000;       // 흰 로고로 가만히 있는 시간(ms). 7초 → 10초(단 쌤 11/30)
  var HOLD = 4000;        // 컬러로 보이는 시간(ms, 로고 하나 기준). 1.5 → 2.5 → 4초(단 쌤 11/30)
  var TURN = 1200;        // 한 번 뒤집는 시간(ms). 0.55초 → 1.2초(단 쌤 11/30 "뒤집히고 돌아오는 게 너무 빠르다")
  var STEP = 250;         // 물결에서 로고마다 늦게 출발하는 간격(ms). 0.1초 → 0.25초(같은 이유)

  var q = location.search;
  var ALL = /[?&]flip=all\b/.test(q);
  var RP_BACK = /[?&]rp=emblem\b/.test(q) ? 'logo_rp_emblem.png' : 'logo_rp_symbol.png';  // 기본 = 심볼(단 쌤 11/30)
  var RP_BACK_W = /[?&]rp=emblem\b/.test(q) ? 92 : 107;
  var DEMO = /[?&]flipdemo\b/.test(q);

  // 앞면 = 흰색 1줄 로고(라이트 모드에서는 검정으로 반전), 뒷면 = 컬러 로고(두 모드 모두 원래 색)
  // 런포트는 BI 가이드상 흑백만 있어 뒷면도 흑백(엠블럼)이고 모드에 따라 반전
  // w = 48px 높이 파일의 폭
  var LOGOS = [
    { name: 'BUTFITGROUND', front: 'logo_bg_white.png', fw: 379, back: 'logo_bg_color.png', bw: 379, mono: false },
    { name: 'TEAMBUTFIT',   front: 'logo_tb_white.png', fw: 384, back: 'logo_tb_color.png', bw: 384, mono: false },
    { name: 'runport',      front: 'logo_rp_white.png', fw: 255, back: RP_BACK,             bw: RP_BACK_W, mono: true }
  ];
  var V = '?v=1';

  var css = '' +
    '.brand-flip{display:flex;align-items:center;overflow:hidden;height:' + H + 'px;gap:' + GAP + 'px;white-space:nowrap}' +
    '.bf-card{flex:none;position:relative;height:' + H + 'px;perspective:120px}' +
    '.bf-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform ' + TURN + 'ms ease-in-out;transition-delay:var(--d,0ms)}' +
    '.brand-flip.is-flipped .bf-inner{transform:rotateY(180deg)}' +
    '.bf-face{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;-webkit-backface-visibility:hidden;backface-visibility:hidden}' +
    '.bf-face img{height:' + H + 'px;width:auto;display:block}' +
    '.bf-front img{opacity:.85}' +
    '.bf-back{transform:rotateY(180deg)}' +
    '@media (prefers-color-scheme: light){.bf-front img,.bf-back.mono img{filter:invert(1)}}' +
    '@media (prefers-reduced-motion: reduce){.bf-inner{transition:none}.brand-flip.is-flipped .bf-inner{transform:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function card(L, i) {
    var w = Math.round(L.fw / 48 * H * 10) / 10;
    var c = document.createElement('span'); c.className = 'bf-card'; c.style.width = w + 'px';
    c.innerHTML = '<span class="bf-inner"><span class="bf-face bf-front"><img alt="" src="' + L.front + V + '"></span>' +
      '<span class="bf-face bf-back' + (L.mono ? ' mono' : '') + '"><img alt="" src="' + L.back + V + '"></span></span>';
    return c;
  }

  var strips = [];
  function build(el) {
    var setW = LOGOS.reduce(function (s, L) { return s + L.fw / 48 * H + GAP; }, 0);
    var need = Math.ceil((el.clientWidth || 800) / setW) + 1;
    if (el._sets === need) return;
    el._sets = need; el.innerHTML = '';
    var n = 0;
    for (var k = 0; k < need; k++) LOGOS.forEach(function (L) {
      var c = card(L, n);
      c.querySelector('.bf-inner').style.setProperty('--d', (ALL ? 0 : n * STEP) + 'ms');
      el.appendChild(c); n++;
    });
    el._count = n;
  }

  function init() {
    document.querySelectorAll('.brand-flip').forEach(function (el) {
      el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'BUTFITGROUND · TEAMBUTFIT · runport');
      build(el); strips.push(el);
    });
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { strips.forEach(build); }, 150); });

    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    function cycle() {
      var visible = (el0() && el0().getBoundingClientRect().width > 0);
      if (!(still && still.matches) && !document.hidden && visible) {
        strips.forEach(function (el) { el.classList.add('is-flipped'); });
        setTimeout(function () { strips.forEach(function (el) { el.classList.remove('is-flipped'); }); }, TURN + HOLD);
      }
      var spread = ALL ? 0 : Math.max.apply(null, strips.map(function (el) { return (el._count - 1) * STEP; }));
      setTimeout(cycle, TURN + HOLD + TURN + spread + REST);
    }
    function el0() { return strips[0]; }
    if (strips.length) setTimeout(cycle, DEMO ? 500 : 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
