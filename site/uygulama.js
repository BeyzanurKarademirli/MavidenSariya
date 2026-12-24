import { ara } from './ara.js';

const $ = id => document.getElementById(id);
const el = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };
const AZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEPO = 'https://github.com/BeyzanurKarademirli/MavidenSariya';
const yuzde = (v, b = 0) => '%' + (v * 100).toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

let V, M, pikap, simdi = null, secim = [], sepet = [];
try { sepet = JSON.parse(localStorage.getItem('mavera:sepet') || '[]'); } catch { sepet = []; }
const anahtar = s => M.duz(s.ad) + '|' + M.duz(s.sanatci);
const adlar = ids => ids.map(h => M.MOODS[h].label).join(', ');
const mesaj = t => { $('mesaj').textContent = t; };

// ───────── Şarkı bulma (LRCLIB) ─────────
async function lrclib(p) {
  const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams(p));
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).filter(x => x.plainLyrics);
}
let sorgu = 0, bekle, aranan = '';
async function sozBul(s) {
  const ad = M.duz(s.ad), l = await lrclib({ track_name: s.ad, artist_name: s.sanatci });
  return (l.find(x => M.duz(x.trackName) === ad) ?? l[0])?.plainLyrics;
}
async function aramaYap(q) {
  if (!q || !M || q === aranan) return;
  const no = ++sorgu; aranan = q;
  mesaj('Aranıyor…');
  let liste;
  try { liste = await ara(q, V.sarkilar, M.duz); } catch {
    if (no === sorgu) { aranan = ''; mesaj('Arama servislerine ulaşılamadı. Biraz sonra yeniden dene.'); }
    return;
  }
  if (no !== sorgu) return;
  mesaj(liste.length ? '' : 'Buna benzeyen bir şarkı bulamadım. Sanatçı adını da yazmayı dene.');
  $('adaylar').hidden = !liste.length;
  const dugme = liste.map(s => {
    const b = el('button', '', s.ad); b.type = 'button'; b.append(el('small', '', s.sanatci));
    b.onclick = () => cal(s); return b;
  });
  $('adaylar').replaceChildren(...dugme.map(b => { const li = el('li'); li.append(b); return li; }));
  // Sözler önden aranır: sözü olmayan şarkı seçilip boşa çıkmasın
  await new Promise(r => setTimeout(r, 500));
  liste.forEach(async (s, i) => {
    if (no !== sorgu || s.soz || V.sarkilar.some(x => anahtar(x) === anahtar(s))) return;
    try { s.soz = await sozBul(s); } catch { return; }
    if (!s.soz) { dugme[i].disabled = true; dugme[i].lastChild.textContent = `${s.sanatci}, sözü bulunamadı`; }
  });
}
$('ara').onsubmit = e => { e.preventDefault(); clearTimeout(bekle); aranan = ''; aramaYap($('soru').value.trim()); };
$('soru').oninput = () => {
  clearTimeout(bekle);
  const q = $('soru').value.trim();
  if (q.length < 3) { sorgu++; aranan = ''; $('adaylar').hidden = true; mesaj(''); return; }
  bekle = setTimeout(() => aramaYap(q), 450);
};

