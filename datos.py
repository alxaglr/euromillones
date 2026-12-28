"""Descarga, contrasta y guarda el histórico de Euromillones. Solo usa la librería estándar.

Fuentes
  FDJ (operador francés, principal): números, acertantes y premios por categoría desde 2004.
  daowa89/lottery-archive (contraste y respaldo): números, tomados del operador austríaco.
  fdj.fr (página del juego): bote anunciado para el próximo sorteo.
  lottery.merseyworld.com: país de cada bote y tabla de totales por país.
"""
import csv, html, io, json, os, re, ssl, subprocess, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
DATOS = os.path.join(AQUI, "datos")
FDJ = "https://www.sto.api.fdj.fr/anonymous/service-draw-info/v3/documentations/1a2b3c4d-9876-4562-b3fc-2c963f66af"
FDJ_ANTIGUOS, FDJ_ACTUAL = ["a8", "a9", "b6", "c6", "d6"], "e6"
FDJ_LISTA = "https://www.fdj.fr/jeux-de-tirage/euromillions-my-million/historique"
CAMBIO = "2027-03-02"     # primer sorteo con las reglas nuevas
GITHUB = "https://raw.githubusercontent.com/daowa89/lottery-archive/main/eu/euromillions/results.csv"
FDJ_WEB = "https://www.fdj.fr/jeux-de-tirage/euromillions-my-million"
MERSEY = "https://lottery.merseyworld.com/Euro/"
EN_GITHUB = bool(os.environ.get("GITHUB_ACTIONS"))   # MerseyWorld no admite consultas desde allí: no se le piden
# Categorías en el orden actual (5+2 ... 2+0)
CATS = ["5+2", "5+1", "5+0", "4+2", "4+1", "3+2", "4+0", "2+2", "3+1", "3+0", "1+2", "2+1", "2+0"]
CATS27 = CATS[:11] + ["0+2"] + CATS[11:]
# Parte del fondo de premios de cada categoría (%), sin el bote ni la reserva, y euros de cada apuesta que van al fondo
REPARTO = dict(zip(CATS[1:], [2.61, .61, .19, .35, .37, .26, 1.30, 1.45, 2.70, 3.27, 10.30, 16.59]))
REPARTO27 = dict(zip(CATS27[1:], [2.29, .53, .17, .31, .33, .23, 1.15, 1.28, 2.37, 2.88, 4.20, 8.36, 14.60]))
FONDO, FONDO27 = 1.10, 1.25
# [desde qué sorteo sin acertante, % al bote, % a la reserva]
CICLO, CICLO27 = [[1, 50, 10], [6, 42, 18]], [[1, 55.5, 5.8], [9, 31, 30.3], [16, 25.5, 35.8]]
PAISES = {"UK": "Reino Unido", "British": "Reino Unido", "French": "Francia", "Spanish": "España",
          "Portuguese": "Portugal", "Belgian": "Bélgica", "Swiss": "Suiza", "Austrian": "Austria",
          "Irish": "Irlanda", "Luxembourgian": "Luxemburgo", "Luxembourg": "Luxemburgo"}
NUM = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8,
       "nine": 9, "ten": 10, "eleven": 11, "twelve": 12, "a": 1, "an": 1}


def bajar(url, t=30):
    r = urllib.request.Request(url, headers={"User-Agent": "euromillones-local/1.0"})
    try:
        with urllib.request.urlopen(r, timeout=t) as f:
            return f.read()
    except urllib.error.URLError as e:
        # Algunos Python de macOS no traen certificados: curl usa los del sistema (con verificación).
        if isinstance(getattr(e, "reason", None), ssl.SSLError):
            return subprocess.run(["curl", "-fsSL", "-m", str(t), url], check=True, capture_output=True).stdout
        raise


def leer(nombre, defecto=None):
    try:
        with open(os.path.join(DATOS, nombre), encoding="utf8") as f:
            return json.load(f)
    except FileNotFoundError:
        return defecto


