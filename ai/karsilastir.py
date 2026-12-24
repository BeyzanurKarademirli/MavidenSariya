"""Şarkı sayısı arttıkça model gerçekten iyileşiyor mu? python3 ai/karsilastir.py [boyut boyut ...]

Sınav hep aynı: listedeki ilk 531 şarkı. Her boyut için ilk N şarkıyla eğitilir; sınanan şarkının
sanatçısı eğitimde hiç bulunmaz. Dört farklı bölünmenin ortalaması ve %95 aralık yazılır.
Etiketler taslak olduğundan sayılar "taslak etiketlerle uyum" demektir.
"""
import hashlib, os, sys

os.environ["OMP_NUM_THREADS"] = os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np
from joblib import Parallel, delayed

import sozler
from egit import Model, hazirla, isabet
from sozler import duz

SINAV, BOLUNME, KAT = 531, 4, 5


def main():
    S = [s for s in sozler.hepsi() if s["soz"]]
    V = hazirla(S)[0]
    Y = V["Y"]
    # Bölünme sanatçı adına bağlı: listeye şarkı eklenince sınav değişmez
    kat = [np.array([int(hashlib.sha1(f"{t}{duz(s['sanatci'])}".encode()).hexdigest(), 16) % KAT for s in S]) for t in range(BOLUNME)]
    boylar = sorted({SINAV, len(S), *(int(a) for a in sys.argv[1:] if SINAV < int(a) < len(S))})

    def dene(t, k, n):
        q = kat[t]
        egitim, sinama = np.flatnonzero(q != k), np.flatnonzero(q[:SINAV] == k)
        return t, n, sinama, Model(V).fit(egitim[egitim < n]).tahmin(sinama)

    P = {(t, n): np.zeros((SINAV, Y.shape[1])) for t in range(BOLUNME) for n in boylar}
    isler = [(t, k, n) for t in range(BOLUNME) for k in range(KAT) for n in boylar]
    for t, n, i, p in Parallel(n_jobs=-1)(delayed(dene)(*x) for x in isler):
        P[t, n][i] = p
    r = np.random.default_rng(0).integers(0, SINAV, (2000, SINAV))
    ilk = {}
    for n in boylar:
        for a in (1, 3):
            m = np.mean([isabet(P[t, n], Y[:SINAV], a) for t in range(BOLUNME)], 0)
            d = m - ilk.setdefault(a, m)
            alt, ust = np.percentile(d[r].mean(1) * 100, [2.5, 97.5])
            print(f"{n} şarkı, ilk{a}: %{100 * m.mean():.1f}  ({SINAV} şarkılığa göre {100 * d.mean():+.1f}; %95 aralık {alt:+.1f} … {ust:+.1f})")


if __name__ == "__main__":
    main()
