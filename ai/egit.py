"""Mâverâ'nın kendi ruh hâli modelini eğitir.

  python ai/egit.py            eğit, ölç, src/data/ruh-modeli.json ve site verisini yaz

Model iki katlıdır:
 1) Alt bilgiler: uygulamanın kelime yöntemi (src/mood.ts), şarkı sözünden öğrenen model,
    şarkı adından öğrenen model ve genel duygu cümlelerinden (GoEmotions, XED) öğrenen model.
 2) Üst katman: bu bilgilerden hangisine ne kadar güvenileceğini öğrenir.
Ölçüm 5 parçalı çapraz sınama iledir; bir sanatçının şarkıları hiçbir zaman hem eğitimde
hem sınavda bulunmaz. Aynı hesabı telefonda src/ruhModeli.ts yapar; sonuçların aynılığı burada denetlenir.
"""
import base64, csv, hashlib, io, json, os, re, subprocess, sys, urllib.request, warnings
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from joblib import Parallel, delayed
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.model_selection import GroupKFold

import sozler
from sozler import duz

warnings.filterwarnings("ignore")
os.environ["PYTHONWARNINGS"] = "ignore"  # paralel işçiler için
KOK = Path(__file__).resolve().parent
DEPO, ONB = KOK.parent, KOK / ".onbellek"
MODEL, SITE = DEPO / "src/data/ruh-modeli.json", DEPO / "site/data"
KATLAR = 5  # sınama parçası

GO_URL = "https://raw.githubusercontent.com/google-research/google-research/master/goemotions/data/"
XED_URL = "https://raw.githubusercontent.com/Helsinki-NLP/XED/master/Projections/tr-projections2.tsv"
# Genel duygu etiketleri → Mâverâ hâlleri
GO = {"huzun": ["sadness", "disappointment"], "yas": ["grief", "sadness"], "ayrilik": ["sadness"], "kaygi": ["nervousness"],
      "korku": ["fear"], "ofke": ["anger", "annoyance"], "kirginlik": ["disappointment", "disgust"], "umutsuzluk": ["sadness", "fear"],
      "pismanlik": ["remorse"], "isyan": ["disapproval", "anger"], "ozlem": ["desire"], "ask": ["love"], "sefkat": ["caring"],
      "nese": ["joy", "amusement"], "cosku": ["excitement"], "guc": ["pride"], "sukur": ["gratitude"], "umut": ["optimism"],
      "huzur": ["relief"], "hayranlik": ["admiration"], "varolus": ["realization"], "arayis": ["curiosity"], "kararsizlik": ["confusion"]}
XED = {"huzun": 6, "yas": 6, "ayrilik": 6, "umutsuzluk": 6, "yalnizlik": 6, "kaygi": 4, "korku": 4, "ofke": 1, "isyan": 1,
       "nese": 5, "cosku": 5, "sevk": 8, "dostluk": 8, "umut": 2}
INGILIZCE = {"the", "and", "you", "to"}
BILGILER = ["Kelime listesi", "Kelime listesi (kök)", "Genel duygu cümleleri", "Hâlin sıklığı", "Şarkı sözü", "Şarkı adı", "Kelime bulunamadı"]


def kelimeler(t):  # ilk 5 harf: Türkçe ekleri atmanın basit ve etkili yolu
    return [w[:5] for w in duz(t).split() if len(w) > 1]


def vek(min_df, max_df=1.0):
    return TfidfVectorizer(tokenizer=kelimeler, token_pattern=None, min_df=min_df, max_df=max_df, sublinear_tf=True)


def indir(url):
    d = ONB / ("dis_" + url.rsplit("/", 1)[1])
    if not d.exists():
        with urllib.request.urlopen(url, timeout=60) as r:
            d.write_bytes(r.read())
    return d.read_text("utf-8")


class Metin:
    """Kelime ağırlıklarından her hâle doğrusal puan."""
    def __init__(self, min_df, max_df, C):
        self.v, self.C = vek(min_df, max_df), C

    def fit(self, T, Y):
        X = self.v.fit_transform(T)
        self.W, self.b = np.zeros((X.shape[1], Y.shape[1])), np.zeros(Y.shape[1])
        for j in range(Y.shape[1]):
            n = Y[:, j].sum()
            self.b[j] = np.log((n + .5) / (len(Y) - n + .5))
            if n >= 2:
                m = LogisticRegression(C=self.C, max_iter=300).fit(X, Y[:, j])
                self.W[:, j], self.b[j] = m.coef_[0], m.intercept_[0]
        return self

    def puan(self, T):
        return self.v.transform(T) @ self.W + self.b


