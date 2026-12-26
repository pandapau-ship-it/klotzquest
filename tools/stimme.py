"""Nimmt die Stimme der App auf: python3 tools/stimme.py <Ordner mit den Modellen> [Teil/Teile]

Braucht: pip install sherpa-onnx soundfile numpy, dazu ffmpeg und node. Beide Modelle liegen bei github.com/k2-fsa/sherpa-onnx:
  super/  Supertonic 3 (tts-models: sherpa-onnx-supertonic-3-tts-int8-2026-05-11), spricht. Stimme Nr. 1, Deutsch.
  wh/     Whisper small (asr-models: sherpa-onnx-whisper-small), hört zur Kontrolle nach, ob die Zahlen stimmen.
Mit `Teil/Teile` (zum Beispiel 1/4) nimmt der Aufruf nur einen Teil auf, ohne danach zu packen. Was in assets/stimme/ schon
aufgenommen ist, wird übernommen. Danach `npm run sw`.
"""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np, sherpa_onnx as so, soundfile as sf

WURZEL = Path(__file__).resolve().parent.parent
ZIEL, MODELLE = WURZEL / 'assets/stimme', Path(sys.argv[1])
LAGER = MODELLE / 'out'
LAGER.mkdir(exist_ok=True)
teil, teile = (int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '0/0').split('/'))
liste = json.loads(subprocess.run(['node', WURZEL / 'tools/stimme.mjs'], capture_output=True, check=True, text=True).stdout)
datei = lambda text: LAGER / f'{hashlib.sha1(text.encode()).hexdigest()[:16]}.ogg'

# Schon Aufgenommenes aus den Paketen holen
if (ZIEL / 'index.json').exists():
    alt = json.loads((ZIEL / 'index.json').read_text())
    for text, (p, von, lang) in alt['stuecke'].items():
        if not datei(text).exists():
            datei(text).write_bytes((ZIEL / alt['pakete'][p]).read_bytes()[von:von + lang])

EINER = {'null': 0, 'eins': 1, 'ein': 1, 'eine': 1, 'zwei': 2, 'drei': 3, 'vier': 4, 'fünf': 5, 'sechs': 6, 'sieben': 7, 'acht': 8, 'neun': 9, 'zehn': 10, 'elf': 11, 'zwölf': 12, 'dreizehn': 13, 'vierzehn': 14, 'fünfzehn': 15, 'sechzehn': 16, 'siebzehn': 17, 'achtzehn': 18, 'neunzehn': 19}
ZEHNER = {'zwanzig': 20, 'dreißig': 30, 'vierzig': 40, 'fünfzig': 50, 'sechzig': 60, 'siebzig': 70, 'achtzig': 80, 'neunzig': 90}
def wert(w):
    if w == 'eintausend': return 1000
    n = 0
    if 'hundert' in w:
        h, w = w.split('hundert', 1)
        if h and h not in EINER: return None
        n = EINER.get(h, 1) * 100
        if not w: return n
    if w in EINER: return n + EINER[w]
    if w in ZEHNER: return n + ZEHNER[w]
    m = re.fullmatch('(.+)und(.+)', w)
    return n + EINER[m[1]] + ZEHNER[m[2]] if m and m[1] in EINER and m[2] in ZEHNER else None
def zahlen(text):
    """Alle Zahlen ab 13 im Text. Kleinere schreibt Whisper mal so, mal so."""
    out = []
    for w in re.findall(r'\d+|[a-zäöüß]+', re.sub(r'\d+er', '', text.lower().replace('1.000', '1000'))):
        z = int(w) if w.isdigit() else wert(w)
        if z is not None and z > 12: out.append(z)
    return out

