// 首頁動態效果（樣式在 motion.css）
// 首頁是程式畫出來的（換頁、最新消息讀到都會重畫），所以盯著 #app，有新東西就重新套效果
(() => {
  const app = document.getElementById('app');
  if (!app) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1. 進場浮現 ----------
  // 每一組裡的東西依序出現（間隔 0.12 秒，一排最多 4 個再從頭算）
  const GROUPS = ['.sec>h2', '.ncard', '.nmore', '.quick a', '.rec>h2', '.rgrid .card', '.more', '.vids iframe', '.store .t', '.store iframe'];
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' })
    : null;
  function reveal(home) {
    if (calm || !io) return;
    GROUPS.forEach(sel => home.querySelectorAll(sel).forEach((el, i) => {
      if (el.classList.contains('mv')) return;
      el.classList.add('mv');
      el.style.setProperty('--d', (i % 4) * 0.12 + 's');
      io.observe(el);
    }));
  }

  // ---------- 2. 背景大字 ----------
  // 哪一區放什麼字（找得到才放）
  const WORDS = [
    [h => h.querySelector('#newsbox .sec'), 'NEWS'],
    [h => h.querySelector('.rec'), 'PRODUCTS'],
    [h => [...h.querySelectorAll('.sec')].find(s => s.querySelector('.vids')), 'VIDEO'],
    [h => h.querySelector('.store'), 'VISIT US'],
  ];
  let ghosts = [];
  function ghost(home) {
    WORDS.forEach(([find, word]) => {
      const host = find(home);
      if (!host || host.querySelector(':scope>.gh')) return;
      host.classList.add('gh-host');
      const g = document.createElement('div');
      g.className = 'gh'; g.setAttribute('aria-hidden', 'true'); g.textContent = word;
      host.prepend(g);
    });
    ghosts = [...home.querySelectorAll('.gh')];
  }

  // ---------- 3. 大圖開場 ----------
  // 一進來照片滿版、沒有字；往下滾照片往上縮小、標語在照片上浮出來；播完才繼續往下
  let hero = null, pin = null, txt = null;
  function heroSetup(home) {
    if (calm) return;                                   // 不要動態的人：維持原本的大圖＋字
    hero = home.querySelector('.hero');
    if (!hero) return;
    if (!hero.querySelector('.hero-bg')) {
      txt = hero.querySelector(':scope>div');
      txt.classList.add('hero-txt');
      const bg = document.createElement('div');
      bg.className = 'hero-bg';
      hero.prepend(bg);
      // 小螢幕（沒有兩側藝術框）：照片縮小後，兩旁黑邊出現直排大字
      hero.insertAdjacentHTML('beforeend', '<div class="hero-side l"><b>XUCHI MOTO</b></div><div class="hero-side r"><b>MOTO SERVICE</b></div>');
      pin = document.createElement('div');
      pin.className = 'hero-pin';
      hero.before(pin); pin.append(hero);
    } else { pin = hero.parentNode; txt = hero.querySelector('.hero-txt'); }
    size();
  }
  function size() {
    if (!pin) return;
    const hd = document.querySelector('header');
    pin.style.setProperty('--hh', (hd ? hd.offsetHeight : 60) + 'px');
    pin.style.setProperty('--run', (innerWidth < 760 ? 800 : 1100) + 'px');   // 要滾多少才播完
  }
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const clamp = t => Math.min(1, Math.max(0, t));
  function heroFrame() {
    if (!hero || !hero.isConnected || !pin) { document.body.classList.remove('hero-intro'); return; }
    const H = hero.offsetHeight, run = pin.offsetHeight - H;
    const p = clamp(-pin.getBoundingClientRect().top / (run || 1));
    document.body.classList.toggle('hero-intro', p < 0.999);   // 開場沒播完：兩側大字先藏起來
    // 照片往上縮到 80%，標語疊在照片正中間（照片同時變暗，字才看得清楚）
    const gapT = Math.max(16, H * 0.04), sEnd = 0.8;
    const e = ease(clamp(p / 0.75));                    // 前 75% 縮照片
    const sc = 1 - e * (1 - sEnd), iy = e * gapT;
    hero.style.setProperty('--is', sc.toFixed(4));
    hero.style.setProperty('--iy', iy.toFixed(1) + 'px');
    hero.style.setProperty('--ir', (e * 14).toFixed(1) + 'px');
    hero.style.setProperty('--so', clamp((e - 0.5) / 0.5).toFixed(3));   // 兩旁大字：照片縮到一半後淡入
    hero.style.setProperty('--sw', ((1 - sc) / 2 * hero.offsetWidth).toFixed(1) + 'px');
    // 標語：照片縮到最小（75%）之後才浮出來，到 100% 完全出現
    const t = ease(clamp((p - 0.75) / 0.25));
    hero.style.setProperty('--ib', (1 - t * 0.45).toFixed(3));
    hero.style.setProperty('--tt', (iy + sc * H / 2 - txt.offsetHeight / 2).toFixed(1) + 'px');
    hero.style.setProperty('--to', t.toFixed(3));
    hero.style.setProperty('--ty', ((1 - t) * 40).toFixed(1) + 'px');
  }

  // ---------- 跟著滾輪算位置 ----------
  let ticking = false;
  function frame() {
    ticking = false;
    if (calm) return;
    const vh = innerHeight;
    // 大字：區塊從螢幕下面進來到上面離開，大字從一邊滑到另一邊；一區往左、下一區往右
    ghosts.forEach((g, i) => {
      const r = g.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const dist = Math.min(innerWidth, 1400) * 0.35;
      g.style.setProperty('--gx', ((i % 2 ? -1 : 1) * (0.5 - p) * dist).toFixed(1) + 'px');
    });
    heroFrame();
  }
  const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { size(); kick(); });

  // ---------- 首頁畫好（或重畫）時套上 ----------
  function apply() {
    const home = app.querySelector('.home');
    if (!home) { ghosts = []; hero = pin = txt = null; return; }
    heroSetup(home); ghost(home); reveal(home); kick();
  }
  new MutationObserver(apply).observe(app, { childList: true, subtree: true });
  apply();
})();
