"""Eğitim şarkılarının sözlerini LRCLIB'den indirir (uygulamanın kullandığı servis).

Sözler telifli olduğundan depoya KONMAZ; ai/.onbellek klasöründe kalır (.gitignore).
Depoya yalnızca eğitilmiş modelin sayıları girer.
"""
import csv, hashlib, json, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

KOK = Path(__file__).resolve().parent
ONBELLEK = KOK / ".onbellek" / "sozler"
API = "https://lrclib.net/api"


def duz(s):
    s = s.replace("İ", "i").replace("I", "i").replace("ı", "i").lower()
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def sarkilar():
    with open(KOK / "veri" / "sarkilar.csv", encoding="utf-8") as f:
        return [{**r, "haller": r["haller"].split(",")} for r in csv.DictReader(f, delimiter="|", quoting=csv.QUOTE_NONE)]


def _json(yol, **p):
    url = f"{API}/{yol}?{urllib.parse.urlencode(p)}"
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Lrclib-Client": "Mavera/1.1", "User-Agent": "Mavera/1.1"}), timeout=25) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code not in (429, 500, 502, 503, 504) or i == 3:
                raise
        except (OSError, ValueError):
            if i == 3:
                raise
        time.sleep(2 ** i * 1.5)


def _uyar(istenen, gelen):
    a, b = duz(istenen), duz(gelen)
    return bool(a and b) and (a in b or b in a)


def bul(s):
    """Sözü döndürür; bu ad ve sanatçıyla söz yoksa ''."""
    dosya = ONBELLEK / (hashlib.sha1(f"{duz(s['sarki'])}|{duz(s['sanatci'])}".encode()).hexdigest()[:20] + ".txt")
    if dosya.exists():
        return dosya.read_text("utf-8")
    ad = re.sub(r"\s*\(.*?\)|, Pt\. \d", "", s["sarki"]).strip()
    adaylar = _json("search", track_name=ad, artist_name=s["sanatci"]) or []
    uygun = [r for r in adaylar if r.get("plainLyrics") and _uyar(ad, r["trackName"]) and _uyar(s["sanatci"], r["artistName"])]
    # Tam ad eşleşmesi önce, "live/remix" gibi uzun adlar sonra
    uygun.sort(key=lambda r: abs(len(duz(r["trackName"])) - len(duz(ad))))
    soz = uygun[0]["plainLyrics"] if uygun else ""
    dosya.write_text(soz, "utf-8")
    return soz


def hepsi(liste=None, cizgi=6):
    ONBELLEK.mkdir(parents=True, exist_ok=True)
    liste = liste or sarkilar()

    def f(s):
        try:
            return {**s, "soz": bul(s)}
        except Exception:  # ağ hatası önbelleğe yazılmaz
            return {**s, "soz": None}

    with ThreadPoolExecutor(cizgi) as h:
        out = list(h.map(f, liste))
    # Servisin hız sınırına takılanlar tek tek, araya süre konarak yeniden denenir
    for i, s in enumerate(out):
        if s["soz"] is None:
            time.sleep(1)
            out[i] = f(s)
            if out[i]["soz"] is None:
                print("indirilemedi:", s["sarki"], file=sys.stderr)
                out[i]["soz"] = ""
    return out


if __name__ == "__main__":
    r = hepsi()
    print(f"{len(r)} şarkıdan {sum(bool(x['soz']) for x in r)} tanesinin sözü var")