sprecher = hoerer = None
def sage(text, tempo=0.96):
    global sprecher
    if not sprecher:
        d, m = f'{MODELLE}/super/', so.OfflineTtsModelConfig()
        m.supertonic = so.OfflineTtsSupertonicModelConfig(*[d + f for f in ('duration_predictor.int8.onnx', 'text_encoder.int8.onnx', 'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin')])
        m.num_threads = max(1, os.cpu_count() // max(1, teile))
        sprecher = so.OfflineTts(so.OfflineTtsConfig(model=m))
    g = so.GenerationConfig()
    g.sid, g.speed, g.num_steps, g.extra = 1, tempo, 16, {'lang': 'de'}
    a = sprecher.generate(text, g)
    y, sr = np.array(a.samples, dtype=np.float32), a.sample_rate
    laut = np.where(np.abs(y) > 0.012)[0]
    y = y[max(0, laut[0] - sr // 40):laut[-1] + sr // 12]
    rms = np.sqrt(np.mean(y[np.abs(y) > 0.02] ** 2))
    y = y * min(0.13 / rms, 0.95 / np.abs(y).max())
    n = sr // 100
    y[:n] *= np.linspace(0, 1, n)
    y[-n * 3:] *= np.linspace(1, 0, n * 3)
    return y, sr
def hoere(y, sr):
    global hoerer
    if not hoerer: hoerer = so.OfflineRecognizer.from_whisper(*[f'{MODELLE}/wh/small-{f}' for f in ('encoder.int8.onnx', 'decoder.int8.onnx', 'tokens.txt')], language='de', num_threads=max(1, os.cpu_count() // max(1, teile)))
    s = hoerer.create_stream()
    s.accept_waveform(sr, y)
    hoerer.decode_stream(s)
    return s.result.text
def lege_ab(text, y, sr):
    roh = f'/tmp/stimme-{os.getpid()}.wav'
    sf.write(roh, y, sr)
    tmp = datei(text).with_suffix('.neu.ogg')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', roh, '-ac', '1', '-c:a', 'libopus', '-b:a', '28k', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', tmp], check=True)
    tmp.rename(datei(text))

offen = [t for i, (_, t) in enumerate(liste) if not datei(t).exists() and (not teile or i % teile == teil - 1)]
print(len(offen), 'Stücke offen', flush=True)
for k, t in enumerate(offen):
    # Klingt eine Zahl undeutlich, hilft eine kleine Lücke nach „hundert“ oder ein ruhigeres Tempo
    luecke = re.sub(r'hundert(?=[a-zäöü])', 'hundert ', t)
    mit_und = re.sub(r'(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und(?=\w+zig|dreißig)', r'\1-und-', luecke)
    for gesagt, tempo in [(t, 0.96), (t, 0.96), (luecke, 0.96), (luecke, 0.9), (mit_und, 0.92), (t, 0.86), (luecke, 0.84), (mit_und, 0.84)]:
        y, sr = sage(gesagt, tempo)
        text = hoere(y, sr)
        if zahlen(text) == zahlen(t): break
    else: print('PRÜFEN', t, '|', text, flush=True)
    lege_ab(t, y, sr)
    if k % 50 == 0: print(k, 'von', len(offen), flush=True)

if not teile:
    for f in ZIEL.glob('*.bin'): f.unlink()
    ZIEL.mkdir(exist_ok=True)
    pakete, stuecke, inhalt = [], {}, {}
    for p, t in liste: inhalt.setdefault(p, []).append(t)
    for p, texte in inhalt.items():
        daten = b''
        for t in texte:
            b = datei(t).read_bytes()
            stuecke[t] = [len(pakete), len(daten), len(b)]
            daten += b
        name = f'{p}-{hashlib.sha1(daten).hexdigest()[:8]}.bin'
        (ZIEL / name).write_bytes(daten)
        pakete.append(name)
    (ZIEL / 'index.json').write_text(json.dumps({'pakete': pakete, 'stuecke': stuecke}, ensure_ascii=False, separators=(',', ':')))
    print(len(stuecke), 'Stücke,', sum(f.stat().st_size for f in ZIEL.glob('*.bin')) // 1024, 'KB')
