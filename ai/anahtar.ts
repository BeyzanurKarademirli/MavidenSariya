// Uygulamadaki mevcut yöntemin (src/mood.ts, kelime sayma) her şarkıya verdiği puanlar.
// Girdi/çıktı JSON dosya yolları argüman olarak gelir; egit.py kıyas için çağırır.
import { readFileSync, writeFileSync } from 'node:fs';
import { detectMood } from '../src/mood';

const [girdi, cikti] = process.argv.slice(2);
const ogle = new Date('2026-01-01T12:00:00'); // gece düzeltmesi karışmasın
const sonuc = JSON.parse(readFileSync(girdi, 'utf8')).map((s: { sarki: string; sanatci: string; soz: string }) =>
  detectMood([{ id: 'x', name: s.sarki, artists: [s.sanatci], genres: [], lyrics: s.soz }], ogle).scores,
);
writeFileSync(cikti, JSON.stringify(sonuc));
