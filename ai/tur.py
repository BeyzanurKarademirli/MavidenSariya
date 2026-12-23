"""Bir eğitim turu: yeni şarkıları sınar, modele zarar vermiyorsa listeye ekler.

python3 ai/tur.py yeni.csv        (satırlar: şarkı|sanatçı|hal,hal ; başlık yok)

Ölçüm yalnızca ESKİ şarkılarda yapılır: her biri, sanatçısını görmemiş iki modelle tahmin edilir
(yeni şarkılar olmadan / yeni şarkılarla). Böylece yeni etiketler kendi kendini doğrulayamaz.
Var olan etiketlere dokunulmaz. Çıkış kodu: 0 eklendi, 3 eklenmedi.
"""
import hashlib, sys
from pathlib import Path

import numpy as np
from joblib import Parallel, delayed

import sozler
from egit import KATLAR, ONB, Model, hazirla, isabet
from etiket_al import haller, oku
from sozler import KOK, duz, sarkilar


def parca(sanatci):
    return int(hashlib.sha1(duz(sanatci).encode()).hexdigest(), 16) % KATLAR


def olc(P, Y):
    P = np.clip(P, 1e-6, 1 - 1e-6)
    return {"ilk1": isabet(P, Y, 1).mean(), "ilk3": isabet(P, Y, 3).mean(), "kayip": -(Y * np.log(P) + (1 - Y) * np.log(1 - P)).sum(1).mean()}


def main():
    ONB.mkdir(exist_ok=True)
    liste = sarkilar()
    var = {(duz(s["sarki"]), duz(s["sanatci"])) for s in liste}
    aday = []
    for ad, sanatci, h in oku(Path(sys.argv[1]).read_text("utf-8"), haller()):
        k = (duz(ad), duz(sanatci))
        if k not in var:
            var.add(k)
            aday.append({"sarki": ad, "sanatci": sanatci, "haller": h, "etiketleyen": "taslak"})
    yeni = [s for s in sozler.hepsi(aday) if s["soz"]] if aday else []
    print(f"{len(aday)} yeni şarkı, {len(yeni)} tanesinin sözü bulundu")
    if not yeni:
        sys.exit(3)
    eski = [s for s in sozler.hepsi(liste) if s["soz"]]
    n = len(eski)
    V = hazirla(eski + yeni)[0]
    kat = np.array([parca(s["sanatci"]) for s in eski + yeni])

    def dene(k, hepsi):
        egitim = np.flatnonzero(kat != k)
        sinama = np.flatnonzero(kat[:n] == k)
        return sinama, Model(V).fit(egitim if hepsi else egitim[egitim < n]).tahmin(sinama)

    isler = [(k, h) for k in range(KATLAR) for h in (False, True)]
    P = {h: np.zeros((n, V["Y"].shape[1])) for h in (False, True)}
    for (_, h), (i, p) in zip(isler, Parallel(n_jobs=-1)(delayed(dene)(*x) for x in isler)):
        P[h][i] = p
    Y = V["Y"][:n]
    once, sonra = olc(P[False], Y), olc(P[True], Y)
    for ad, bic in (("ilk1", "%{:.1f}"), ("ilk3", "%{:.1f}"), ("kayip", "{:.3f}")):
        c = 1 if ad == "kayip" else 100
        print(f"{ad}: {bic.format(once[ad] * c)} -> {bic.format(sonra[ad] * c)}")
    el = np.array([s["etiketleyen"] != "taslak" for s in eski])
    if el.sum() >= 20:
        print(f"elle onaylı {el.sum()} şarkıda ilk3: %{100 * isabet(P[False][el], Y[el], 3).mean():.1f} -> %{100 * isabet(P[True][el], Y[el], 3).mean():.1f}")
    if sonra["kayip"] > once["kayip"] * 1.005 or sonra["ilk3"] < once["ilk3"] - .01:
        print("EKLENMEDİ: eski şarkılardaki tahmin kötüleşti")
        sys.exit(3)
    with open(KOK / "veri" / "sarkilar.csv", "a", encoding="utf-8") as f:
        for s in yeni:
            f.write("|".join([s["sarki"], s["sanatci"], ",".join(s["haller"]), "taslak"]) + "\n")
    print(f"EKLENDİ: {len(yeni)} şarkı, toplam {len(liste) + len(yeni)}")


if __name__ == "__main__":
    main()
