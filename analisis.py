"""Combinatoria, pruebas de patrones, simulación de métodos y popularidad. Solo librería estándar."""
import math, random, re, time
from collections import Counter, deque
from itertools import combinations
from math import comb
from datetime import date, timedelta
from datos import CAMBIO, CATS, CATS27, CICLO, CICLO27, FONDO, FONDO27, REPARTO, REPARTO27, guardar, leer

TOTAL, PARES_E = comb(50, 5), comb(12, 2)
ERA12 = "2016-09-27"      # 12 estrellas y 2,50 € por apuesta
# Precio en España. Al 28-12-2026 solo Francia ha confirmado los 3 € para 2027: cuando se confirme aquí, añadir (CAMBIO, 3.0)
PRECIOS = [(ERA12, 2.5)]
VERSION = 5


def precio(f):
    return [p for d, p in PRECIOS if d <= f][-1]
ALTOS_IMPARES = list(range(27, 50, 2))
EXTREMOS = {"tuyo": ALTOS_IMPARES, "impbajos": list(range(1, 26, 2)), "paraltos": list(range(26, 51, 2)), "parbajos": list(range(2, 25, 2))}


def p_cat(c, s=12):
    a, b = map(int, c.split("+"))
    return comb(5, a) * comb(45, 5 - a) / TOTAL * comb(2, b) * comb(s - 2, 2 - b) / comb(s, 2)


# ---------- estadística básica ----------
def chi2_p(x, k):
    """P(chi² con k grados > x), por la gamma incompleta."""
    a, x = k / 2.0, x / 2.0
    if x <= 0:
        return 1.0
    g = math.lgamma(a)
    if x < a + 1:
        s = t = 1 / a
        n = a
        for _ in range(2000):
            n += 1
            t *= x / n
            s += t
            if t < s * 1e-14:
                break
        return max(0.0, 1 - s * math.exp(-x + a * math.log(x) - g))
    b = x + 1 - a
    c, d = 1e300, 1 / b
    h = d
    for i in range(1, 2000):
        an = -i * (i - a)
        b += 2
        d = 1 / (an * d + b or 1e-300)
        c = b + an / c or 1e-300
        h *= d * c
        if abs(d * c - 1) < 1e-14:
            break
    return min(1.0, math.exp(-x + a * math.log(x) - g) * h)


def z_p(z):
    return math.erfc(abs(z) / math.sqrt(2))


def chi_clases(obs, esp):
    """Ji-cuadrado agrupando las clases con menos de 5 casos esperados."""
    o = e = x = 0.0
    k = 0
    for a, b in sorted(zip(obs, esp), key=lambda t: -t[1]):
        if b >= 5:
            x += (a - b) ** 2 / b
            k += 1
        else:
            o += a
            e += b
    if e > 0:
        x += (o - e) ** 2 / e
        k += 1
    return x, k - 1, chi2_p(x, k - 1)


# ---------- métodos ----------
def es_equilibrio(c):
    return sum(x % 2 for x in c) in (2, 3) and sum(x > 25 for x in c) in (2, 3)


def es_suma(c):
    return 95 <= sum(c) <= 160


