#!/bin/zsh
cd "$(dirname "$0")"
if curl -s -o /dev/null -m 2 http://localhost:8777/; then open http://localhost:8777; exit; fi
exec python3 servidor.py --abrir
