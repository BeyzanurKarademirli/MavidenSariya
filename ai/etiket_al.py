"""Siteden gelen etiketleri (açık GitHub issue'ları) ai/veri/sarkilar.csv dosyasına işler.

python ai/etiket_al.py issues.json islenen.txt
Olay yerine bütün açık kayıtlar okunur: art arda gönderimlerde hiçbiri kaybolmaz.
Yalnızca depo sahibi ve ekip üyelerininkiler alınır. Satırlar: şarkı|sanatçı|hal,hal
Metin yalnızca veri olarak okunur, hiçbir şekilde çalıştırılmaz.
"""
import json, re, sys
from pathlib import Path

from sozler import KOK, duz, sarkilar


def haller():
    kaynak = (KOK.parent / "src" / "content.ts").read_text("utf-8")
    return set(re.findall(r"^  (\w+): m\('", kaynak, re.M))


def oku(metin, gecerli):
    out = []
    for satir in metin.splitlines()[:400]:
        p = [re.sub(r"[\x00-\x1f]+", " ", x).strip() for x in satir.split("|")]
        if len(p) != 3 or not (0 < len(p[0]) <= 150 and 0 < len(p[1]) <= 150 and duz(p[0]) and duz(p[1])):
            continue
        h = list(dict.fromkeys(x.strip() for x in p[2].split(",") if x.strip() in gecerli))[:3]
        if h:
            out.append((p[0], p[1], h))
    return out


def isle(liste, yeni, kim):
    """Aynı şarkı varsa etiketi güncellenir, yoksa eklenir."""
    yer = {(duz(s["sarki"]), duz(s["sanatci"])): s for s in liste}
    for ad, sanatci, h in yeni:
        k = (duz(ad), duz(sanatci))
        if k in yer:
            yer[k].update(haller=h, etiketleyen=kim)
        else:
            yer[k] = {"sarki": ad, "sanatci": sanatci, "haller": h, "etiketleyen": kim}
            liste.append(yer[k])
    return liste


def sec(kayitlar):
    """Güvenilen kişilerin etiket kayıtları, eskiden yeniye (son gönderilen etiket geçerli olur)."""
    return sorted((k for k in kayitlar if k["title"].startswith("Etiket") and "pull_request" not in k
                   and k["author_association"] in ("OWNER", "MEMBER", "COLLABORATOR")), key=lambda k: k["number"])


def main():
    kayitlar, gecerli = json.loads(Path(sys.argv[1]).read_text("utf-8")), haller()
    liste, islenen = sarkilar(), []
    for k in sec(kayitlar):
        yeni = oku(k["body"] or "", gecerli)
        print(f"#{k['number']}: {len(yeni)} etiket")
        if yeni:
            isle(liste, yeni, re.sub(r"[^A-Za-z0-9-]", "", k["user"]["login"]))
            islenen.append(k["number"])
    Path(sys.argv[2]).write_text("".join(f"{n}\n" for n in islenen))
    if not islenen:
        return
    with open(KOK / "veri" / "sarkilar.csv", "w", encoding="utf-8") as f:
        f.write("sarki|sanatci|haller|etiketleyen\n")
        for s in liste:
            f.write("|".join([s["sarki"], s["sanatci"], ",".join(s["haller"]), s["etiketleyen"]]) + "\n")


if __name__ == "__main__":
    main()