// ───────── Tahmin ─────────
async function cal(s) {
  clearTimeout(bekle); aranan = ''; $('adaylar').hidden = true;
  const no = ++sorgu, kayit = V.sarkilar.find(x => anahtar(x) === anahtar(s));
  if (!s.soz) {
    mesaj('Sözler okunuyor…');
    try {
      s = { ...s, soz: await sozBul(s) };
    } catch { /* aşağıda söylenir */ }
    if (no !== sorgu) return;
  }
  // Eğitimdeki şarkıda, o sanatçıyı görmemiş modelin tahmini gösterilir (yoksa kopya çekmiş olurdu)
  let t;
  if (kayit) t = kayit.tahmin.map(([id, p]) => ({ id, p }));
  else if (s.soz) t = Object.keys(M.MOODS).map((id, j) => ({ id, p: M.olasiliklar(s.ad, s.sanatci, s.soz).p[j] })).sort((a, b) => b.p - a.p).slice(0, 3);
  else return mesaj('Bu şarkının sözleri bulunamadı.');
  mesaj('');
  simdi = s; secim = (sepet.find(x => anahtar(x) === anahtar(s)) ?? kayit)?.[kayit && !sepet.some(x => anahtar(x) === anahtar(s)) ? 'etiket' : 'haller']?.slice() ?? [];
  $('sonuc').hidden = false;
  $('calan').replaceChildren(s.ad, el('small', '', s.sanatci));
  $('tahmin').replaceChildren(...t.map((x, i) => {
    const li = el('li'), c = el('i'); c.style.width = Math.max(2, x.p * 100) + '%'; c.style.animationDelay = i * .12 + 's';
    li.append(el('span', '', M.MOODS[x.id].emoji), el('span', '', M.MOODS[x.id].label), el('b', '', yuzde(x.p)), c); return li;
  }));
  $('aciklama').textContent = kayit
    ? (kayit.kim === 'taslak' ? 'Aşağıdaki seçim taslak etiket. Doğruysa olduğu gibi ekle, değilse düzelt.' : 'Bu şarkıyı daha önce etiketledin; istersen değiştirebilirsin.')
    : t[0].p < .25 ? 'Model bu şarkıda pek emin değil. Tam da böyle şarkılar ona çok şey öğretir.' : 'Yüzdeler modelin her hâle verdiği olasılık.';
  dugmeler();
  pikap?.cal(s.ad, s.sanatci, M.MOODS[t[0].id].color, M.MOODS[t[0].id].label);
  if (innerWidth < 821) $('calan').scrollIntoView({ behavior: AZ ? 'auto' : 'smooth', block: 'center' });
}
function dugmeler() {
  if (!$('haller').childElementCount) $('haller').append(...Object.values(M.MOODS).map(m => {
    const b = el('button', '', `${m.emoji} ${m.label}`); b.type = 'button'; b.dataset.id = m.id;
    b.onclick = () => { secim = secim.includes(m.id) ? secim.filter(x => x !== m.id) : secim.length < 3 ? [...secim, m.id] : secim; dugmeler(); };
    return b;
  }));
  for (const b of $('haller').children) b.setAttribute('aria-pressed', secim.includes(b.dataset.id));
  $('ekle').disabled = !secim.length;
}
$('ekle').onclick = () => {
  const tem = x => x.replace(/[|\r\n]+/g, ' ').trim().slice(0, 150), y = { ad: tem(simdi.ad), sanatci: tem(simdi.sanatci), haller: secim };
  sepet = [...sepet.filter(x => anahtar(x) !== anahtar(y)), y];
  sepetYaz(); mesaj(`“${y.ad}” eklendi: ${adlar(y.haller)}.`);
};

// ───────── Sepet → GitHub ─────────
function sepetYaz() {
  try { localStorage.setItem('mavera:sepet', JSON.stringify(sepet)); } catch { /* gizli pencere */ }
  $('sepet').hidden = !sepet.length;
  if (!sepet.length) return;
  // Adres çok uzarsa GitHub açmaz; sığan kadarı gönderilir, kalanı sepette bekler
  const kur = n => `${DEPO}/issues/new?` + new URLSearchParams({ title: `Etiket: ${n} şarkı`, body: sepet.slice(0, n).map(s => `${s.ad}|${s.sanatci}|${s.haller.join(',')}`).join('\n') });
  let n = sepet.length; while (n > 1 && kur(n).length > 7000) n--;
  $('sepet-yazi').textContent = `${sepet.length} şarkı eğitime hazır` + (n < sepet.length ? `, önce ${n} tanesi gidecek` : '');
  $('gonder').href = kur(n);
  $('gonder').onclick = () => setTimeout(() => {
    mesaj('GitHub sayfasında yeşil “Create” düğmesine bas; eğitim kendiliğinden başlar. Gönderdikten sonra sepeti boşaltabilirsin.');
    if (n < sepet.length) { sepet = sepet.slice(n); sepetYaz(); }
  });
}
$('bosalt').onclick = () => { sepet = []; sepetYaz(); };

