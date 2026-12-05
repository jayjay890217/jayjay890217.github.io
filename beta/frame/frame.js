// 藝術框：把裝飾放進頁面（樣式在 frame.css）
(() => {
  const side = (k, word, tag) =>
    `<div class="side-${k}"><div class="hex"></div><div class="chk"></div>` +
    `<div class="tag">${tag}</div></div>`;
  const f = document.createElement('div');
  f.className = 'xframe';
  f.setAttribute('aria-hidden', 'true');
  f.innerHTML = side('l', 'XUCHI MOTO', '<b>旭馳車業</b>・新莊') + side('r', 'MOTO SERVICE', '保養・維修・改裝・<b>救援</b>');
  document.body.appendChild(f);
  // 直排大字放在最上層（不會被大圖、黑底區塊蓋住）
  const t = document.createElement('div');
  t.className = 'xframe xtop';
  t.setAttribute('aria-hidden', 'true');
  t.innerHTML = '<div class="side-l"><div class="big">XUCHI MOTO</div></div><div class="side-r"><div class="big">MOTO SERVICE</div></div>';
  document.body.appendChild(t);

  // 小螢幕（1500 以下）兩側很窄，大字跟小字同一條：大字排到小字下面，不夠長就縮小（含波浪放大的空間）
  const bigs = [...t.querySelectorAll('.big')], tags = [...f.querySelectorAll('.tag')];
  const fit = () => {
    bigs.forEach(b => { b.style.top = ''; b.style.fontSize = ''; });
    tags.forEach(g => g.style.visibility = '');
    if (innerWidth >= 1500 || !getComputedStyle(f).display.includes('block')) return;
    const hd = document.querySelector('header'), top0 = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
    bigs.forEach((b, k) => {
      const fs = parseFloat(getComputedStyle(b).fontSize), pad = fs * 0.6 + 12;
      let len = b.getBoundingClientRect().height, lo = tags[k].getBoundingClientRect().bottom + pad;
      const hi = innerHeight - pad - Math.min(50, innerHeight * 0.08);   // 底下留給「測試版」條／LINE 鈕
      // 螢幕太矮（例如手機橫拿）放不下小字＋大字：小字先藏起來，大字用整條高度
      if (hi - lo < len * 0.8) { tags[k].style.visibility = 'hidden'; lo = top0 + pad; }
      if (len > hi - lo && hi > lo) { b.style.fontSize = (fs * (hi - lo) / len).toFixed(1) + 'px'; len = hi - lo; }
      const mid = Math.min(Math.max(innerHeight / 2, lo + len / 2), Math.max(lo + len / 2, hi - len / 2));
      b.style.top = mid.toFixed(0) + 'px';
    });
  };
  addEventListener('resize', fit);
  new MutationObserver(() => requestAnimationFrame(fit)).observe(document.getElementById('app') || document.body, { childList: true });
  if (document.fonts) document.fonts.ready.then(fit);
  setTimeout(fit, 300);

  // 文字動畫：滾動時字母一個一個放大，像波浪從上往下推（往上滾就往上推）
  const C = [[0x8a, 0x3a, 0x0c], [0xcd, 0x69, 0x21], [0xf0, 0xa3, 0x5e]];   // 深橘 → 旭馳橘 → 亮橘
  const mix = t => { const k = t < .5 ? 0 : 1, u = t < .5 ? t * 2 : t * 2 - 1;
    return 'rgb(' + C[k].map((v, n) => Math.round(v + (C[k + 1][n] - v) * u)).join(',') + ')'; };
  const cols = [...t.querySelectorAll('.big')].map((el, side) => {
    const txt = el.textContent;
    el.innerHTML = [...txt].map((ch, n) => `<span style="color:${mix(n / (txt.length - 1))}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    const sp = [...el.children];
    // 左邊字由下往上讀（螢幕最上面是最後一個字母），右邊由上往下讀
    return side === 0 ? sp.reverse() : sp;
  });
  const AMP = 0.45, WIDTH = 1.3;   // 放大多少、波浪寬幾個字
  // 速度跟著頁面總長：從頁面最上面滾到最下面，波浪剛好從第一個字推到最後一個字（頁面越長走越慢）
  let pos = 0, goalPos = 0, amp = 0, goalAmp = 0, run = false, stop;
  const draw = () => {
    pos += (goalPos - pos) * 0.08;
    amp += (goalAmp - amp) * 0.12;
    cols.forEach(sp => {
      const n = sp.length, c = pos * (n + 4) - 2;     // 波浪中心從第一個字前面一路推到最後一個字後面
      sp.forEach((el, k) => { const d = k - c; el.style.setProperty('--s', (1 + amp * Math.exp(-d * d / (2 * WIDTH * WIDTH))).toFixed(3)); });
    });
    if (Math.abs(goalPos - pos) > 0.0005 || Math.abs(goalAmp - amp) > 0.002) requestAnimationFrame(draw);
    else { run = false; if (!goalAmp) cols.flat().forEach(el => el.style.setProperty('--s', 1)); }
  };
  const kick = () => { if (!run) { run = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', () => {
    // 首頁開場動畫那段大字是藏起來的，從開場播完的位置才開始算
    const pin = document.querySelector('.hero-pin'), hero = pin && pin.firstElementChild;
    const start = pin && hero ? pin.offsetTop + pin.offsetHeight - hero.offsetHeight : 0;
    const total = document.documentElement.scrollHeight - innerHeight - start;
    goalPos = total > 0 ? Math.min(1, Math.max(0, (scrollY - start) / total)) : 0;
    goalAmp = 1 * AMP; kick();
    clearTimeout(stop);
    stop = setTimeout(() => { goalAmp = 0; kick(); }, 220);
  }, { passive: true });
})();
