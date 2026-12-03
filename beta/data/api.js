// 前台和後台共用：讀資料、呼叫後台
// API_URL 空白＝範例模式：資料用 data/seed.js，後台改的存在這台電腦的瀏覽器（localStorage），不會影響別人
// 部署 Apps Script 後把 /exec 網址填進來，就改成讀寫真的試算表
window.XC = (() => {
  const API_URL = 'https://script.google.com/macros/s/AKfycbxFWzgYlzLTryEu6sWvrCmdL5w7nNNVLDVJt-tEUTI9RMTLG4vpzmJ2egFJt3MhIL_9aQ/exec';
  const DESK_AUTH = 'https://script.google.com/macros/s/AKfycbyM3jFE1rr1rUhxpvkL9hT-WzLlNIVDimjp0DtWII_Ag470GG01EVOEFIkhx-5J2ou1/exec';
  const DEMO_KEY = 'xc_site_demo_db';
  const demo = !API_URL;

  // 照片：Google 雲端硬碟 ID → 圖片網址；本機路徑、data: 網址照原樣
  // img/… 是網站自己的檔案：前台、後台（admin/ 底下）都從網站根目錄找
  const ROOT = (document.currentScript && document.currentScript.src || '').replace(/data\/api\.js.*$/, '');
  const photo = (id, w) => !id ? '' : /^(https?:|data:)/.test(id) ? id : /^img\//.test(id) ? ROOT + id : 'https://lh3.googleusercontent.com/d/' + id + '=w' + (w || 800) + '-rw';

  // ---------- 範例模式的資料庫 ----------
  const clone = o => JSON.parse(JSON.stringify(o));
  function db() {
    try { const j = JSON.parse(localStorage.getItem(DEMO_KEY) || ''); if (j && j.products) return j; } catch (e) {}
    return clone(window.XC_SEED);
  }
  function save(d) {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); }
    catch (e) { throw new Error('瀏覽器空間滿了（範例模式照片存在瀏覽器裡），請刪掉幾張範例照片'); }
  }
  const pub = d => ({
    products: d.products.filter(p => p.on).sort((a, b) => a.sort - b.sort),
    cats: d.cats, banners: d.banners.filter(b => b.on && b.photo), site: d.site,
  });
  const nextId = d => 'X' + String(d.products.reduce((m, p) => Math.max(m, +String(p.id).slice(1) || 0), 0) + 1).padStart(3, '0');

  const DEMO_API = {
    catalog: () => pub(db()),
    'admin-data': () => { const d = db(); return { me: { name: '範例模式', role: '老闆' }, products: d.products, cats: d.cats, banners: d.banners, site: d.site }; },
    'admin-save-product': b => {
      const d = db(), p = b.p;
      if (!String(p.name || '').trim()) throw new Error('商品名稱要填');
      if (!p.id) { p.id = nextId(d); p.sort = 0; d.products.forEach(x => x.sort++); d.products.unshift(p); }
      else { const i = d.products.findIndex(x => x.id === p.id); if (i < 0) throw new Error('找不到這個商品'); d.products[i] = p; }
      save(d); return { products: d.products, id: p.id };
    },
    'admin-del-product': b => { const d = db(); d.products = d.products.filter(x => x.id !== b.id); save(d); return { products: d.products }; },
    'admin-quick': b => { const d = db(); const p = d.products.find(x => x.id === b.id); if (p) Object.assign(p, b.set); save(d); return { products: d.products }; },
    'admin-sort': b => { const d = db(); b.order.forEach((id, i) => { const p = d.products.find(x => x.id === id); if (p) p.sort = i + 1; }); save(d); return { products: d.products }; },
    'admin-photo': b => ({ id: b.data }),          // 範例模式：照片直接存成 data: 網址
    'admin-cats': b => { const d = db(); d.cats = b.cats; const r = b.rename || {}; d.products.forEach(p => { if (r[p.cat]) p.cat = r[p.cat]; }); save(d); return { cats: d.cats }; },
    'admin-banners': b => { const d = db(); d.banners = b.banners; save(d); return { banners: d.banners }; },
    'admin-site': b => { const d = db(); d.site = b.site; save(d); return { site: d.site }; },
    'admin-reset': () => { localStorage.removeItem(DEMO_KEY); return {}; },
  };

  async function post(url, body) {
    let r;
    try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error('網路不穩，請再試一次'); }
    const j = await r.json().catch(() => ({ ok: false, error: '系統忙碌中，請稍後再試' }));
    if (!j.ok) { const e = new Error(j.error || '發生錯誤'); e.code = j.code; throw e; }
    return j;
  }
  async function call(api, body) {
    if (demo) {
      await new Promise(r => setTimeout(r, 120));
      const fn = DEMO_API[api]; if (!fn) throw new Error('未知的操作');
      return clone(fn(clone(body || {})));
    }
    return post(API_URL, Object.assign({ api }, body || {}));
  }

  // 前台讀資料：正式模式先拿上次存的（秒開），背景再問最新的
  // 第一次來的客人沒有「上次存的」：先拿網站上的 catalog.json（後台存檔時自動更新，約 0.3 秒），拿不到才等雲端
  const CACHE = 'xc_site_cat';
  async function catalog(onUpdate) {
    if (demo) return call('catalog');
    let first = null, seen = '';
    try { first = JSON.parse(localStorage.getItem(CACHE) || ''); seen = first ? localStorage.getItem(CACHE) : ''; } catch (e) {}
    const fresh = call('catalog').then(j => {
      const s = JSON.stringify(j);
      if (s !== localStorage.getItem(CACHE)) localStorage.setItem(CACHE, s);
      if (seen && s !== seen && onUpdate) onUpdate(j);      // 畫面上是舊的才重畫
      return j;
    });
    fresh.catch(() => {});
    if (first) return first;
    const stat = fetch(ROOT + 'catalog.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : Promise.reject(new Error('no static')))
      .then(j => { if (!j || !j.products) throw new Error('bad static'); seen = JSON.stringify(j); return j; });
    return Promise.any([stat, fresh]).catch(() => fresh);
  }

  return { demo, photo, call, post, catalog, DESK_AUTH };
})();