$('siradaki').onclick = () => {
  const l = V.sarkilar.filter(s => s.kim === 'taslak' && !sepet.some(x => anahtar(x) === anahtar(s)) && (!simdi || anahtar(s) !== anahtar(simdi)));
  if (!l.length) return mesaj('Listedeki bütün şarkıları gözden geçirdin. Yeni şarkı arayabilirsin.');
  // Model ile taslağın hiç anlaşamadığı şarkılar daha öğretici: önce onlardan sor
  const zor = l.filter(s => !s.tahmin.some(([h]) => s.etiket.includes(h))), k = zor.length ? zor : l;
  cal(k[Math.floor(Math.random() * k.length)]);
};

// ───────── Grafikler ─────────
const NS = 'http://www.w3.org/2000/svg';
const sv = (ad, oz, u, t) => { const e = document.createElementNS(NS, ad); for (const k in oz) e.setAttribute(k, oz[k]); if (t != null) e.textContent = t; u?.append(e); return e; };
const gorunce = (k, f) => { const g = new IntersectionObserver(x => { if (x[0].isIntersecting) { g.disconnect(); f(); } }, { rootMargin: '0px 0px -50px' }); g.observe(k); };
/** noktalar: {x, y, xAd, ipucu}; cizgi: yatay kıyas çizgisi {y, ad} */
function grafik(kutu, nok, { kiyas, xBaslik } = {}) {
  let ilk = true, eskiG = 0;
  const ciz = () => {
    const G = kutu.clientWidth, B = kutu.clientHeight; if (!G || G === eskiG) return; eskiG = G;
    const m = { l: 44, r: 26, t: 26, b: xBaslik ? 46 : 28 }, ys = [...nok.map(n => n.y), ...(kiyas ? [kiyas.y] : [])];
    const lo = Math.max(0, Math.floor((Math.min(...ys) - .03) * 20) / 20), hi = Math.min(1, Math.ceil((Math.max(...ys) + .02) * 20) / 20);
    const xa = Math.min(...nok.map(n => n.x)), xb = Math.max(...nok.map(n => n.x)), X = v => m.l + 12 + (xb > xa ? (v - xa) / (xb - xa) : .5) * (G - m.l - m.r - 12), Y = v => m.t + (hi - v) / (hi - lo) * (B - m.t - m.b);
    const s = sv('svg', { role: 'img', 'aria-label': nok.map(n => n.ipucu).join('; ') });
    for (let v = lo; v <= hi + 1e-9; v += .05) { sv('line', { x1: m.l, x2: G - m.r, y1: Y(v), y2: Y(v), stroke: 'var(--cizgi)' }, s); sv('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, s, yuzde(v)); }
    if (kiyas) { sv('line', { x1: m.l, x2: G - m.r, y1: Y(kiyas.y), y2: Y(kiyas.y), stroke: 'var(--sari)', 'stroke-width': 2 }, s); sv('text', { x: G - m.r, y: Y(kiyas.y) + 18, 'text-anchor': 'end', class: 'deger' }, s, kiyas.ad); }
    const p = sv('path', { d: nok.map((n, i) => (i ? 'L' : 'M') + X(n.x) + ' ' + Y(n.y)).join(''), fill: 'none', stroke: 'var(--mavi)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, s);
    kutu.replaceChildren(s);
    if (ilk && !AZ) { const L = p.getTotalLength(); p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 1200, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
    ilk = false;
    const aralik = Math.ceil(nok.length / Math.max(2, Math.floor(G / 95)));
    nok.forEach((n, i) => {
      if (i % aralik === 0) sv('text', { x: X(n.x), y: m.t + B - m.t - m.b + 19, 'text-anchor': 'middle' }, s, n.xAd);
      if (nok.length < 7 || i === nok.length - 1) sv('text', { x: X(n.x), y: Y(n.y) - 12, 'text-anchor': i === nok.length - 1 ? 'end' : 'middle', class: 'deger' }, s, yuzde(n.y));
      sv('circle', { cx: X(n.x), cy: Y(n.y), r: 5, fill: 'var(--mavi)', stroke: 'var(--zemin)', 'stroke-width': 2 }, s);
      const h = sv('circle', { cx: X(n.x), cy: Y(n.y), r: 20, fill: 'transparent', tabindex: 0 }, s), ip = $('ipucu');
      const ac = () => { ip.textContent = n.ipucu; ip.hidden = false; const r = h.getBoundingClientRect(); ip.style.transform = `translate(${Math.max(8, Math.min(innerWidth - ip.offsetWidth - 8, r.left + 20 - ip.offsetWidth / 2))}px,${Math.max(8, r.top - ip.offsetHeight - 10)}px)`; };
      for (const o of ['pointerenter', 'focus']) h.addEventListener(o, ac);
      for (const o of ['pointerleave', 'blur']) h.addEventListener(o, () => { ip.hidden = true; });
    });
    if (xBaslik) sv('text', { x: (m.l + G - m.r) / 2, y: B - 4, 'text-anchor': 'middle' }, s, xBaslik);
  };
  kutu._g?.disconnect(); gorunce(kutu, () => { (kutu._g = new ResizeObserver(ciz)).observe(kutu); });
}
function tablo(kutu, bas, satir) {
  const t = el('table'), h = t.createTHead().insertRow(), b = t.createTBody();
  bas.forEach(x => { const c = el('th', '', x); c.scope = 'col'; h.append(c); });
  satir.forEach(r => { const s = b.insertRow(); r.forEach(x => { s.insertCell().append(x); }); });
  kutu.replaceChildren(t);
}

let adet = 25;
function sarkiTablosu() {
  const q = M.duz($('suz').value), y = $('yanlis').checked;
  const l = V.sarkilar.filter(s => (!q || anahtar(s).includes(q)) && (!y || !s.tahmin.some(([h]) => s.etiket.includes(h))));
  tablo($('t-sarki'), ['Şarkı', 'Etiket', 'Modelin tahmini'], l.slice(0, adet).map(s => {
    const a = el('div'), b = el('button', '', s.ad); b.type = 'button';
    b.onclick = () => { $('pikap').scrollIntoView({ behavior: AZ ? 'auto' : 'smooth' }); cal(s); };
    a.append(b, el('small', '', s.sanatci));
    const e = el('div', '', adlar(s.etiket)); e.append(el('small', '', s.kim === 'taslak' ? 'taslak' : 'onaylandı'));
    const t = el('div', '', adlar(s.tahmin.map(x => x[0]))); t.append(el('small', '', s.tahmin.some(([h]) => s.etiket.includes(h)) ? '✓ buldu' : '✗ kaçırdı'));
    return [a, e, t];
  }));
  $('daha').hidden = l.length <= adet;
}
$('suz').oninput = $('yanlis').onchange = () => { adet = 25; sarkiTablosu(); };
$('daha').onclick = () => { adet += 50; sarkiTablosu(); };

function sonuclar() {
  const k = V.kosu, r3 = V.rapor.ilk3, r1 = V.rapor.ilk1, zaman = z => new Date(z).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  $('ozet').textContent = `Model, hiç tanımadığı sanatçıların şarkılarında doğru hâli ilk üç tahmininde ${yuzde(r3.model)} oranında buluyor. Eski yöntem ${yuzde(r3.eski)} buluyordu.`;
  $('durum').textContent = `${k.sarki} şarkıyla eğitildi, ${k.senin ? `${k.senin} tanesi elle onaylandı` : 'henüz hiçbiri elle onaylanmadı'}. Son eğitim ${zaman(k.zaman)}. İsabet, etiketlerle uyuşma oranıdır; etiketler düzeldikçe bu sayı da daha güvenilir olur.`;
  grafik($('g-egri'), V.egri.map(e => ({ x: e.sarki, y: e.ilk3, xAd: e.sarki, ipucu: `${e.sarki} şarkıyla ${yuzde(e.ilk3, 1)}` })), { kiyas: { y: r3.eski, ad: `Eski yöntem ${yuzde(r3.eski)}` }, xBaslik: 'Eğitimdeki şarkı sayısı' });
  const grup = (ad, a, b) => {
    const d = el('div', 'kiyas-grup'); d.append(el('h3', '', ad));
    for (const [y, v, c] of [['Modelimiz', a, 'var(--mavi)'], ['Eski yöntem', b, 'var(--sari)']]) { const s = el('div', 'cb'), i = el('div'); i.style.cssText = `width:${v * 100}%;background:${c}`; s.append(el('span', '', y), i, el('b', '', yuzde(v))); d.append(s); }
    return d;
  };
  const kb = $('kiyas'); kb.replaceChildren(grup('İlk tahmin doğru', r1.model, r1.eski), grup('İlk üç tahminden biri doğru', r3.model, r3.eski), grup('Türkçe şarkılarda ilk üç', ...r3.tr), grup('İngilizce şarkılarda ilk üç', ...r3.en));
  if (!AZ) { kb.classList.add('gizli'); gorunce(kb, () => kb.classList.remove('gizli')); }

  $('g-gecmis').hidden = V.kosular.length < 2;
  if (V.kosular.length > 1) grafik($('g-gecmis'), V.kosular.map((x, i) => ({ x: i, y: x.ilk3, xAd: new Date(x.zaman).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), ipucu: `${zaman(x.zaman)}: ${yuzde(x.ilk3, 1)}, ${x.sarki} şarkı` })));
  tablo($('t-gecmis'), ['Eğitim', 'Şarkı', 'Elle onaylı', 'İlk tahmin', 'İlk üç'], [...V.kosular].reverse().slice(0, 12).map(x => [zaman(x.zaman), String(x.sarki), String(x.senin), yuzde(x.ilk1, 1), yuzde(x.ilk3, 1)]));

  const enb = Math.max(...V.haller.map(h => h.sarki)), gh = $('g-haller');
  gh.replaceChildren(...[...V.haller].sort((a, b) => a.sarki - b.sarki).map(h => {
    const s = el('div', 'hal'), d = el('div'), i = el('span'); d.style.width = h.sarki / enb * 100 + '%'; i.style.width = h.bulunan / Math.max(1, h.sarki) * 100 + '%'; d.append(i);
    s.title = `${M.MOODS[h.id].label}: ${h.sarki} şarkının ${h.bulunan} tanesini buldu`; s.append(el('span', '', M.MOODS[h.id].label), d, el('b', '', `${h.bulunan}/${h.sarki}`)); s.firstChild.style.cssText = 'height:auto;background:none;transform:none'; return s;
  }));
  if (!AZ) { gh.classList.add('gizli'); gorunce(gh, () => gh.classList.remove('gizli')); }
  sarkiTablosu();
}

const getir = () => fetch('data/sonuc.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
import('./plak.js').then(m => { pikap = m.pikapKur($('pikap'), $('tuval')); }).catch(e => { console.warn('3D pikap açılamadı', e); $('pikap').classList.add('d3yok'); });
try {
  [V, M] = await Promise.all([getir(), import('./model.js')]);
  sonuclar(); sepetYaz();
  setInterval(async () => { // yeni eğitim bitince açık sayfa kendini yeniler
    if (document.hidden) return;
    const y = await getir().catch(() => null);
    if (y && y.kosu.zaman !== V.kosu.zaman) { V = y; sonuclar(); }
  }, 3 * 60e3);
} catch (e) { console.error(e); $('ozet').textContent = 'Sonuçlar okunamadı. Birkaç dakika sonra sayfayı yenile.'; }
