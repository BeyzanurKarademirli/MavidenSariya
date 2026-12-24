// Şarkı arama: Deezer (popülerlik puanı var, yazım hatasını düzeltir), iTunes ve LRCLIB sonuçları ile
// eğitim listemiz birleştirilir; yazılana benzerlik ve popülerliğe göre sıralanır.

const EK = /\s*[([][^)\]]*(official|audio|video|lyric|kay[ıi]t|remaster|klip|version|versiyon|v\d|edit|feat\.?|ft\.|with |live|canl[ıi]|akustik|acoustic|remix|mix)[^)\]]*[)\]]/gi;
const TUREV = /\b(karaoke|remix|mix|live|canli|akustik|acoustic|instrumental|enstrumantal|cover|tribute|piano|lullaby|sped|slowed|nightcore|hardtekk|version|versiyon|orchestra|8d)\b/;

/** Harf farkı: ekleme, silme, değiştirme ve yer değiştirme (fr-i-u → fi-r-u) birer hata sayılır */
function mesafe(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function yakin(a, b) {
  if (a === b) return 1;
  if (a.length > 1 && b.startsWith(a)) return 0.9; // henüz yazılıyor
  return Math.max(0, 1 - (1.15 * mesafe(a, b)) / Math.max(a.length, b.length));
}

/** Yazılan sorgunun şarkıya benzerliği (0–1). q, ad, sanatci sadeleştirilmiş olmalı */
export function benzerlik(q, ad, sanatci) {
  const k = q.split(' ').filter(Boolean), A = ad.split(' ').filter(Boolean), S = sanatci.split(' ').filter(Boolean), hepsi = [...A, ...S];
  if (!k.length || !hepsi.length) return 0;
  const uz = (l) => l.reduce((t, w) => t + w.length, 0);
  const kapsam = k.reduce((t, w) => t + w.length * Math.max(...hepsi.map((h) => yakin(w, h))), 0) / uz(k);
  // Bitişik/ayrı yazım: "gül pembe" = "gülpembe"
  const bitisik = Math.max(yakin(k.join(''), A.join('')), yakin(k.join(''), hepsi.join('')), yakin(k.join(''), [...S, ...A].join('')));
  // Şarkı adının ne kadarı yazılmış: fazladan sözcüklü adlar biraz geriye düşer
  const ad_ = A.length ? A.reduce((t, w) => t + w.length * Math.max(...k.map((h) => yakin(h, w))), 0) / uz(A) : 0;
  return 0.8 * Math.max(kapsam, bitisik) + 0.2 * ad_;
}

// Tek kaynağın popülerliği yanıltabiliyor (yeni bir cover, asıl şarkının önüne geçiyor). Bu yüzden her
// kaynağın payı ayrı toplanır: birkaç yerde birden öne çıkan şarkı kazanır.
const PAY = { deezer: 0.25, itunes: 0.15, liste: 0.08 };

/** adaylar: {ad, sanatci, kaynak, pop: 0–1, soz?}. Aynı şarkının kopyaları birleşir. */
export function sirala(soru, adaylar, duz, adet = 6) {
  const q = duz(soru), istenen = TUREV.test(q), tek = new Map();
  const tanidik = new Set(adaylar.filter((x) => x.kaynak === 'liste').map((x) => duz(x.sanatci)));
  for (const x of adaylar) {
    if (!x.ad || !x.sanatci) continue;
    let ad = istenen ? x.ad : x.ad.replace(EK, '');
    const s = duz(x.sanatci), parca = ad.split(' - ');
    if (parca.length > 1 && duz(parca[0]) === s) ad = parca.slice(1).join(' - '); // "Sanatçı - Şarkı"
    ad = ad.trim() || x.ad;
    const a = duz(ad), k = `${a}|${s}`.replace(/ /g, '');
    if (!a || !s) continue;
    const b = benzerlik(q, a, s), turev = !istenen && TUREV.test(duz(x.ad) + ' ' + s) ? 0.12 : 0;
    const y = tek.get(k) ?? { ad, sanatci: x.sanatci, benzer: 0, ceza: turev, pay: {} };
    y.benzer = Math.max(y.benzer, b); y.ceza = Math.min(y.ceza, turev); y.soz ??= x.soz;
    y.pay[x.kaynak] = Math.max(y.pay[x.kaynak] ?? 0, x.pop);
    y.puan = y.benzer - y.ceza + (tanidik.has(s) ? 0.05 : 0) + Object.entries(PAY).reduce((t, [n, c]) => t + c * (y.pay[n] ?? 0), 0);
    tek.set(k, y);
  }
  return [...tek.values()].filter((x) => x.benzer >= 0.5).sort((a, b) => b.puan - a.puan).slice(0, adet);
}

// Deezer tarayıcıdan yalnızca <script> ile okunabiliyor. Dışarıdan gelen kod sayfamıza dokunamasın diye
// yalıtılmış (sandbox) bir çerçevede çalışır; buraya sadece veri olarak döner.
function deezer(q) {
  return new Promise((tamam) => {
    const f = document.createElement('iframe'), url = `https://api.deezer.com/search?output=jsonp&callback=d&limit=40&q=${encodeURIComponent(q)}`;
    f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true; f.title = 'Arama';
    const bitir = (l) => { clearTimeout(sure); removeEventListener('message', al); f.remove(); tamam(l); };
    const al = (e) => {
      if (e.source !== f.contentWindow) return;
      const l = Array.isArray(e.data) ? e.data : [];
      bitir(l.map((x) => ({ ad: String(x[0]), sanatci: String(x[1]), kaynak: 'deezer', pop: Math.min(1, (Number(x[2]) || 0) / 1e6) })));
    };
    const sure = setTimeout(() => bitir([]), 5000);
    addEventListener('message', al);
    f.srcdoc = `<script>function d(r){parent.postMessage((r.data||[]).map(function(x){return[x.title,x.artist.name,x.rank]}),'*')}<\/script><script src="${url.replace(/&/g, '&amp;')}"><\/script>`;
    document.body.append(f);
  });
}
const json = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
const itunes = async (q) => (await json(`https://itunes.apple.com/search?${new URLSearchParams({ term: q, entity: 'song', country: 'TR', limit: 15 })}`))
  .results.map((x, i) => ({ ad: x.trackName, sanatci: x.artistName, kaynak: 'itunes', pop: 1 - i / 15 })); // popülerlik sırasıyla gelir, puan vermez
const lrclib = async (q) => (await json(`https://lrclib.net/api/search?${new URLSearchParams({ q })}`))
  .filter((x) => x.plainLyrics).map((x) => ({ ad: x.trackName, sanatci: x.artistName, soz: x.plainLyrics, kaynak: 'lrclib', pop: 0 }));

/** Bir kaynak çalışmazsa diğerleri yeter; hiçbiri yoksa hata verir. */
export async function ara(soru, liste, duz) {
  const r = await Promise.allSettled([deezer(soru), itunes(soru), lrclib(soru)]);
  if (r[1].status === 'rejected' && r[2].status === 'rejected' && !r[0].value.length) throw new Error('ağ');
  return sirala(soru, [...r.flatMap((x) => x.value ?? []), ...liste.map((s) => ({ ad: s.ad, sanatci: s.sanatci, kaynak: 'liste', pop: 1 }))], duz);
}
