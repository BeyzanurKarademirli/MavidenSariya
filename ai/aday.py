"""Eklenecek şarkı adaylarını toplar: sanatçıların en çok dinlenen, listede olmayan ve sözü bulunan şarkıları.

python3 ai/aday.py topla ad 8 "Sanatçı;Sanatçı"   -> ai/.onbellek/aday/ad.txt  (no|şarkı|sanatçı|sözden kısa kesit)
python3 ai/aday.py yaz ad etiketler.txt           -> ai/.onbellek/aday/ad_1.csv ve ad_2.csv (ai/tur.py için)
etiketler.txt: boşlukla ayrılmış `no:hal,hal`. Emin olunmayan numara yazılmaz.
Kesitler telifli sözlerdendir: yalnızca .onbellek içinde kalır, depoya konmaz.
"""
import json, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import sozler
from etiket_al import haller
from sozler import KOK, duz, sarkilar

KLASOR = KOK / ".onbellek" / "aday"
DEEZER = "https://api.deezer.com"
ELE = re.compile(r"remix|live|canl|akustik|acoustic|enstr|instrum|karaoke|version|versiyon|mix|christmas|xmas", re.I)


def getir(yol):
    for i in range(4):
        try:
            with urllib.request.urlopen(DEEZER + yol, timeout=20) as r:
                v = json.load(r)
            if "error" not in v:
                return v["data"]
        except (OSError, ValueError):
            pass
        time.sleep(1.5 * (i + 1))
    return []


def topla(ad, n, sanatcilar):
    var = {(duz(s["sarki"]), duz(s["sanatci"])) for s in sarkilar()}

    def bir(a):
        kisi = [x for x in getir("/search/artist?limit=5&q=" + urllib.parse.quote(a)) if duz(x["name"]) == duz(a)]
        if not kisi:
            return []
        out, gor = [], set()
        for t in getir(f"/artist/{max(kisi, key=lambda x: x.get('nb_fan', 0))['id']}/top?limit=50"):
            isim = re.sub(r"\s*[(\[].*?[)\]]|\s+-\s+.*$", "", t["title"]).strip().replace("|", "")
            k = (duz(isim), duz(a))
            if duz(t["artist"]["name"]) == duz(a) and k[0] and k not in var and k not in gor and not ELE.search(t["title"]):
                gor.add(k)
                out.append({"sarki": isim, "sanatci": a})
        return out[:n]

    with ThreadPoolExecutor(4) as h:
        aday = sum(h.map(bir, [a.strip() for a in sanatcilar.split(";") if a.strip()]), [])
    sozlu = [s for s in sozler.hepsi(aday) if len(s["soz"]) > 150] if aday else []
    KLASOR.mkdir(parents=True, exist_ok=True)
    with open(KLASOR / f"{ad}.txt", "w", encoding="utf-8") as f:
        for i, s in enumerate(sozlu):
            z = list(dict.fromkeys(x.strip()[:42] for x in s["soz"].splitlines() if x.strip()))
            f.write(f"{i}|{s['sarki']}|{s['sanatci']}|{'/'.join(z[1:3] + z[len(z) // 2:len(z) // 2 + 3])}\n")
    print(f"{len(aday)} aday, {len(sozlu)} tanesinin sözü var")


def yaz(ad, dosya):
    g = haller()
    A = {p[0]: p[1:3] for p in (l.split("|", 3) for l in open(KLASOR / f"{ad}.txt", encoding="utf-8"))}
    out = []
    for p in open(dosya, encoding="utf-8").read().split():
        no, h = p.split(":")
        if not set(h.split(",")) <= g:
            sys.exit(f"bilinmeyen hâl: {p}")
        out.append("|".join((*A[no], h)))
    for k in (0, 1):
        (KLASOR / f"{ad}_{k + 1}.csv").write_text("\n".join(out[k::2]) + "\n", "utf-8")
    print(len(out), "şarkı yazıldı")


if __name__ == "__main__":
    if sys.argv[1] == "topla":
        topla(sys.argv[2], int(sys.argv[3]), sys.argv[4])
    else:
        yaz(sys.argv[2], sys.argv[3])