class Yardimci:
    """Genel duygu cümlelerinden öğrenir; şarkı etiketi görmediği için bir kez eğitilir."""
    def __init__(self, H):
        satir = [r for f in ("train.tsv", "dev.tsv") for r in csv.reader(io.StringIO(indir(GO_URL + f)), delimiter="\t", quoting=csv.QUOTE_NONE)]
        ad = indir(GO_URL + "emotions.txt").split()
        Y = np.zeros((len(satir), len(ad)))
        for i, r in enumerate(satir):
            Y[i, [int(k) for k in r[1].split(",")]] = 1
        self.en = self._kur([r[0] for r in satir], Y, 4, [[ad.index(e) for e in GO.get(h, [])] for h in H])
        satir = [l.split("\t") for l in indir(XED_URL).splitlines()[1:]]
        satir = [r for r in satir if len(r) == 2]
        Y = np.zeros((len(satir), 9))
        for i, r in enumerate(satir):
            Y[i, [int(k) for k in re.findall(r"\d", r[1])]] = 1
        self.tr = self._kur([r[0] for r in satir], Y, 2, [[XED[h]] if h in XED else [] for h in H])

    @staticmethod
    def _kur(T, Y, min_df, esle):
        v = vek(min_df)
        X = v.fit_transform(T)
        m = Ridge(alpha=2).fit(X, Y)
        return v, m.coef_.T, esle

    def ham(self, T):
        """Her şarkı için hâl başına ham puan; dil şarkının sözünden anlaşılır."""
        ing = ingilizce(T)
        out = np.zeros((len(T), len(self.en[2])))
        for (v, W, esle), sec in ((self.en, ing), (self.tr, ~ing)):
            if sec.any():
                P = v.transform([t for t, s in zip(T, sec) if s]) @ W
                out[sec] = np.stack([P[:, e].mean(1) if e else np.zeros(len(P)) for e in esle], 1)
        return out


def ingilizce(T):
    return np.array([sum(w in INGILIZCE for w in duz(t).split()) > 5 for t in T])


class Olcek:
    """Yardımcı puanları dil başına ortalama 0, sapma 1 yapar."""
    def __init__(self, A, ing):
        self.p = {}
        for d in (True, False):
            B = A[ing == d] if (ing == d).sum() > 5 else A
            s = B.std(0)
            self.p[d] = (B.mean(0), np.where(s > 1e-9, s, 1))

    def __call__(self, A, ing):
        return np.stack([(a - self.p[bool(d)][0]) / self.p[bool(d)][1] for a, d in zip(A, ing)])


class Model:
    def __init__(self, V):
        self.V = V

    def _alt(self, idx):
        V = self.V
        return (Metin(2, .4, 15).fit([V["soz"][i] for i in idx], V["Y"][idx]),
                Metin(2, 1.0, 4).fit([V["ad"][i] for i in idx], V["Y"][idx]))

    def _ozn(self, idx, S, A):
        V = self.V
        k = V["kel"][idx]
        n = len(idx)
        yok = np.repeat((k.sum(1, keepdims=True) == 0).astype(float), k.shape[1], 1)
        return np.stack([k, np.sqrt(k), self.olcek(V["yar"][idx], V["ing"][idx]), np.tile(self.sik, (n, 1)), S, A, yok], -1)

    def _puan(self, alt, idx):
        V = self.V
        return alt[0].puan([V["soz"][i] for i in idx]), alt[1].puan([V["ad"][i] for i in idx])

    def fit(self, idx):
        V, idx = self.V, np.asarray(idx)
        Y = V["Y"][idx]
        self.sik = np.log((Y.sum(0) + 1) / (len(idx) + 2))
        self.olcek = Olcek(V["yar"][idx], V["ing"][idx])
        # Üst katman, alt modellerin GÖRMEDİĞİ şarkılardaki puanlarıyla eğitilir
        S, A = np.zeros(Y.shape), np.zeros(Y.shape)
        for a, b in GroupKFold(KATLAR).split(idx, groups=V["grup"][idx]):
            S[b], A[b] = self._puan(self._alt(idx[a]), idx[b])
        F = self._ozn(idx, S, A).reshape(-1, len(BILGILER))
        self.ort, self.sap = F.mean(0), np.where(F.std(0) > 1e-9, F.std(0), 1)
        self.ust = LogisticRegression(C=1).fit((F - self.ort) / self.sap, Y.ravel())
        self.alt = self._alt(idx)
        return self

    def tahmin(self, idx):
        idx = np.asarray(idx)
        F = self._ozn(idx, *self._puan(self.alt, idx))
        return self.ust.predict_proba(((F - self.ort) / self.sap).reshape(-1, F.shape[-1]))[:, 1].reshape(len(idx), -1)


