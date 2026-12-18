"""Tests del sonido de cine por código (sonido/mezcla.py + sonido/verificar_audio.py).

  python3 -I -m unittest discover -s tests -p 'test_sonido.py' -v     (~60 s: mezcla real del banco dos veces)

Usa la narración real del banco (banco-cine/data, voz de banco espeak-ng) como fixture.
"""
import hashlib, importlib.util, json, subprocess, sys, tempfile, unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SON = RAIZ / "sonido"
DATOS = RAIZ / "banco-cine" / "data"
GUION = RAIZ / "banco-cine" / "guion.json"
CUES = DATOS / "cues.json"


def cargar(nombre):
    spec = importlib.util.spec_from_file_location(nombre, SON / f"{nombre}.py")
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


def correr(*args):
    return subprocess.run([sys.executable, "-I", *map(str, args)], capture_output=True, text=True)


def md5(p):
    return hashlib.md5(Path(p).read_bytes()).hexdigest()


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", *map(str, args)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


class Mezcla(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(); T = Path(cls.tmp.name); cls.T = T
        for k in ("1", "2"):
            r = correr(SON / "mezcla.py", "--datos", DATOS, "--guion", GUION, "--cues", CUES, "--out", T / f"cine{k}.wav",
                       "--stems", T / f"stems{k}", "--informe", T / f"inf{k}.json")
            assert r.returncode == 0, r.stderr
        r = correr(SON / "mezcla.py", "--datos", DATOS, "--guion", GUION, "--cues", CUES, "--out", T / "hoy.wav", "--modo", "hoy", "--stems", T / "stemshoy")
        assert r.returncode == 0, r.stderr

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def verificar(self, master, stems=None):
        args = [SON / "verificar_audio.py", master] + (["--stems", stems] if stems else [])
        r = correr(*args); return r.returncode, json.loads(r.stdout)

    def test_cine_pasa_la_puerta(self):
        rc, d = self.verificar(self.T / "cine1.wav", self.T / "stems1")
        self.assertEqual(rc, 0, d["fails"]); m = d["medidas"]
        self.assertLessEqual(abs(m["loudness"]["I"] + 14), 1.0)
        self.assertLessEqual(m["loudness"]["TP"], -1.5)
        self.assertGreaterEqual(m["voz_sobre_fondo_db"]["mediana"], 10)
        self.assertTrue(all(c >= 20 for c in m["silencio_diseñado_caida_db"]), "el silencio antes del payoff tiene que caer")
        self.assertEqual(m["aire_muerto_max_s"], 0.0)

    def test_determinista_bytes_identicos(self):
        self.assertEqual(md5(self.T / "cine1.wav"), md5(self.T / "cine2.wav"))
        for f in ("voz.wav", "fondo.wav", "efectos.wav", "estructura.json"):
            self.assertEqual(md5(self.T / "stems1" / f), md5(self.T / "stems2" / f), f)

    def test_estructura_sigue_al_director(self):
        est = json.loads((self.T / "stems1" / "estructura.json").read_text())
        cues = json.loads(CUES.read_text())
        pausas = [c for c in cues["actuacion"] if c["tipo"] == "pausa"]
        self.assertTrue(pausas)
        self.assertEqual([[round(p["t0"], 3), round(p["t1"], 3)] for p in pausas], [[round(a, 3), round(b, 3)] for a, b in est["pausas"]])
        golpes = [c["t"] for c in cues["actuacion"] if c["tipo"] == "golpe"]
        for g in golpes:   # el impacto cae en el golpe del director
            self.assertTrue(any(abs(g - x) < 0.01 for x in est["golpes"]), g)

    def test_hoy_no_tiene_silencio_disenado(self):
        """A/B honesto: la mezcla plana de hoy no tiene caída antes del payoff; la puerta lo detecta."""
        rc, d = self.verificar(self.T / "hoy.wav", self.T / "stemshoy")
        self.assertEqual(rc, 1)
        self.assertTrue(any("silencio" in f for f in d["fails"]), d["fails"])


class Verificador(unittest.TestCase):
    """El verificador tiene que atrapar fallas reales (no solo aprobar lo bueno)."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(); cls.T = Path(cls.tmp.name)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def medir(self, p):
        r = correr(SON / "verificar_audio.py", p); return r.returncode, json.loads(r.stdout)

    def test_aire_muerto(self):
        p = self.T / "hueco.wav"
        ffmpeg("-i", DATOS / "narration.wav", "-af", "volume=enable='between(t,8,9.5)':volume=0,loudnorm=I=-14:TP=-2", "-ar", "48000", p)
        rc, d = self.medir(p)
        self.assertEqual(rc, 1); self.assertTrue(any("aire muerto" in f for f in d["fails"]), d["fails"])

    def test_true_peak_caliente(self):
        p = self.T / "caliente.wav"
        ffmpeg("-i", DATOS / "narration.wav", "-af", "volume=12dB", "-ar", "48000", "-c:a", "pcm_f32le", p)
        rc, d = self.medir(p)
        self.assertEqual(rc, 1); self.assertTrue(any("true peak" in f.lower() or "tp" in f.lower() for f in d["fails"]), d["fails"])

    def test_loudness_bajo(self):
        p = self.T / "bajo.wav"
        ffmpeg("-i", DATOS / "narration.wav", "-af", "volume=-12dB", "-ar", "48000", p)
        rc, d = self.medir(p)
        self.assertEqual(rc, 1); self.assertTrue(any("LUFS" in f or "loudness" in f.lower() for f in d["fails"]), d["fails"])


class Mundos(unittest.TestCase):
    """Cada mundo sonoro arma un grafo que FFmpeg acepta (2 s de ambiente + cama), con alias de temas."""

    def test_grafos_de_todos_los_mundos(self):
        mz = cargar("mezcla")
        with tempfile.TemporaryDirectory() as t:
            for nombre in mz.MUNDOS:
                m = mz.mundo_de(nombre); out = Path(t) / f"{nombre}.wav"
                ffmpeg("-filter_complex", mz.ambiente_grafo(m, 2.0), "-t", "2", out)
                self.assertGreater(out.stat().st_size, 1000, nombre)
                ffmpeg("-f", "lavfi", "-i", f"aevalsrc='{mz.cama_expr(m)}':s=48000:d=2", out)
        for alias, destino in mz.ALIAS.items():
            self.assertIn(destino, mz.MUNDOS, alias)
        self.assertEqual(mz.mundo_de("tema-que-no-existe"), "naturaleza")
        self.assertEqual(mz.mundo_de("Planetas"), "espacio")

if __name__ == "__main__":
    unittest.main()
