import { MoodId } from './content';
import { detectMood } from './mood';
import type { Track } from './spotify';
import veri from './data/ruh-modeli.json';

// Mâverâ'nın kendi ruh hâli modeli. ai/egit.py ile, bizim etiketlediğimiz şarkılardan eğitilir ve
// tamamen telefonda çalışır: internet, hesap ya da API anahtarı gerekmez, şarkı bilgisi dışarı çıkmaz.
// Buradaki hesap ai/egit.py içindeki Model.tahmin ile birebir aynı olmalıdır (eğitim bunu denetler).

type Paket = { kelime: string; idf: number[]; olcek: number[]; w: string; b?: number[] };
type Tablo = { sira: Map<string, number>; idf: number[]; olcek: number[]; w: Int8Array; b?: number[] };

const HALLER = veri.haller as MoodId[];
const N = HALLER.length;
const INGILIZCE = new Set(['the', 'and', 'you', 'to']);
const SIKLIK_KIS = 0.3;
const OGLE = new Date(2026, 0, 1, 12); // kelime yönteminin gece düzeltmesi karışmasın

function coz64(s: string): Int8Array {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const kod = new Uint8Array(128);
  for (let i = 0; i < 64; i++) kod[abc.charCodeAt(i)] = i;
  const uz = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  const out = new Int8Array((s.length * 3) / 4 - uz);
  for (let i = 0, o = 0; i < s.length; i += 4) {
    const n = (kod[s.charCodeAt(i)] << 18) | (kod[s.charCodeAt(i + 1)] << 12) | (kod[s.charCodeAt(i + 2) & 127] << 6) | kod[s.charCodeAt(i + 3) & 127];
    if (o < out.length) out[o++] = n >> 16;
    if (o < out.length) out[o++] = n >> 8;
    if (o < out.length) out[o++] = n;
  }
  return out;
}

const tablolar: Record<string, Tablo> = {};
function tablo(ad: 'soz' | 'ad' | 'en' | 'tr'): Tablo {
  if (!tablolar[ad]) {
    const p: Paket = veri[ad];
    tablolar[ad] = { sira: new Map(p.kelime.split(' ').map((k, i) => [k, i])), idf: p.idf, olcek: p.olcek, w: coz64(p.w), b: p.b };
  }
  return tablolar[ad];
}

/** Küçük harf, aksansız, noktalamasız (ai/sozler.py duz ile aynı) */
export function duz(s: string) {
  return s
    .replace(/[İIı]/g, 'i')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
const kelimeler = (t: string) => duz(t).split(' ').filter((k) => k.length > 1).map((k) => k.slice(0, 5));

/** TF-IDF × ağırlık: her hâl için puan. bilinen: metindeki tanınan farklı kelime sayısı */
function puanla(t: Tablo, metin: string): { puan: number[]; bilinen: number } {
  const say = new Map<number, number>();
  for (const k of kelimeler(metin)) {
    const i = t.sira.get(k);
    if (i !== undefined) say.set(i, (say.get(i) ?? 0) + 1);
  }
  let boy = 0;
  const x: [number, number][] = [];
  say.forEach((n, i) => {
    const v = (1 + Math.log(n)) * t.idf[i];
    x.push([i, v]);
    boy += v * v;
  });
  boy = Math.sqrt(boy) || 1;
  const puan = t.b ? t.b.slice() : new Array<number>(N).fill(0);
  for (const [i, v] of x) for (let j = 0; j < N; j++) puan[j] += (v / boy) * t.w[i * N + j] * t.olcek[j];
  return { puan, bilinen: say.size };
}

/** 40 hâlin olasılıkları (HALLER sırasında) */
export function olasiliklar(ad: string, sanatci: string, soz: string): { p: number[]; bilinen: number } {
  const kel = detectMood([{ id: 'x', name: ad, artists: [sanatci], genres: [], lyrics: soz } as Track], OGLE).scores;
  const top = Object.values(kel).reduce((a, b) => a + b, 0);
  const metin = `${ad} ${soz}`;
  const dil = duz(metin).split(' ').filter((k) => INGILIZCE.has(k)).length > 5 ? 'en' : 'tr';
  const y = puanla(tablo(dil), metin);
  const s = puanla(tablo('soz'), soz);
  const a = puanla(tablo('ad'), ad);
  const [ort, sap] = veri.yar[dil];
  const p = HALLER.map((h, j) => {
    const k = top ? kel[h] / top : 0;
    const f = [k, Math.sqrt(k), (y.puan[j] - ort[j]) / sap[j], veri.sik[j], s.puan[j], a.puan[j], top ? 0 : 1];
    const z = f.reduce((t, v, i) => t + ((v - veri.ort[i]) / veri.sap[i]) * veri.kat[i], veri.sabit);
    return 1 / (1 + Math.exp(-z));
  });
  return { p, bilinen: s.bilinen };
}

export type YerelTahmin = { moods: { id: MoodId; score: number }[]; provider: 'yerel' };

/**
 * Şarkının olası hâlleri. Sözü olmayan şarkıda model tahmin yapmaz (yalnızca sözlü şarkılarla sınandı).
 * Üç hâl yerine sekize kadar hâl döner: art arda dinlenen şarkılar birleştirilirken ikinci derecedeki
 * duygular da sayılmalı. Çok görülen hâller (ör. aşk) her şarkıda üst üste binmesin diye sıklık payı kısılır.
 */
export function tahminEt(ad: string, sanatci: string, soz?: string): YerelTahmin | null {
  if (!soz) return null;
  const { p, bilinen } = olasiliklar(ad, sanatci, soz);
  if (bilinen < 5) return null; // başka dilde ya da çok kısa söz
  const sirali = HALLER.map((id, j) => ({ id, p: p[j], q: p[j] / Math.exp(SIKLIK_KIS * veri.sik[j]) })).sort((a, b) => b.q - a.q);
  const enb = sirali[0];
  const guven = Math.min(1, 2.5 * enb.p); // model kararsızsa şarkının oyu da küçülür
  return {
    moods: sirali.slice(0, 8).filter((m) => m.q >= enb.q * 0.15).map((m) => ({ id: m.id, score: (m.q / enb.q) * guven })),
    provider: 'yerel',
  };
}