def guardar(nombre, obj):
    os.makedirs(DATOS, exist_ok=True)
    ruta = os.path.join(DATOS, nombre)
    with open(ruta + ".tmp", "w", encoding="utf8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(ruta + ".tmp", ruta)


def _fecha(s):
    s = s.strip()
    if "/" in s:
        d, m, a = s.split("/")
        return "%s-%s-%s" % (a if len(a) == 4 else "20" + a, m, d)
    return "%s-%s-%s" % (s[:4], s[4:6], s[6:])


def _num(s):
    s = re.sub(r"[^\d,.]", "", s or "").replace(",", ".")
    return float(s) if s else 0.0


def orden_cats(f):
    """El orden de rangos de FDJ ha cambiado con las reglas del juego."""
    if f < "2011-05-10":   # 12 categorías, sin 2+0
        return ["5+2", "5+1", "5+0", "4+2", "4+1", "4+0", "3+2", "2+2", "3+1", "3+0", "1+2", "2+1"]
    if f < "2016-09-27":
        return ["5+2", "5+1", "5+0", "4+2", "4+1", "4+0", "3+2", "2+2", "3+1", "3+0", "1+2", "2+1", "2+0"]
    return CATS if f < CAMBIO else CATS27


def comprobar_orden(d):
    """Con las reglas de 2027 hay 14 rangos: si los acertantes no cuadran con su probabilidad, el orden no es el previsto."""
    a = {c: d["p"][c][0] for c in ("0+2", "2+1", "2+0")}
    n = [a["0+2"] * 114.5, a["2+1"] * 49.3, a["2+0"] * 21.9]
    if max(n) > 2.5 * max(1, min(n)):
        raise ValueError("los rangos del %s no cuadran con las reglas de 2027" % d["f"])


def archivos_fdj():
    """FDJ abre un archivo nuevo con cada cambio de reglas: tras el de 2027 se miran los que anuncia su página."""
    if date.today().isoformat() < "2027-02-27":
        return [FDJ_ACTUAL]
    t = bajar(FDJ_LISTA, 60).decode("utf8", "replace")
    ids = set(re.findall(re.escape(FDJ) + r"(\w\w)\b", t)) - set(FDJ_ANTIGUOS)
    return sorted(ids | {FDJ_ACTUAL})


def leer_fdj(contenido):
    z = zipfile.ZipFile(io.BytesIO(contenido))
    nombre = [n for n in z.namelist() if n.lower().endswith(".csv")][0]
    raw = z.read(nombre)
    try:
        t = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        t = raw.decode("latin1")
    sal = []
    for r in csv.DictReader(t.splitlines(), delimiter=";"):
        f = _fecha(r["date_de_tirage"])
        p = {}
        for i, c in enumerate(orden_cats(f), 1):
            suf = "" if ("rapport_du_rang%d" % i) in r else "_Euro_Millions"
            p[c] = [int(_num(r["nombre_de_gagnant_au_rang%d%s_en_europe" % (i, suf)])),
                    int(_num(r["nombre_de_gagnant_au_rang%d%s_en_france" % (i, suf)])),
                    _num(r["rapport_du_rang%d%s" % (i, suf)])]
        d = {"f": f, "n": sorted(int(r["boule_%d" % i]) for i in range(1, 6)),
             "e": sorted(int(r["etoile_%d" % i]) for i in (1, 2)), "p": p, "src": "FDJ",
             "o": [int(r["boule_%d" % i]) for i in range(1, 6)], "oe": [int(r["etoile_%d" % i]) for i in (1, 2)]}   # orden de salida
        if sum(v[0] for v in p.values()) == 0:   # FDJ no publicó el dato europeo
            d["sin_europa"] = True
        elif f >= CAMBIO:
            comprobar_orden(d)
        validar(d)
        sal.append(d)
    return sal


def validar(d):
    date.fromisoformat(d["f"])
    n, e = d["n"], d["e"]
    if len(set(n)) != 5 or len(set(e)) != 2 or not (1 <= n[0] and n[-1] <= 50 and 1 <= e[0] and e[-1] <= 12):
        raise ValueError("Sorteo no válido: %r" % d)


def leer_github(t):
    sal = {}
    for r in csv.DictReader(t.splitlines()):
        sal[r["date"]] = (sorted(int(r["n%d" % i]) for i in range(1, 6)), sorted(int(r["s%d" % i]) for i in (1, 2)))
    return sal


def texto(b):
    t = b.decode("utf8", "replace")
    t = re.sub(r"(?i)</t[dh]>", " | ", t)
    t = re.sub(r"(?i)<(tr|p|div|h\d|table|li|br)[^>]*>", "\n", t)
    return re.sub(r"[ \t]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))


def ficha(i, fecha):
    """Ficha del sorteo nº i: países del bote, acertantes y ventas."""
    if EN_GITHUB:
        raise RuntimeError("fuente no disponible desde GitHub")
    crudo = bajar(MERSEY + "archive/Lott%03d.html" % i)
    t = re.sub(r"\s+", " ", texto(crudo))
    m = re.search(r"drawn at [\d.]+pm \w+ on \w+ (\d+)\w\w (\w+) (\d{4})", t)
    if not m or datetime.strptime(" ".join(m.groups()), "%d %B %Y").date().isoformat() != fecha:
        raise ValueError("La ficha %d no es del %s" % (i, fecha))
    r = {"paises": {}, "cat": None}
    for cat, pat in (("5+2", r"5\+2 stars.*?(?=5\+1 star)"), ("5+1", r"5\+1 star .*?(?= 5 \| | 5 £|4\+2)")):
        s = re.search(pat, t)
        q = re.search(r"\(([^()]*tickets?[^()]*)\)", s.group(0)) if s else None
        if q:
            for n, g in re.findall(r"(\w+) (UK|British|French|Spanish|Portuguese|Belgian|Swiss|Austrian|Irish|Luxembourgian|Luxembourg)\b", q.group(1)):
                k = NUM.get(n.lower()) or (int(n) if n.isdigit() else None)
                if k:
                    r["paises"][PAISES[g]] = r["paises"].get(PAISES[g], 0) + k
            r["cat"], r["txt"] = cat, q.group(1)
            break
    v = re.search(r"prize pool was ([\d,]+) Euros", t)
    if v:
        r["fondo"] = int(v.group(1).replace(",", ""))
    r["acertantes"] = {}
    for c in CATS:
        a, b = c.split("+")
        et = a + ("+%s stars?" % b if b != "0" else "")
        q = re.search(r"\| ?%s \|(?: [^|]*\|){4} ([\d,]+)" % et.replace("+", r"\+", 1), t)
        if q:
            r["acertantes"][c] = int(q.group(1).replace(",", ""))
    return r


INGLES = {"Spain": "España", "France": "Francia", "Portugal": "Portugal", "Belgium": "Bélgica", "Austria": "Austria",
          "Ireland": "Irlanda", "Switzerland": "Suiza", "Luxembourg": "Luxemburgo", "the UK": "Reino Unido",
          "the United Kingdom": "Reino Unido", "UK": "Reino Unido"}


def pais_respaldo(f):
    """Segunda fuente para botes con un solo acertante."""
    a, m, d = f.split("-")
    t = re.sub(r"\s+", " ", texto(bajar("https://www.lottery.co.uk/euromillions/results-%s-%s-%s" % (d, m, a))))
    q = re.search(r"single winning jackpot ticket [^.]*? was purchased in ((?:the )?[A-Z][A-Za-z ]*?) ?\.", t)
    return INGLES.get(q.group(1).strip()) if q else None


def totales_pais():
    t = re.sub(r"\s+", " ", texto(bajar(MERSEY + "Analysis/EuroJackpots.html")).replace("|", " "))
    sal = []
    for g, n, mx, tot, med in re.findall(r"(UK|French|Spanish|Portuguese|Belgian|Swiss|Austrian|Irish|Luxembourgian) (\d+) \( ?[\d.]+%\) ([\d,]+) ([\d,]+) ([\d,]+)", t):
        sal.append({"pais": PAISES[g], "botes": int(n), "max_gbp": int(mx.replace(",", "")), "total_gbp": int(tot.replace(",", ""))})
    return sal


def leer_proximo(t):
    """Bote mínimo garantizado que anuncia FDJ para el próximo sorteo, igual en todos los países."""
    t = t.replace("\\", "")
    for a in re.findall(r'\{"gameExternalId":"draw-20",[^{}]*\}', t):
        m = re.search(r'"amount":"([\d\s\u00a0\u202f.,]+) ?millions?\b', a)
        f = re.search(r'"date":"(\d{4}-\d\d-\d\d)T', a)
        if m and f:
            v = float(re.sub(r"[^\d.]", "", m.group(1).replace(",", "."))) * 1e6
            if not 15e6 <= v <= 300e6 or date.fromisoformat(f.group(1)).weekday() not in (1, 4):
                raise ValueError("bote anunciado no válido: %s" % a[:200])
            return {"f": f.group(1), "bote": v, "visto": datetime.now().isoformat(timespec="seconds")}
    raise ValueError("la página no trae el bote")


def actualizar(log=print):
    avisos = []
    ant = {d["f"]: d for d in leer("sorteos.json", [])}
    n0 = len(ant)
    completo = len([1 for d in ant.values() if d["f"] < "2020-02-01" and d["src"] == "FDJ" and "o" in d]) > 1200
    try:
        ids = ([] if completo else FDJ_ANTIGUOS) + archivos_fdj()
        with ThreadPoolExecutor(3) as ex:
            for lote in ex.map(lambda i: leer_fdj(bajar(FDJ + i, 60)), ids):
                for d in lote:
                    ant[d["f"]] = d
    except Exception as e:
        avisos.append("FDJ no disponible: %s" % e)
    contraste = {}
    try:
        gh = leer_github(bajar(GITHUB).decode("utf8"))
        comunes = [f for f in ant if f in gh and ant[f]["src"] == "FDJ"]
        distintos = [f for f in comunes if (ant[f]["n"], ant[f]["e"]) != gh[f]]
        contraste = {"comunes": len(comunes), "distintos": distintos}
        if distintos:
            avisos.append("Las fuentes no coinciden en: " + ", ".join(distintos))
        ultimo = max(ant) if ant else "2004-01-01"
        for f in sorted(gh):   # respaldo: sorteo ya publicado que FDJ aún no trae
            if f > ultimo and date.fromisoformat(f).weekday() in (1, 4):
                d = {"f": f, "n": gh[f][0], "e": gh[f][1], "p": {}, "src": "GitHub"}
                validar(d)
                ant[f] = d
    except Exception as e:
        avisos.append("Contraste no disponible: %s" % e)
    if not ant:
        raise RuntimeError("; ".join(avisos))
    lista = [ant[f] for f in sorted(ant)]
    guardar("sorteos.json", lista)

    fichas = leer("fichas.json", {})
    pend = []
    for i, d in enumerate(lista, 1):
        botes = d["p"].get("5+2", [0])[0]
        # se reintenta si hubo bote y todavía no se conoce el país
        if not d["p"] or (d["f"] in fichas and (fichas[d["f"]]["paises"] or not botes)):
            continue
        # con bote acertado, sin datos europeos, o reparto del bote entre los de 5+1
        if d["p"]["5+2"][0] or d.get("sin_europa") or d["p"]["5+1"][2] > 3e6:
            pend.append((i, d["f"]))
    log("sorteos: %d; fichas pendientes: %d" % (len(lista), len(pend)))
    fallos = 0

    def una(x):
        try:
            try:
                r = ficha(*x)
            except Exception:
                if ant[x[1]]["p"]["5+2"][0] != 1:
                    raise
                r = {"paises": {}, "cat": None, "acertantes": {}}
            if not r["paises"] and ant[x[1]]["p"]["5+2"][0] == 1:
                p = pais_respaldo(x[1])
                if p:
                    r.update(paises={p: 1}, cat="5+2")
            time.sleep(0.4)
            return x[1], r, None
        except Exception as e:
            return x[1], None, e
    for k in range(0, len(pend), 30):
        with ThreadPoolExecutor(3) as ex:
            for f, r, e in ex.map(una, pend[k:k + 30]):
                if r:
                    fichas[f] = r
                else:
                    fallos += 1
                    log("ficha %s: %s" % (f, e))
        guardar("fichas.json", fichas)
        log("fichas %d/%d" % (min(k + 30, len(pend)), len(pend)))
        if fallos > 20:
            break
    if fallos:
        avisos.append("%d fichas de país sin descargar" % fallos)
    try:
        tp = [] if EN_GITHUB else totales_pais()
        if len(tp) == 9:
            guardar("paises.json", tp)
    except Exception as e:
        avisos.append("Tabla de países no disponible: %s" % e)
    prox = (leer("meta.json") or {}).get("proximo")
    try:
        prox = leer_proximo(bajar(FDJ_WEB).decode("utf8", "replace"))
    except Exception as e:   # se conserva el último conocido; la web solo lo usa si es del próximo sorteo
        avisos.append("Bote del próximo sorteo no disponible: %s" % e)
    meta = {"proximo": prox, "actualizado": datetime.now().isoformat(timespec="seconds"), "contraste": contraste, "avisos": avisos}
    guardar("meta.json", meta)
    return len(lista) - n0, meta


if __name__ == "__main__":
    print(actualizar())
