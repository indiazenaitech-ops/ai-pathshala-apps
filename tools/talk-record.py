"""The recorded voice of the talk-only screen (ai/js/clips.js), made with ElevenLabs on the owner's PC only: it costs credits.

  node tools/talk-lines.mjs --out tools/reports/vt/lines.json      the sentences
  python tools/talk-record.py say hi en          records what is missing (a sentence already there is never paid for twice)
  python tools/talk-record.py hear hi en         writes down what a listening program understood, for talk-check.mjs
  python tools/talk-record.py cut hi en          cuts, evens out the loudness, writes ai/voice/talk/<lang>/*.mp3 and <lang>.json

Raw recordings: tools/reports/vt/rec/<lang>/ (not in git)."""
import sys, os, io, re, json, base64, hashlib, subprocess, time, concurrent.futures as cf
import numpy as np, requests
sys.path.insert(0, 'C:/Claude'); sys.stdout.reconfigure(encoding='utf-8')
RAW = 'tools/reports/vt/rec'; OUT = 'ai/voice/talk'; MODEL = 'eleven_v4_turbo'; RATE = 44100
VOICE = dict(en='iP95p4xoKVk53GoZ742B', hi='zT03pEAEi0VHKciJODfn', bn='GuSivqtqi1qfWxEuGhqa', mr='rXW8MF4nX2gHMvBmCDnr', gu='v9ZPGDUUXnWEDCiJUQkk', pa='TMoHpmi3HTyjpoLh2KMT',
             ta='gJvkwI7wGFW2czmyfJhp', te='EohubqvAiTiSkWCp1vu7', kn='hk5MOeftFsp844OxemT5', ml='ZDJM0nlhLoAeknyir3H0', ur='2pg8v7TIQjDTP7apefCe', **{'or': 'U03sznueVVWBjqZNAcrc'})
WORKERS = 4; API = 'https://api.elevenlabs.io/v1/'
def head():
    from movie_agent.elevenlabs_audio import get_api_key
    return {'xi-api-key': get_api_key()}
def post(what, **k):
    for i in range(9):
        try:
            r = requests.post(API + what, headers=head(), timeout=300, **{**k, **({'files': {'file': open(k['files'], 'rb')}} if 'files' in k else {})})
            if r.status_code == 200: return r
            if r.status_code not in (429, 500, 502, 503): raise SystemExit(f'{what}: {r.status_code} {r.text[:300]}')
        except requests.exceptions.RequestException as e: r = e
        time.sleep(3 * (i + 1) + 2 * (hash(str(k)) % 5))
    raise SystemExit(f'{what}: no answer: {r}')
def left(): d = requests.get(API + 'user/subscription', headers=head(), timeout=60).json(); return d['character_limit'] - d['character_count']

def groups(lang, lines, size=650):
    """sentences recorded in one go: the same tone of voice, and cheaper to listen to"""
    out, now, n = [], [], 0
    for x in lines[lang]:
        if now and (n + len(x['text']) > size or any((x['k'] == k) != (now[-1]['k'] == k) for k in 'xs')): out.append(now); now, n = [], 0
        now.append(x); n += len(x['text'])
    return out + [now] + [[{**x, 'say': x['text'].replace(a, b)}] for x in lines[lang] for a, b in AGAIN.get(lang, {}).items() if x['text'].startswith(a)]      # recorded again, alone: the later one counts
