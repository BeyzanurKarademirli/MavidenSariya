"""python -m unittest ai/test_ai.py"""
import sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from etiket_al import haller, isle, oku, sec
from sozler import duz, sarkilar


class Etiket(unittest.TestCase):
    def test_metin_ayikla(self):
        g = haller()
        self.assertEqual(len(g), 40)
        m = "Merhaba\nFiruze|Sezen Aksu|varolus,uydurma,varolus\n$(rm -rf)|x|yok\nA|B|C|ask\n|Sanatçı|ask\n"
        self.assertEqual(oku(m, g), [("Firuze", "Sezen Aksu", ["varolus"])])

    def test_guncelle_ve_ekle(self):
        l = isle(sarkilar(), [("FİRUZE", "sezen aksu", ["huzun"]), ("Yepyeni Şarkı", "Biri", ["ask"])], "ben")
        f = [s for s in l if duz(s["sarki"]) == "firuze"]
        self.assertEqual((len(f), f[0]["haller"], f[0]["etiketleyen"], l[-1]["sarki"]), (1, ["huzun"], "ben", "Yepyeni Şarkı"))

    def test_yalniz_guvenilen(self):
        k = lambda n, kim, **e: {"number": n, "title": "Etiket: 1 şarkı", "author_association": kim, **e}
        self.assertEqual([x["number"] for x in sec([k(3, "OWNER"), k(2, "NONE"), k(1, "COLLABORATOR"), k(4, "OWNER", pull_request={})])], [1, 3])

    def test_liste_gecerli(self):
        g, l = haller(), sarkilar()
        self.assertTrue(all(1 <= len(s["haller"]) <= 3 and set(s["haller"]) <= g for s in l))
        self.assertEqual(len({(duz(s["sarki"]), duz(s["sanatci"])) for s in l}), len(l))


if __name__ == "__main__":
    unittest.main()
