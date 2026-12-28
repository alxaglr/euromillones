# Euromillones

Análisis de todos los sorteos de Euromillones desde 2004. Se puede ver en **https://alxaglr.github.io/euromillones/**

## En el ordenador

Doble clic en **Abrir Euromillones.command**. Se abre en http://localhost:8777. Para cerrarla, cierra la ventana de Terminal.

Mientras está abierta se actualiza sola: cada hora, y cada 5 minutos las noches de martes y viernes hasta tener el sorteo y sus premios. Al abrirla recupera todo lo que falte.

| Archivo | Qué hace |
|---|---|
| `datos.py` | Descarga y contrasta los sorteos, premios y países |
| `analisis.py` | Combinatoria, patrones, popularidad y examen de los métodos (de aquí salen los 10 elegidos) |
| `servidor.py` | Sirve la web y programa las actualizaciones |
| `web/` | La interfaz: `app.js` (vistas y generador), `analitica.js` (próximo sorteo, premios, periodos), `metodologia.js` (cómo funciona cada método), `proceso.js` (cómo funciona el sorteo y las reglas de 2027) |
| `datos/` | Los datos guardados (se pueden regenerar) |

Fuentes: FDJ (números, acertantes, premios y bote anunciado), daowa89/lottery-archive (contraste), lottery.merseyworld.com y lottery.co.uk (país de cada bote).

Solo necesita Python 3, sin instalar nada más.

## En la web

`.github/workflows/publicar.yml` busca sorteos nuevos, recalcula el análisis y publica la web en GitHub Pages: cada 15 minutos las noches de martes y viernes, y tres veces al día el resto. Los datos se guardan en la rama `datos`.

## Reglas de 2027

Desde el sorteo del 2 de marzo de 2027 se usan solas las 14 categorías y el reparto nuevo (`CAMBIO` en `datos.py`). Falta confirmar el precio en España: cuando se sepa, se añade en `PRECIOS`, en `analisis.py`.

Es un análisis estadístico sin relación con los operadores de Euromillones. Ningún método cambia la probabilidad de acertar.