def es_decenas(c):
    return len({(x - 1) // 10 for x in c}) == 5


def es_delta(c):
    return c[0] <= 15 and all(b - a <= 15 for a, b in zip(c, c[1:]))


def es_fechas(c):
    return c[4] <= 31


def es_ia(c):
    return all(x > 25 and x % 2 for x in c)


FILTROS = {"tuyo": es_ia, "equilibrio": es_equilibrio, "suma": es_suma, "decenas": es_decenas, "delta": es_delta, "fechas": es_fechas}
PRIMOS = frozenset((2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47))
FIBO = frozenset((1, 2, 3, 5, 8, 13, 21, 34))
FILTROS.update({
    "altos": lambda c: min(c) > 31,
    "sumalta": lambda c: sum(c) > 160,
    "seguidos": lambda c: any(b - a == 1 for a, b in zip(c, c[1:])),
    "sinseguidos": lambda c: all(b - a > 1 for a, b in zip(c, c[1:])),
    "termina": lambda c: len({x % 10 for x in c}) == 4,
    "primos": lambda c: all(x in PRIMOS for x in c),
    "fibo": lambda c: all(x in FIBO for x in c)})
# número exacto de combinaciones de cada regla fija
COMBOS = {"altos": comb(19, 5), "seguidos": TOTAL - comb(46, 5), "sinseguidos": comb(46, 5), "primos": comb(15, 5), "fibo": comb(8, 5),
          "termina": 10 * comb(5, 2) * comb(9, 3) * 5 ** 3, "contra": TOTAL // 10, "repite": 5 * comb(45, 4), "azar": TOTAL, "fija": 1}
COMBOS.update({k: comb(12, 5) for k in ("calientes", "retrasados", "frios", "bayes", "markov")})
for _k, _v in EXTREMOS.items():
    if _k != "tuyo":
        FILTROS[_k] = (lambda q: lambda c: all(x in q for x in c))(frozenset(_v))
METODOS = [
    ("tuyo", "Tu método: impares altos", "Cinco impares entre 27 y 49"),
    ("calientes", "Números calientes", "Cinco de los 12 números más salidos en los últimos 100 sorteos, y estrellas calientes"),
    ("retrasados", "Números retrasados", "Cinco de los 12 números que más tiempo llevan sin salir, y estrellas retrasadas"),
    ("equilibrio", "Equilibrio par/impar y bajo/alto", "2 o 3 impares y 2 o 3 números por encima del 25"),
    ("suma", "Suma central", "La suma de los cinco números está entre 95 y 160"),
    ("decenas", "Uno por decena", "Un número de cada tramo: 1-10, 11-20, 21-30, 31-40 y 41-50"),
    ("delta", "Sistema delta", "Primer número y saltos entre números de 15 como máximo"),
    ("parejas", "Parejas frecuentes", "Dos de las 30 parejas más repetidas en los últimos 200 sorteos, más un número al azar"),
    ("fechas", "Fechas y cumpleaños", "Solo números del 1 al 31"),
    ("fija", "Combinación fija", "La misma combinación en todos los sorteos"),
    ("azar", "Aleatorio", "Números y estrellas al azar en cada sorteo"),
    ("contra", "Contra la mayoría", "Una de las 10 % de combinaciones menos jugadas, con estrellas poco jugadas"),
    ("altos", "Todos por encima del 31", "Cinco números entre 32 y 50: evita todas las fechas"),
    ("sumalta", "Suma alta", "Los cinco números suman más de 160"),
    ("frios", "Números fríos", "Cinco de los 12 menos salidos en los últimos 100 sorteos"),
    ("mixto", "Mixto caliente y retrasado", "Dos calientes, dos retrasados y uno al azar"),
    ("bayes", "Bayesiano", "Cinco de los 12 con mayor frecuencia estimada en toda la historia"),
    ("markov", "Cadena de Markov", "Cinco de los 12 que más han salido justo después de los números del último sorteo"),
    ("repite", "Repetir uno del anterior", "Un número del último sorteo y cuatro que no salieron"),
    ("seguidos", "Con números seguidos", "Al menos una pareja consecutiva, como 18 y 19"),
    ("sinseguidos", "Sin números seguidos", "Ninguna pareja consecutiva"),
    ("termina", "Misma terminación", "Exactamente dos números acaban en la misma cifra, como 14 y 34"),
    ("primos", "Números primos", "Cinco números primos"),
    ("fibo", "Fibonacci", "Cinco números de la serie 1, 2, 3, 5, 8, 13, 21 y 34"),
    ("impbajos", "Impares bajos", "Cinco impares entre 1 y 25"),
    ("paraltos", "Pares altos", "Cinco pares entre 26 y 50"),
    ("parbajos", "Pares bajos", "Cinco pares entre 2 y 24"),
]


def combinatoria():
    """Enumera las 2.118.760 combinaciones una sola vez."""
    r = leer("combinatoria.json")
    if r and "sumalta" in r["metodos"]:
        return r
    n = Counter()
    clases, sumas = Counter(), Counter()
    fs = [f for f in FILTROS.items() if f[0] not in EXTREMOS]
    for c in combinations(range(1, 51), 5):
        imp = [x & 1 for x in c]
        alt = [x > 25 for x in c]
        ai = sum(1 for i, a in zip(imp, alt) if i and a)
        bi = sum(imp) - ai
        ap = sum(alt) - ai
        clases["%d-%d-%d-%d" % (5 - ai - bi - ap, bi, ap, ai)] += 1
        sumas[sum(c)] += 1
        for k, f in fs:
            if f(c):
                n[k] += 1
    n["tuyo"] = comb(12, 5)
    r = {"metodos": dict(n), "clases": dict(clases), "sumas": {str(k): v for k, v in sorted(sumas.items())}}
    guardar("combinatoria.json", r)
    return r


# ---------- popularidad ----------
def resolver(A, b):
    n = len(b)
    M = [A[i][:] + [b[i]] for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(M[r][i]))
        M[i], M[p] = M[p], M[i]
        for r in range(i + 1, n):
            f = M[r][i] / M[i][i]
            if f:
                for c in range(i, n + 1):
                    M[r][c] -= f * M[i][c]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (M[i][n] - sum(M[i][c] * x[c] for c in range(i + 1, n))) / M[i][i]
    return x


def ajustar(X, lam=2.0):
    """log(acertantes de 3 números / esperados) ~ 0,6 · suma de log-popularidades de los números salidos."""
    m = sum(y for _, y in X) / len(X)
    A = [[0.0] * 50 for _ in range(50)]
    b = [0.0] * 50
    for n, y in X:
        for i in n:
            b[i - 1] += (y - m) / 0.6
            for j in n:
                A[i - 1][j - 1] += 1
    for i in range(50):
        A[i][i] += lam
    w = resolver(A, b)
    # normaliza para que la combinación media (e_5 de los pesos) tenga índice 1
    e = [1.0] + [0.0] * 5
    for v in w:
        q = math.exp(v)
        for k in range(5, 0, -1):
            e[k] += e[k - 1] * q
    c = math.log(e[5] / TOTAL) / 5
    return [v - c for v in w]


def popularidad(L):
    D = [d for d in L if d["f"] >= ERA12 and d["p"] and not d.get("sin_europa")]
    # Apuestas estimadas: los fondos de las categorías bajas son un % fijo de la recaudación.
    grupos, bajas = {}, ("4+1", "3+2", "2+2", "3+1", "3+0", "1+2", "2+1", "2+0")
    for d in D:
        g = d["f"] >= "2020-02-01"
        d["_v"] = sum(d["p"][c][0] * d["p"][c][2] for c in bajas)
        d["_w"] = {k: sum(d["p"]["%d+%d" % (k, s)][0] for s in (0, 1, 2)) for k in (2, 3, 4, 5)}
        if d["f"] >= CAMBIO:   # con las reglas de 2027 esas categorías reciben otra parte del fondo
            d["_v"] *= FONDO * sum(REPARTO[c] for c in bajas) / FONDO27 / sum(REPARTO27[c] for c in bajas)
        grupos.setdefault(g, []).append(d)
    pk = {k: comb(5, k) * comb(45, 5 - k) / TOTAL for k in (2, 3, 4, 5)}
    for g in grupos.values():
        c = sum(d["_w"][3] for d in g) / pk[3] / sum(d["_v"] for d in g)
        for d in g:
            d["_N"] = c * d["_v"]
    # los sorteos con premios multiplicados (desde 2027) falsean la estimación de apuestas
    D = [d for d in D if d["f"] < CAMBIO or d["_w"][3] / (d["_N"] * pk[3]) > .55]
    X = [(d["n"], math.log(d["_w"][3] / (d["_N"] * pk[3]))) for d in D]
    w = ajustar(X)
    # validación fuera de muestra: se ajusta con el 60 % antiguo y se predice el resto
    k = int(len(D) * .6)
    wv = ajustar(X[:k])
    prueba = \
        sorted([(math.exp(sum(wv[i - 1] for i in d["n"])), d["_w"][5], d["_N"] * pk[5]) for d in D[k:]])
    t = len(prueba) // 4
    val = []
    for i in range(4):
        q = prueba[i * t:(i + 1) * t if i < 3 else None]
        val.append({"n": len(q), "previsto": sum(a * c for a, _, c in q) / sum(c for *_, c in q),
                    "real": sum(b for _, b, _ in q) / sum(c for *_, c in q), "acertantes": sum(b for _, b, _ in q)})
    # estrellas: proporción de acertantes de 2 números que también llevaban esa pareja
    est = {}
    for d in D:
        a = est.setdefault("%d-%d" % tuple(d["e"]), [0, 0.0, 0])
        a[0] += d["p"]["2+2"][0]
        a[1] += d["_w"][2] / PARES_E
        a[2] += 1
    est = {k: [v[0] / v[1], v[2]] for k, v in est.items()}
    apuestas = sum(d["_N"] for d in D[-104:]) / len(D[-104:])
    vol = [[d["f"], round(d["_N"])] for d in D]
    for d in L:
        for x in ("_v", "_w", "_N"):
            d.pop(x, None)
    return {"num": [math.exp(v) for v in w], "estrellas": est, "validacion": val, "apuestas_media": apuestas, "ventas": vol, "sorteos": len(D)}


# ---------- simulación ----------
def contextos(L):
    """Para cada sorteo i (y para el próximo), lo que se sabía justo antes: calientes, retrasados, parejas..."""
    N, E = range(1, 51), range(1, 13)
    cn, ce, th = [0] * 51, [0] * 13, [0] * 51
    un, ue = [-1] * 51, [-1] * 13
    cp, tr = Counter(), [[0] * 51 for _ in range(51)]
    sal = []
    for i in range(len(L) + 1):
        if i >= 100:
            ult = L[i - 1]["n"]
            sal.append({"calientes": sorted(N, key=lambda x: (-cn[x], x))[:12], "ecal": sorted(E, key=lambda x: (-ce[x], x))[:4],
                        "retrasados": sorted(N, key=lambda x: (un[x], x))[:12], "eret": sorted(E, key=lambda x: (ue[x], x))[:4],
                        "frios": sorted(N, key=lambda x: (cn[x], x))[:12], "bayes": sorted(N, key=lambda x: (-th[x], x))[:12],
                        "markov": sorted(N, key=lambda x: (-sum(tr[a][x] for a in ult), x))[:12],
                        "parejas": [z for z, _ in sorted(((z, v) for z, v in cp.items() if v), key=lambda t: (-t[1], t[0]))[:30]], "ult": ult})
        else:
            sal.append(None)
        if i == len(L):
            break
        d = L[i]
        for x in d["n"]:
            cn[x] += 1
            th[x] += 1
            un[x] = i
            if i:
                for a in L[i - 1]["n"]:
                    tr[a][x] += 1
        for x in d["e"]:
            ce[x] += 1
            ue[x] = i
        cp.update(combinations(d["n"], 2))
        if i >= 100:
            for x in L[i - 100]["n"]:
                cn[x] -= 1
            for x in L[i - 100]["e"]:
                ce[x] -= 1
        if i >= 200:
            cp.subtract(combinations(L[i - 200]["n"], 2))
    return sal


GRUPOS = ("calientes", "retrasados", "frios", "bayes", "markov")


def indice(n, w):
    v = 1.0
    for x in n:
        v *= w[x - 1]
    return v


def cumplidos(L, ctx, w, umbral):
    """Qué métodos cumplió cada sorteo, con la información anterior a él."""
    sal = []
    for d, c in zip(L, ctx):
        n = d["n"]
        s = set(n)
        r = [k for k, f in FILTROS.items() if f(n)]
        if indice(n, w) <= umbral:
            r.append("contra")
        ca = re_ = None
        if c:
            ca, re_ = len(s.intersection(c["calientes"])), len(s.intersection(c["retrasados"]))
            r += [k for k in GRUPOS if s.issubset(c[k])]
            f = [z for z in c["parejas"] if z[0] in s and z[1] in s]
            if any(not set(a) & set(b) for a, b in combinations(f, 2)):
                r.append("parejas")
            if ca >= 2 and re_ >= 2 and len(s & (set(c["calientes"]) | set(c["retrasados"]))) >= 4:
                r.append("mixto")
            if len(s.intersection(c["ult"])) == 1:
                r.append("repite")
        sal.append([r, ca, re_])
    return sal


def combos_variables(ctx):
    """Parejas y mixto cambian con cada sorteo: media de combinaciones que los cumplen, en momentos repartidos."""
    c = [x for x in ctx if x]
    par = []
    for x in c[::len(c) // 60]:
        s = set()
        for a, b in combinations(x["parejas"], 2):
            q = frozenset(a + b)
            if len(q) == 4:
                s.update(q | {y} for y in range(1, 51) if y not in q)
        par.append(len(s))
    mix = []
    for x in c[::len(c) // 60]:
        h, r = set(x["calientes"]), set(x["retrasados"])
        # tipos de número: solo caliente, solo retrasado, ambos, ninguno
        t = (len(h - r), len(r - h), len(h & r))
        t += (50 - sum(t),)
        mix.append(sum(comb(t[0], i) * comb(t[1], j) * comb(t[2], k) * comb(t[3], 5 - i - j - k)
                       for i in range(6) for j in range(6 - i) for k in range(6 - i - j)
                       if i + k > 1 and j + k > 1 and i + j + k > 3))
    return {"parejas": round(sum(par) / len(par)), "mixto": round(sum(mix) / len(mix))}


def simular(L, pop, ctx, valor, jugadores=150, semilla=2026):
    R = random.Random(semilla)
    w = pop["num"]
    pe = {tuple(map(int, k.split("-"))): v[0] for k, v in pop["estrellas"].items()}
    D = [(d, ctx[i]) for i, d in enumerate(L) if d["f"] >= ERA12 and d["p"]]
    todos = range(1, 51)
    base = [tuple(sorted(R.sample(todos, 5))) for _ in range(60000)]
    orden = sorted(base, key=lambda c: indice(c, w))
    umbral = indice(orden[len(orden) // 10], w)
    reserva = {"contra": orden[:len(orden) // 10]}
    listas = {"altos": range(32, 51), "primos": sorted(PRIMOS), "fibo": sorted(FIBO), **EXTREMOS}
    for k, f in FILTROS.items():
        if k in listas:
            reserva[k] = list(combinations(listas[k], 5))
            continue
        q = [c for c in base if f(c)]
        while len(q) < 5000:
            c = tuple(sorted(R.sample(todos, 5)))
            if f(c):
                q.append(c)
        reserva[k] = q
    E = list(combinations(range(1, 13), 2))
    raras = sorted(E, key=lambda e: pe.get(e, 1))[:len(E) // 10]
    gasto = sum(precio(d["f"]) for d, _ in D)
    conj = [(set(d["n"]), set(d["e"]), {(int(c[0]), int(c[2])): (c, v[2]) for c, v in d["p"].items()}) for d, _ in D]
    sal = {}
    for k, _, _ in METODOS:
        rets, cats, ac, ganadas, popu, tot, ve = [], Counter(), 0, 0, 0.0, 0, [0.0] * 3
        euros = Counter()
        mejor = 0
        fijo = reserva.get(k)
        for _j in range(jugadores):
            fija = (R.sample(todos, 5), R.choice(E))
            cobro = 0.0
            for t in range(len(D)):
                c = D[t][1]
                e = None
                if fijo:
                    n = R.choice(fijo)
                    if k == "contra":
                        e = R.choice(raras)
                elif k in GRUPOS:
                    n = R.sample(c[k], 5)
                    if k in ("calientes", "retrasados"):
                        e = tuple(sorted(R.sample(c["ecal" if k == "calientes" else "eret"], 2)))
                elif k == "parejas":
                    while True:
                        a, b = R.sample(c["parejas"], 2)
                        n = set(a + b)
                        if len(n) == 4:
                            break
                    n = list(n) + [R.choice([x for x in todos if x not in n])]
                elif k == "mixto":
                    n = R.sample(c["calientes"], 2)
                    n += R.sample([x for x in c["retrasados"] if x not in n], 2)
                    n.append(R.choice([x for x in todos if x not in n]))
                elif k == "repite":
                    n = [R.choice(c["ult"])] + R.sample([x for x in todos if x not in c["ult"]], 4)
                elif k == "fija":
                    n, e = fija
                else:
                    n = R.sample(todos, 5)
                e = e or R.choice(E)
                sn, se, pr = conj[t]
                a = len(sn.intersection(n))
                ac += a
                g = pr.get((a, len(se.intersection(e))))
                if g:
                    ganadas += 1
                    cats[g[0]] += 1
                    cobro += g[1]
                    euros[g[0]] += g[1]
                    mejor = max(mejor, g[1])
                if t % 8 == 0:
                    ix = indice(n, w)
                    popu += ix
                    ve = [a + b for a, b in zip(ve, valor(ix, pe.get(e, 1)))]
                    tot += 1
            rets.append(cobro / gasto)
        rets.sort()
        N = jugadores * len(D)
        sal[k] = {"aciertos": ac / N, "premiadas": ganadas / N, "mediana": rets[jugadores // 2],
                  "p5": rets[int(jugadores * .05)], "p95": rets[int(jugadores * .95)], "mejor": mejor, "popularidad": popu / tot,
                  "ve": sum(ve) / tot, "partes": [x / tot for x in ve], "apuestas": N,
                  "cats": dict(cats), "euros": {c: round(v, 2) for c, v in euros.items()}}
    return {"sorteos": len(D), "jugadores": jugadores, "desde": D[0][0]["f"], "metodos": sal, "umbral": umbral}


# ---------- patrones ----------
def patrones(L, co):
    T = []
    n = len(L)

    def add(nombre, que, p, det):
        det = re.sub(r"(\d)\.(\d)", r"\1,\2", det)
        T.append({"nombre": nombre, "que": que, "p": p, "det": det})
    c = Counter(x for d in L for x in d["n"])
    x = sum((c[i] - n / 10) ** 2 / (n / 10) for i in range(1, 51)) * 49 / 45
    mx, mn = max(range(1, 51), key=lambda i: c[i]), min(range(1, 51), key=lambda i: c[i])
    add("Frecuencia de los 50 números", "¿Hay números que salen más de lo normal?", chi2_p(x, 49),
        "El %d ha salido %d veces y el %d, %d. Lo esperado son %d." % (mx, c[mx], mn, c[mn], round(n / 10)))
    M = [d for d in L if d["f"] >= ERA12]
    m = len(M)
    ce = Counter(x for d in M for x in d["e"])
    x = sum((ce[i] - m / 6) ** 2 / (m / 6) for i in range(1, 13)) * 11 / 10
    mx, mn = max(range(1, 13), key=lambda i: ce[i]), min(range(1, 13), key=lambda i: ce[i])
    add("Frecuencia de las 12 estrellas", "¿Hay estrellas favoritas? (desde sep. 2016)", chi2_p(x, 11),
        "La %d ha salido %d veces y la %d, %d. Lo esperado son %d." % (mx, ce[mx], mn, ce[mn], round(m / 6)))
    cl = Counter(clase(d["n"]) for d in L)
    ks = list(co["clases"])
    _, _, p = chi_clases([cl[k] for k in ks], [n * co["clases"][k] / TOTAL for k in ks])
    add("Reparto par/impar y bajo/alto", "¿Salen los repartos como predice la combinatoria?", p,
        "56 repartos posibles comparados con su frecuencia exacta.")
    im = Counter(sum(x % 2 for x in d["n"]) for d in L)
    esp = [n * comb(25, k) * comb(25, 5 - k) / TOTAL for k in range(6)]
    _, _, p = chi_clases([im[k] for k in range(6)], esp)
    add("Pares e impares", "¿Se desequilibra el número de impares?", p, "Cinco impares: %d veces; esperadas %.0f." % (im[5], esp[5]))
    # suma por tramos
    tr = Counter(min(9, max(0, (sum(d["n"]) - 55) // 16)) for d in L)
    et = Counter()
    for s, v in co["sumas"].items():
        et[min(9, max(0, (int(s) - 55) // 16))] += v / TOTAL * n
    _, _, p = chi_clases([tr[k] for k in range(10)], [et[k] for k in range(10)])
    add("Suma de los números", "¿Se concentra la suma más de lo que toca?", p, "Suma media %.1f; la teórica es 127,5." % (sum(sum(d["n"]) for d in L) / n))
    rp = Counter(len(set(a["n"]) & set(b["n"])) for a, b in zip(L, L[1:]))
    es = [(n - 1) * comb(5, k) * comb(45, 5 - k) / TOTAL for k in range(6)]
    _, _, p = chi_clases([rp[k] for k in range(6)], es)
    add("Repetir números del sorteo anterior", "¿Tiende un número a repetirse o a evitarse?", p,
        "Sin repetir ninguno: %d veces; esperadas %.0f." % (rp[0], es[0]))
    s = [sum(d["n"]) for d in L]
    mu = sum(s) / n
    r1 = sum((a - mu) * (b - mu) for a, b in zip(s, s[1:])) / sum((a - mu) ** 2 for a in s)
    add("Memoria de la suma", "¿Influye la suma de un sorteo en la del siguiente?", z_p(r1 * math.sqrt(n)), "Correlación %+.3f (0 = ninguna)." % r1)
    df = [b - a for a, b in zip(s, s[1:]) if a != b]
    k = len(df) + 1
    g = sum(1 for a, b in zip(df, df[1:]) if a * b < 0)
    e = 2 * (k - 2) / 3
    add("Alternancia de la suma", "¿Alterna la suma más de lo que haría el azar?", z_p((g - e) / math.sqrt((16 * k - 29) / 90)),
        "Cambia de sentido el %.1f %% de las veces. El azar ya da un 66,7 %%." % (100 * g / (k - 2)))
    cs = sum(1 for d in L if any(b - a == 1 for a, b in zip(d["n"], d["n"][1:])))
    pc = 1 - comb(46, 5) / TOTAL
    add("Números consecutivos", "¿Salen parejas seguidas (como 18-19) más de la cuenta?", z_p((cs - n * pc) / math.sqrt(n * pc * (1 - pc))),
        "En el %.1f %% de los sorteos; lo esperado es el %.1f %%." % (100 * cs / n, 100 * pc))
    # calientes: aciertos de los 10 más salidos en 100 sorteos
    for nom, que, rev in (("Números calientes", "¿Aciertan más los 10 más salidos de los últimos 100 sorteos?", True),
                          ("Números retrasados", "¿Les «toca» a los 10 que llevan más sin salir?", False)):
        h = q = 0
        cn = Counter(x for d in L[:100] for x in d["n"])
        ult = {x: i for i, d in enumerate(L[:100]) for x in d["n"]}
        for i in range(100, n):
            o = sorted(range(1, 51), key=(lambda x: (-cn[x], x)) if rev else (lambda x: (ult.get(x, -1), x)))[:10]
            h += len(set(o) & set(L[i]["n"]))
            q += 1
            for x in L[i]["n"]:
                cn[x] += 1
                ult[x] = i
            for x in L[i - 100]["n"]:
                cn[x] -= 1
        add(nom, que, z_p((h - q) / math.sqrt(q * 5 * .2 * .8 * 45 / 49)), "Media de %.3f aciertos por sorteo; el azar da 1,000." % (h / q))
    # corrección de Holm por hacer muchas pruebas a la vez
    o = sorted(range(len(T)), key=lambda i: T[i]["p"])
    a = 0
    for r, i in enumerate(o):
        a = max(a, min(1, T[i]["p"] * (len(T) - r)))
        T[i]["p_aj"] = a
    return T


def clase(n):
    ai = sum(1 for x in n if x % 2 and x > 25)
    bi = sum(1 for x in n if x % 2 and x <= 25)
    ap = sum(1 for x in n if not x % 2 and x > 25)
    return "%d-%d-%d-%d" % (5 - ai - bi - ap, bi, ap, ai)


def analizar(log=print):
    t0 = time.time()
    L = leer("sorteos.json")
    co = combinatoria()
    log("combinatoria %.1fs" % (time.time() - t0))
    pop = popularidad(L)
    log("popularidad %.1fs" % (time.time() - t0))
    sig = date.fromisoformat(L[-1]["f"]) + timedelta(1)
    while sig.weekday() not in (1, 4):
        sig += timedelta(1)
    nuevas = sig.isoformat() >= CAMBIO
    cats = CATS27 if nuevas else CATS
    u = [d for d in L if d["p"] and d["f"] >= (CAMBIO if nuevas else "2020-02-01") and not d.get("sin_europa")][-104:]

    def premio(c):
        """Lo que cobró de media cada acertante; recién cambiadas las reglas, lo que corresponde por el reparto."""
        g = [d["p"][c] for d in u]
        if (nuevas and len(u) < 40) or not sum(x[0] for x in g):
            return (REPARTO27 if nuevas else REPARTO).get(c, 0) / 100 * (FONDO27 if nuevas else FONDO) / p_cat(c)
        return sum(x[0] * x[2] for x in g) / sum(x[0] for x in g)
    prem = {c: premio(c) for c in cats}
    ev = {c: p_cat(c) * prem[c] for c in cats}
    b = [d["p"]["5+2"] for d in L if d["f"] >= ERA12 and d["p"] and d["p"]["5+2"][0]]
    bote = sum(x[0] * x[2] for x in b) / sum(x[0] for x in b)
    fijo, pb = sum(ev[c] for c in cats[3:]), p_cat("5+2")

    def neto(v):
        return v - max(0, v - 40000) * .2

    def valor(ix, ie):
        """Valor medio de una apuesta, tras impuestos, con el bote medio cobrado: premios pequeños, 5 aciertos y bote."""
        lam = pop["apuestas_media"] * pb * ix * ie
        return (fijo, p_cat("5+1") * neto(prem["5+1"] / ix) + p_cat("5+0") * neto(prem["5+0"] / ix),
                pb * (1 - math.exp(-lam)) / lam * neto(bote))
    ctx = contextos(L)
    sim = simular(L, pop, ctx, valor)
    log("simulación %.1fs" % (time.time() - t0))
    cum = cumplidos(L, ctx, pop["num"], sim["umbral"])
    pat = patrones(L, co)
    # Los 9 más eficaces para una sola apuesta: mayor valor medio al céntimo; en empate, el más conocido. El primero lo elige el usuario.
    elegibles = [k for k, _, _ in METODOS if k not in EXTREMOS and k not in ("azar", "fija")]
    top = ["tuyo"] + sorted(elegibles, key=lambda k: -round(sim["metodos"][k]["ve"], 2))[:9]
    DINAM = GRUPOS + ("parejas", "mixto", "repite")
    mets, var = [], combos_variables(ctx)
    for a, nom, reg in METODOS:
        n = comb(len(EXTREMOS[a]), 5) if a in EXTREMOS else COMBOS.get(a) or var.get(a) or co["metodos"].get(a)
        h = [d["f"] for d, x in zip(L, cum) if a in x[0]]
        mets.append({"id": a, "nombre": nom, "regla": reg, "extremo": a in EXTREMOS, "combos": n,
                     "veces": None if a in ("azar", "fija") else len(h), "ultima": h[-1] if h else None,
                     "esperado": n * (len(L) - (100 if a in DINAM else 0)) / TOTAL if n and a not in ("azar", "fija") else None})
    r = {"n": len(L), "hasta": L[-1]["f"], "version": VERSION, "metodos": mets, "top": top, "bote_ref": bote,
         "cumple": cum, "ahora": {k: v for k, v in ctx[-1].items()},
         "popularidad": pop, "simulacion": sim, "patrones": pat,
         "cats": [{"c": c, "p": p_cat(c), "premio": prem[c], "ve": ev[c]} for c in cats],
         "reglas": {"cambio": CAMBIO, "nuevas": nuevas, "precio": precio(sig.isoformat()), "precio_confirmado": not nuevas or PRECIOS[-1][0] >= CAMBIO,
                    "hoy": {"fondo": FONDO, "ciclo": CICLO, "tope": 250e6, "cats": [{"c": c, "p": p_cat(c), "parte": REPARTO.get(c)} for c in CATS]},
                    "2027": {"fondo": FONDO27, "ciclo": CICLO27, "tope": 260e6, "cats": [{"c": c, "p": p_cat(c), "parte": REPARTO27.get(c)} for c in CATS27]}}}
    guardar("analisis.json", r)
    log("total %.1fs" % (time.time() - t0))
    return r


if __name__ == "__main__":
    r = analizar()
    print("bote de referencia %.0f" % r["bote_ref"], r["top"])
    for m in sorted(r["metodos"], key=lambda m: -r["simulacion"]["metodos"][m["id"]]["ve"]):
        x = r["simulacion"]["metodos"][m["id"]]
        print("%-34s ve %.3f pop %.2f ac %.3f prem %.3f rec %.3f [%.3f %.3f] combos %s veces %s esp %s ult %s" % (
            m["nombre"], x["ve"], x["popularidad"], x["aciertos"], x["premiadas"], x["mediana"], x["p5"], x["p95"], m["combos"], m["veces"],
            m["esperado"] and round(m["esperado"], 1), m["ultima"]))
    for p in r["patrones"]:
        print("%.3f %.3f %s | %s" % (p["p"], p["p_aj"], p["nombre"], p["det"]))