# ---------- ölçüm ----------
def isabet(P, Y, n):
    o = np.argsort(-P, 1, kind="stable")[:, :n]
    return np.take_along_axis(Y, o, 1).any(1).astype(float)


def capraz(V, oran=1.0):
    """Her şarkı, sanatçısını hiç görmemiş bir modelle tahmin edilir."""
    def kat(a, b, tohum):
        if oran < 1:  # öğrenme eğrisi: eğitim sanatçılarının bir kısmı
            g = np.unique(V["grup"][a])
            sec = np.random.default_rng(tohum).permutation(g)[: int(len(g) * oran)]
            a = a[np.isin(V["grup"][a], sec)]
        return b, Model(V).fit(a).tahmin(b), len(a)
    P, n = np.zeros(V["Y"].shape), []
    for b, p, k in Parallel(n_jobs=-1)(delayed(kat)(a, b, t) for t, (a, b) in enumerate(GroupKFold(KATLAR).split(V["ad"], groups=V["grup"]))):
        P[b] = p
        n.append(k)
    return P, int(np.mean(n))


def aralik(d):
    r = np.random.default_rng(0)
    return [round(float(x), 4) for x in np.percentile([d[r.integers(0, len(d), len(d))].mean() for _ in range(3000)], [2.5, 97.5])]


# ---------- telefona aktarma ----------
def paket(v, W, b=None):
    """Ağırlıkları hâl başına 8 bite sıkıştırır."""
    olc = np.abs(W).max(0) / 127
    olc[olc == 0] = 1
    q = np.round(W / olc).astype(np.int8)
    ad = v.get_feature_names_out()
    return {"kelime": " ".join(ad), "idf": [round(float(x), 3) for x in v.idf_], "olcek": [float(f"{x:.5g}") for x in olc],
            "w": base64.b64encode(q.tobytes()).decode(), **({"b": [round(float(x), 4) for x in b]} if b is not None else {})}


def aktar(m, yar, H):
    def ort_w(p):
        _, W, esle = p
        return np.stack([W[:, e].mean(1) if e else np.zeros(len(W)) for e in esle], 1)
    f = lambda a: [float(f"{x:.6g}") for x in a]
    return {"surum": 1, "haller": H, "soz": paket(m.alt[0].v, m.alt[0].W, m.alt[0].b), "ad": paket(m.alt[1].v, m.alt[1].W, m.alt[1].b),
            "en": paket(yar.en[0], ort_w(yar.en)), "tr": paket(yar.tr[0], ort_w(yar.tr)),
            "yar": {d: [f(m.olcek.p[k][0]), f(m.olcek.p[k][1])] for d, k in (("en", True), ("tr", False))},
            "sik": f(m.sik), "ort": f(m.ort), "sap": f(m.sap), "kat": f(m.ust.coef_[0]), "sabit": float(m.ust.intercept_[0])}


def tsx(betik, *arg):
    subprocess.run(["npx", "tsx", str(KOK / betik), *map(str, arg)], cwd=DEPO, check=True)


def hazirla(S):
    """Şarkılardan modelin girdilerini çıkarır."""
    (ONB / "s.json").write_text(json.dumps(S), "utf-8")
    tsx("anahtar.ts", ONB / "s.json", ONB / "k.json")
    K = json.loads((ONB / "k.json").read_text())
    H = list(K[0])
    kel = np.array([[k[h] for h in H] for k in K])
    kel = kel / np.maximum(kel.sum(1, keepdims=True), 1e-9)
    Y = np.array([[h in s["haller"] for h in H] for s in S]).astype(int)
    metin = [f"{s['sarki']} {s['soz']}" for s in S]
    yar = Yardimci(H)
    V = {"ad": [s["sarki"] for s in S], "soz": [s["soz"] for s in S], "Y": Y, "kel": kel, "yar": yar.ham(metin),
         "ing": ingilizce(metin), "grup": np.array([duz(s["sanatci"]) for s in S])}
    return V, yar, H, kel


