"""Tests de títulos por red + elección de frame 0 (portadas/titulos.py).
  python3 -I -m unittest discover -s tests -p 'test_portadas.py' -v
"""
import copy, importlib.util, json, unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("titulos", RAIZ / "portadas" / "titulos.py")
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
GUION = json.loads((RAIZ / "banco-cine" / "guion.json").read_text(encoding="utf-8"))
HIST = ["El abuelo dinosaurio medía un metro 🦕", "Respira por la piel… y es un mamífero | rata topo desnuda",
        "Nuestros océanos nos delataron desde 16 millones de km | OSIRIS-APEX"]


def reglas(titulo, red="instagram", guion=GUION, hist=()):
    return {v["regla"] for v in T.check(titulo, red, guion, list(hist)) if v["nivel"] == "FAIL"}


class Vetos(unittest.TestCase):
    def test_formulas_prohibidas(self):
        self.assertIn("T01", reglas("¿Sabías que tu corazón late 100.000 veces?"))

    def test_regla_11_sin_promesa_de_frecuencia_ni_folleto(self):
        self.assertIn("T02", reglas("Tu corazón late 100.000 veces. Sígueme para más"))
        self.assertIn("T02", reglas("Cada día un dato: tu corazón late 100.000 veces"))
        self.assertNotIn("T02", reglas("Tu corazón late 100.000 veces al día"))   # «al día» es el dato, no una promesa

    def test_cero_respuesta_secuestrada(self):
        self.assertIn("T03", reglas("Tu corazón late 100.000 veces (parte 1)"))

    def test_spoiler_del_payoff(self):
        self.assertIn("T04", reglas("Tu corazón late 100.000 veces y nadie lo ordena"))

    def test_cifra_que_el_video_no_dice(self):
        self.assertIn("T05", reglas("Tu corazón late 200.000 veces al día"))
        self.assertNotIn("T05", reglas("Tu corazón late 100.000 veces al día"))

    def test_largo_y_youtube_buscable(self):
        self.assertIn("T07", reglas("Tu corazón " + "muy " * 30 + "late 100.000 veces", red="youtube"))
        self.assertIn("T08", reglas("Del tamaño de tu puño y 100.000 latidos al día", red="youtube"))

    def test_similitud_y_prefijo_son_alerta_no_fail(self):
        v = T.check("El abuelo dinosaurio medía un metro", "instagram", GUION, HIST)
        self.assertTrue(any(x["regla"] == "T09" and x["nivel"] == "ALERTA" for x in v))
        v = T.check("Tu corazón late 100.000 veces al día", "instagram", GUION, ["Tu corazón x", "Tu corazón y"])
        self.assertTrue(any(x["regla"] == "T10" for x in v))

    def test_similitud_igual_al_validador(self):
        self.assertAlmostEqual(T.similitud("a b c", "a b c"), 1.0)
        self.assertAlmostEqual(T.similitud("a b", "c d"), 0.0)
        self.assertEqual(T.normalizar("Corazón: ¡100.000!"), ["corazon", "100", "000"])


class Propuesta(unittest.TestCase):
    def setUp(self):
        self.r = T.proponer(GUION, {"titulos": HIST})

    def test_cada_red_tiene_titulo_valido_y_unico(self):
        self.assertEqual(self.r["fails"], [])
        elegidos = [self.r["redes"][red]["elegido"] for red in T.REDES]
        self.assertTrue(all(e and not any(v["nivel"] == "FAIL" for v in e["vetos"]) for e in elegidos))
        self.assertEqual(len({e["titulo"] for e in elegidos}), 4, "un título por red")
        self.assertEqual(len({e["estructura"] for e in elegidos}), 4, "la estructura rota entre redes el mismo día")

    def test_hashtags_3_a_5_y_distintos_por_red(self):
        sets = [tuple(self.r["redes"][red]["hashtags"]) for red in T.REDES]
        self.assertTrue(all(3 <= len(s) <= 5 for s in sets))
        self.assertEqual(len(set(sets)), 4)

    def test_youtube_lleva_lo_buscable_adelante_y_sin_emoji(self):
        t = self.r["redes"]["youtube"]["elegido"]["titulo"]
        self.assertIn("corazon", T.normalizar(t[:40])); self.assertIsNone(T.EMOJI.search(t))

    def test_rotacion_de_estructura_con_historial(self):
        r = T.proponer(GUION, {"titulos": HIST, "estructuras": {"youtube": ["dato"]}})
        self.assertNotEqual(r["redes"]["youtube"]["elegido"]["estructura"], "dato")

    def test_frame0_rota(self):
        self.assertEqual(T.proponer(GUION, {"frame0": ["escala"]})["frame0"]["composicion"], "reaccion")
        hist = ["reaccion", "escala", "reaccion", "dato", "reaccion", "escala", "dato", "dato", "escala", "dato"]
        self.assertNotEqual(T.proponer(GUION, {"frame0": hist})["frame0"]["composicion"], "dato")

    def test_sin_metadatos_no_inventa(self):
        g = copy.deepcopy(GUION); g.pop("metadatos")
        self.assertTrue(T.proponer(g)["fails"])

    def test_determinista(self):
        a = json.dumps(T.proponer(GUION, {"titulos": HIST}), ensure_ascii=False, sort_keys=True)
        b = json.dumps(T.proponer(GUION, {"titulos": HIST}), ensure_ascii=False, sort_keys=True)
        self.assertEqual(a, b)

    def test_medicion_no_promete_ctr(self):
        txt = json.dumps(self.r["medicion"], ensure_ascii=False).lower()
        self.assertIn("visto_deslizado_pct", txt); self.assertNotIn("ctr", txt.replace("no con ctr", ""))


if __name__ == "__main__":
    unittest.main()
