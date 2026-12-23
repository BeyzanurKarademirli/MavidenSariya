// Telefondaki hesabın (src/ruhModeli.ts) çıktısını egit.py'nin karşılaştırması için yazar.
import { readFileSync, writeFileSync } from 'node:fs';
import { olasiliklar } from '../src/ruhModeli';

const [girdi, cikti] = process.argv.slice(2);
writeFileSync(cikti, JSON.stringify(JSON.parse(readFileSync(girdi, 'utf8')).map((s: any) => olasiliklar(s.sarki, s.sanatci, s.soz).p)));