# a digit was left out in the long recording (found by listening to every helpline)
AGAIN = {'kn': {'ಪೊಲೀಸ್: ಒಂದು ಸೊನ್ನೆ ಸೊನ್ನೆ': 'ಪೊಲೀಸ್: ಒಂದು, ಸೊನ್ನೆ, ಸೊನ್ನೆ'}, 'gu': {'નશો છોડવામાં મદદ:': 'નશો છોડવામાં મદદ:'}}      # its start: how it is read out
said = lambda x: x.get('say', x['text'])
def name(lang, g, settings): return hashlib.sha1(json.dumps([VOICE[lang], MODEL, settings, [said(x) for x in g]], ensure_ascii=False).encode()).hexdigest()[:12]
SET = {'stability': .8, 'similarity_boost': .8}
def record(lang, g):
    f = f'{RAW}/{lang}/{name(lang, g, SET)}'
    if os.path.exists(f + '.json'): return 0
    r = post(f'text-to-speech/{VOICE[lang]}/with-timestamps?output_format=mp3_44100_128', json={'text': '\n\n'.join(said(x) for x in g), 'model_id': MODEL, 'language_code': lang, 'seed': 7, 'voice_settings': SET})
    d = r.json(); os.makedirs(os.path.dirname(f), exist_ok=True); open(f + '.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump({'texts': [x['text'] for x in g], 'at': d['alignment']}, io.open(f + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
    return float(r.headers.get('character-cost') or 0)
def hear(lang, g):
    f = f'{RAW}/{lang}/{name(lang, g, SET)}'
    if os.path.exists(f + '.heard.json'): return
    r = post('speech-to-text', data={'model_id': 'scribe_v2', 'language_code': lang, 'tag_audio_events': 'false'}, files=f + '.mp3')
    json.dump([[w['text'], w['start'], w['end']] for w in r.json()['words'] if w.get('type') == 'word'], io.open(f + '.heard.json', 'w', encoding='utf-8'), ensure_ascii=False)
def align(lang, g):
    """when each word starts and ends, to about 20 ms (the times that come with the recording are 80 ms steps)"""
    f = f'{RAW}/{lang}/{name(lang, g, SET)}'
    if os.path.exists(f + '.fa.json'): return 0
    r = post('forced-alignment', data={'text': '\n\n'.join(said(x) for x in g)}, files=f + '.mp3'); W = [[w['text'], w['start'], w['end']] for w in r.json()['words'] if w['text'].strip()]
    json.dump(W, io.open(f + '.fa.json', 'w', encoding='utf-8'), ensure_ascii=False); return float(r.headers.get('character-cost') or 0)
def sound(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'], capture_output=True, check=True).stdout, '<i2').astype(np.float32) / 32768

STEP = RATE // 200                                             # 5 ms
def level(x): n = len(x) // STEP; return 20 * np.log10(np.sqrt((x[:n * STEP].reshape(n, STEP) ** 2).mean(1)) + 1e-5)
def onset(x): return int(np.argmax(np.abs(x) > .08 * np.abs(x).max()))      # the same as onset() in ai/js/clips.js
def first(L, a, b, quiet):
    """where the first word really starts: back from its loudest moment to 120 ms of silence (the end of the sentence before may still be heard in front of it)"""
    k = a + int(np.argmax(L[a:b + 1])); still = 0
    for i in range(k, a - 1, -1):
        still = still + 1 if L[i] <= quiet else 0
        if still == 24: return i + 24
    return a + int(np.argmax(L[a:b + 1] > quiet))
def cut(lang, g):
    f = f'{RAW}/{lang}/{name(lang, g, SET)}'; d = json.load(io.open(f + '.json', encoding='utf-8')); FA = [w for w in json.load(io.open(f + '.fa.json', encoding='utf-8')) if any(c.isalpha() for c in w[0])]; x = sound(f + '.mp3'); L = level(x); quiet = max(np.percentile(L, 10) + 8, L.max() - 42)
    S = np.convolve(L, [.25, .5, .25], 'same'); out = []; at = lambda t: max(0, min(len(S) - 1, int(round(t * 200))))
    for s in g:
        W, own = [(w[1], w[2]) for w in FA[:len(s['words'])]], [t for t in said(s).split(' ') if any(c.isalpha() for c in t)]
        if [w[0] for w in FA[:len(own)]] != own: raise SystemExit(f"{lang}: other words than {s['text']}: {[w[0] for w in FA[:len(own)]]}")
        FA = FA[len(own):]; after = FA[0][1] - .06 if FA else 1e9
        st, en = [0] * len(W), [0] * len(W)
        a = at(W[0][0] - .06); b = at(W[0][1]); st[0] = first(L, a, b, quiet) - 4; a = at(W[-1][0]); b = at(min(W[-1][1] + .25, after)); r = L[a:b + 1] > quiet; tail = a + len(r) - int(np.argmax(r[::-1])) + 6 if r.any() else b
        for i in range(len(W) - 1):
            a = max(st[i] + 5, at(W[i][1] - .015)); b = max(a, at(W[i + 1][0] + .015)); k = a + int(np.argmin(S[a:b + 1])); p = q = k
            while L[p - 1] <= quiet and p > max(st[i] + 5, at(W[i][0])): p -= 1
            while q + 1 < len(L) and L[q + 1] <= quiet and q < at(W[i + 1][1]) - 5: q += 1
            if q - p > 9: en[i], st[i + 1] = p + 3, q - 3        # a real pause: the sound ends and starts again
            else: en[i] = st[i + 1] = k
        en[-1] = max(tail, st[-1] + 5); a, b = max(0, st[0] - 4) * STEP, min(len(x), (en[-1] + 8) * STEP, at(after) * STEP); y = x[a:b].copy(); v = level(y); loud = np.sqrt((10 ** (v[v > v.max() - 25] / 10)).mean()); y *= .1 / loud; y = np.tanh(y * 1.1) / 1.1; y[:88] *= np.linspace(0, 1, 88); y[-220:] *= np.linspace(1, 0, 220)
        out.append({'text': s['text'], 'x': np.concatenate([np.zeros(RATE // 10, np.float32), y, np.zeros(RATE // 10, np.float32)]), 't': [(v * STEP - a + RATE // 10) for i in range(len(W)) for v in (st[i], en[i])]})
    return out
def write(lang, s):
    n = hashlib.sha1((VOICE[lang] + s['text']).encode()).hexdigest()[:8]; f = f'{OUT}/{lang}/{n}.mp3'; os.makedirs(os.path.dirname(f), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-write_xing', '1', f], input=s['x'].astype('<f4').tobytes(), check=True)
    # times count from the first loud moment of the finished file: programs play an mp3 with more or less silence in front
    y = sound(f); o = onset(y); m = min(len(y), len(s['x'])); c = np.fft.irfft(np.fft.rfft(y[:m], 2 * m) * np.conj(np.fft.rfft(s['x'][:m], 2 * m))); k = int(np.argmax(c)); k -= 2 * m if k > m else 0
    return [n, s['text'], [round((t + k - o) * 1000 / RATE) for t in s['t']]], abs(k) * 1000 / RATE
# A word that starts with s or sh, right after another word: the hiss shows exactly where it starts. Cut too early, a piece "hundred ten" began with the end of the "two" before it
# ("five thousand three two hundred ten"); cut too late, the word lost its s. Works on the finished files, changes only the times,
# and only where the word comes closer to its usual length (its middle one in at least four places): the hiss may be a second s inside the word
S_ = tuple('सशषসশষસશષਸସଶଷసశషಸಶಷസശഷسصشs'); OPEN = re.compile(r"[\u093e-\u094c\u0902\u09be-\u09cc\u0abe-\u0acc\u0a3e-\u0a4c\u0a02\u0a70\u0b3e-\u0b4c\u0c3e-\u0c4c\u0cbe-\u0ccc\u0d3e-\u0d4c\u0c02\u0c82\u0d02\u06cc\u06d2\u0627\u0648\u06ba]$|[aiounmlrwy]$")
def spoken(text): return [w for w in (re.sub(r"[^\w'\u0900-\u0d7f-]", '', x).lower() for x in text.split(' ')) if any(c.isalpha() for c in w)]
def usual(rows):
    d = {}
    for f, text, t in rows:
        W = spoken(text)
        if t and len(W) * 2 == len(t): [d.setdefault(w, []).append(t[2 * i + 1] - t[2 * i]) for i, w in enumerate(W)]
    return {w: float(np.median(v)) for w, v in d.items() if len(v) > 3}
def hiss(lang, row, mid):
    f, text, t = row[:3]; W = spoken(text)
    if not t or len(W) * 2 != len(t): return 0
    hits = [i for i in range(1, len(W)) if W[i].startswith(S_) and W[i] in mid and t[2 * i] == t[2 * i - 1]]; n = 0
    if not hits: return 0
    x = sound(f'{OUT}/{lang}/{f}.mp3'); o = onset(x); H = RATE // 200; fq = np.fft.rfftfreq(4 * H, 1 / RATE); win = np.hanning(4 * H)
    def share(j): s = x[max(0, j * H - 2 * H):][:4 * H]; p = np.abs(np.fft.rfft(s * win)) ** 2 if len(s) == 4 * H else np.zeros(len(fq)); return p[fq > 3500].sum() / (p.sum() + 1e-12)
    for i in hits:
        ms = lambda v: (o + v * RATE / 1000) / H
        lo, hi = max(int(ms(t[2 * i])) - 24, int(ms(t[2 * i - 2])) + 8), min(int(ms(t[2 * i])) + 34, int(ms(t[2 * i + 1])) - 10); h = [share(j) for j in range(lo, hi)]; run = best = at = 0
        for j, v in enumerate(h + [0]):
            run = run + 1 if v > .45 else 0
            if run > best: best, at = run, j - run + 1
        if best < 6: continue                                                        # no clear hiss of 30 ms
        d = round(((lo + at) * H - o) * 1000 / RATE) - t[2 * i]
        now = t[2 * i + 1] - t[2 * i]
        if abs(now - d + 5 - mid[W[i]]) > abs(now - mid[W[i]]): continue
        if 40 < d < 170 and max(h[max(0, at - (d - 15) // 5):max(1, at - 2)], default=0) < .3 or -110 < d < -40 and at and OPEN.search(W[i - 1]): t[2 * i] = t[2 * i - 1] = t[2 * i] + d - 5; n += 1
    return n

if __name__ == '__main__':
    what, langs = sys.argv[1], [a for a in sys.argv[2:] if a in VOICE]; lines = json.load(io.open('tools/reports/vt/lines.json', encoding='utf-8')); jobs = [(l, g) for l in langs for g in groups(l, lines)]
    if what == 'say':
        a = left(); most = int(os.environ.get('MOST', 6000)); need = sum(len(x['text']) for l, g in jobs for x in g if not os.path.exists(f'{RAW}/{l}/{name(l, g, SET)}.json')) * .23
        print('left', a, '| this costs about', round(need), 'at most', most)
        if need > most: raise SystemExit('more than allowed: MOST=...')
        with cf.ThreadPoolExecutor(WORKERS) as p: cost = sum(p.map(lambda j: record(*j), jobs))
        time.sleep(3); print('cost', cost, '| left', left())
    elif what == 'hear':
        a = left()
        with cf.ThreadPoolExecutor(WORKERS) as p: list(p.map(lambda j: hear(*j), jobs))
        time.sleep(3); print('listening cost', a - left())
    elif what == 'align':
        a = left()
        with cf.ThreadPoolExecutor(WORKERS) as p: cost = sum(p.map(lambda j: align(*j), jobs))
        time.sleep(5); print('timing cost', cost, 'left before and after', a, left())
    elif what == 'hiss':
        for l in langs:
            D = json.load(io.open(f'{OUT}/{l}.json', encoding='utf-8')); mid = usual(D['list'])
            with cf.ThreadPoolExecutor(8) as p: k = sum(p.map(lambda r: hiss(l, r, mid), D['list']))
            print(l, k, 'starts of a word corrected'); json.dump(D, io.open(f'{OUT}/{l}.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    elif what == 'cut':
        for l in langs:
            with cf.ThreadPoolExecutor(8) as p: G = list(p.map(lambda g: cut(l, g), groups(l, lines))); R = list(p.map(lambda s: write(l, s), {s['text']: s for g in G for s in g}.values()))
            keep = {r[0][0] + '.mp3' for r in R}; [os.remove(f'{OUT}/{l}/{f}') for f in os.listdir(f'{OUT}/{l}') if f not in keep]
            mid = usual([r[0] for r in R])
            for r in R: hiss(l, r[0], mid)
            json.dump({'list': [r[0] for r in R]}, io.open(f'{OUT}/{l}.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
            print(l, len(R), 'files', round(sum(os.path.getsize(f'{OUT}/{l}/{f}') for f in keep) / 1e6, 2), 'MB, largest', max(os.path.getsize(f'{OUT}/{l}/{f}') for f in keep) // 1000, 'KB; start of the sound moved by at most', round(max(r[1] for r in R), 1), 'ms; words list', os.path.getsize(f'{OUT}/{l}.json') // 1000, 'KB')