def main():
    ONB.mkdir(exist_ok=True)
    S = [s for s in sozler.hepsi() if s["soz"]]
    if len(S) < 300:
        sys.exit(f"Yalnızca {len(S)} şarkının sözü alındı; ağ sorunu olabilir, eğitim durduruldu.")
    V, yar, H, kel = hazirla(S)
    Y = V["Y"]

    P, n_tam = capraz(V)
    eski = kel + 1e-6 * Y.mean(0)  # kelime bulunamazsa en sık hâl
    rapor = {}
    for n in (1, 3):
        a, b = isabet(P, Y, n), isabet(eski, Y, n)
        rapor[f"ilk{n}"] = {"model": round(float(a.mean()), 4), "eski": round(float(b.mean()), 4), "fark": aralik(a - b)}
        for d, sec in (("tr", ~V["ing"]), ("en", V["ing"])):
            rapor[f"ilk{n}"][d] = [round(float(a[sec].mean()), 4), round(float(b[sec].mean()), 4)]
    egri = []
    for oran in (.25, .5, .75):
        p, n = capraz(V, oran)
        egri.append({"sarki": n, "ilk3": round(float(isabet(p, Y, 3).mean()), 4), "ilk1": round(float(isabet(p, Y, 1).mean()), 4)})
    egri.append({"sarki": n_tam, "ilk3": rapor["ilk3"]["model"], "ilk1": rapor["ilk1"]["model"]})

    # Uygulamaya giden model: bütün şarkılarla
    m = Model(V).fit(np.arange(len(S)))
    MODEL.write_text(json.dumps(aktar(m, yar, H), ensure_ascii=False, separators=(",", ":")), "utf-8")
    # Telefondaki kod aynı sonucu veriyor mu?
    tsx("denetle.ts", ONB / "s.json", ONB / "p.json")
    fark = np.abs(np.array(json.loads((ONB / "p.json").read_text())) - m.tahmin(np.arange(len(S))))
    print("telefon koduyla en büyük olasılık farkı:", round(float(fark.max()), 4), "ortalama:", round(float(fark.mean()), 5))
    # 8 bite sıkıştırma küçük sapmalar yapar; hesap hatası olsa ortalama da büyürdü
    if fark.mean() > .002 or fark.max() > .06:
        sys.exit("Telefondaki hesap eğitimdekiyle uyuşmuyor!")
    np.save(ONB / "oof.npy", P)

    sira = np.argsort(-P, 1)[:, :3]
    bulunan = np.zeros(Y.shape, bool)
    np.put_along_axis(bulunan, sira, True, 1)
    haller = [{"id": h, "sarki": int(Y[:, j].sum()), "bulunan": int((bulunan[:, j] & (Y[:, j] == 1)).sum())} for j, h in enumerate(H)]
    veri_ozeti = hashlib.sha1("\n".join(sorted(f"{s['sarki']}|{s['sanatci']}|{','.join(s['haller'])}" for s in S)).encode()).hexdigest()[:10]
    senin = sum(s["etiketleyen"] != "taslak" for s in S)
    kosu = {"zaman": datetime.now(timezone.utc).isoformat(timespec="minutes"), "veri": veri_ozeti, "sarki": len(S), "senin": senin,
            "ilk1": rapor["ilk1"]["model"], "ilk3": rapor["ilk3"]["model"]}
    SITE.mkdir(parents=True, exist_ok=True)
    dosya = SITE / "sonuc.json"
    gecmis = json.loads(dosya.read_text("utf-8"))["kosular"] if dosya.exists() else []
    if not gecmis or gecmis[-1]["veri"] != veri_ozeti:
        gecmis.append(kosu)  # aynı veriyle yeniden eğitim yeni bir nokta sayılmaz
    else:
        gecmis[-1] = kosu
    dosya.write_text(json.dumps({
        "kosu": kosu, "kosular": gecmis, "rapor": rapor, "egri": egri, "haller": haller,
        "bilgi": sorted(({"ad": a, "etki": round(float(abs(c)), 3)} for a, c in zip(BILGILER, m.ust.coef_[0])), key=lambda x: -x["etki"]),
        "sarkilar": [{"ad": s["sarki"], "sanatci": s["sanatci"], "etiket": s["haller"], "kim": s["etiketleyen"],
                      "tahmin": [[H[j], round(float(P[i, j]), 3)] for j in sira[i]]} for i, s in enumerate(S)],
    }, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(json.dumps(rapor, indent=1), egri, sep="\n")
    print("üst katman:", dict(zip(BILGILER, m.ust.coef_[0].round(2))))
    print("model dosyası:", MODEL.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
