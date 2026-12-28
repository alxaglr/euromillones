"""Plataforma local de Euromillones: sirve la web y se actualiza sola tras cada sorteo."""
import http.server, json, os, sys, threading, time, webbrowser
from datetime import datetime, timedelta

import analisis
import datos

PUERTO = int(os.environ.get("PORT", 8777))
WEB = os.path.join(datos.AQUI, "web")
candado = threading.Lock()
TIPOS = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}
PUBLICOS = {"sorteos.json", "fichas.json", "paises.json", "meta.json", "analisis.json"}


def refrescar():
    with candado:
        antes = datos.leer("sorteos.json", [])
        antes = antes[-1] if antes else None
        nuevos, meta = datos.actualizar()
        ultimo = datos.leer("sorteos.json")[-1]
        a = datos.leer("analisis.json")
        if nuevos or ultimo != antes or not a or a.get("version") != analisis.VERSION or a["hasta"] != ultimo["f"]:
            analisis.analizar()
        return {"nuevos": nuevos, "meta": meta}


def espera():
    """5 min la noche del sorteo (martes y viernes desde las 21:00) hasta tenerlo; si no, 1 hora."""
    h = datetime.now()
    dia = h if h.hour >= 21 else h - timedelta(days=1)
    if dia.weekday() in (1, 4) and (h.hour >= 21 or h.hour < 2):
        s = datos.leer("sorteos.json", [])
        if not s or s[-1]["f"] < dia.date().isoformat() or not s[-1]["p"]:
            return 300
    return 3600


def bucle():
    while True:
        try:
            print(datetime.now().strftime("%H:%M"), refrescar(), flush=True)
        except Exception as e:
            print("Error al actualizar:", e, flush=True)
        time.sleep(espera())


class Web(http.server.BaseHTTPRequestHandler):
    def local(self):   # evita que otra página web use este servidor
        return self.headers.get("Host", "").split(":")[0] in ("localhost", "127.0.0.1")

    def enviar(self, cod, cuerpo, tipo="application/json"):
        self.send_response(cod)
        self.send_header("Content-Type", tipo + "; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        r = self.path.split("?")[0]
        n = os.path.basename(r) or "index.html"
        if r.startswith("/datos/"):
            ruta = os.path.join(datos.DATOS, n) if n in PUBLICOS else None
        else:
            ruta = os.path.join(WEB, n)
        if not self.local() or not ruta or not os.path.isfile(ruta):
            return self.enviar(404, b"{}")
        with open(ruta, "rb") as f:
            self.enviar(200, f.read(), TIPOS.get(os.path.splitext(n)[1], "application/octet-stream"))

    def do_POST(self):
        if not self.local() or self.path != "/actualizar" or self.headers.get("X-Local") != "1":
            return self.enviar(404, b"{}")
        try:
            self.enviar(200, json.dumps(refrescar()).encode())
        except Exception as e:
            self.enviar(502, json.dumps({"error": str(e)}).encode())

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    s = http.server.ThreadingHTTPServer(("127.0.0.1", PUERTO), Web)
    if not datos.leer("analisis.json"):
        print("Primera vez: descargo el histórico completo (unos 3 minutos)...", flush=True)
        refrescar()
    threading.Thread(target=bucle, daemon=True).start()
    print("Euromillones en http://localhost:%d  (Ctrl+C para cerrar)" % PUERTO, flush=True)
    if "--abrir" in sys.argv:
        webbrowser.open("http://localhost:%d" % PUERTO)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
