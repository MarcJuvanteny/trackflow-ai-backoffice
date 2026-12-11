#!/usr/bin/env bash
# Arranca TODA la plataforma TrackFlow en local (pensado para GitHub Codespaces):
#
#   1. Contenedores de demo: Postgres (:5433), Redis (:6379), Qdrant (:6333)
#   2. incidents-api (:8001) + worker de Celery
#   3. Emisor OAuth de desarrollo (:9999) -> emite los tokens de este arranque
#   4. MCP Server (:8010) con token de servicio hacia incidents-api
#   5. knowledge-api / agente IA (:8020) con token hacia el MCP Server
#   6. Backoffice (:3000) y web corporativa (:3002)
#
# Los tokens se generan en cada arranque y solo viven en el entorno de los
# procesos (nunca se escriben en disco): el emisor de desarrollo crea su clave
# RSA en memoria, asi que cualquier token anterior deja de valer al reiniciarlo.
#
# Uso:
#   bash scripts/dev-all.sh          # arranca (o reinicia) todo
#   bash scripts/dev-all.sh stop     # para todo
#   bash scripts/dev-all.sh status   # que esta levantado
#
# Logs: /tmp/trackflow-logs/<servicio>.log
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR=/tmp/trackflow-logs
mkdir -p "$LOG_DIR"

# Usuario de TinyDB con rol "user" (sin admin) que usa el MCP Server para
# llamar a incidents-api. Minimo privilegio: las rutas que consultan las tools
# no requieren admin.
SERVICE_USER_ID="${TRACKFLOW_SERVICE_USER_ID:-2}"
TOKEN_TTL_SECONDS=$((30 * 24 * 3600))
MCP_URL="http://localhost:8010/mcp"
CONTAINERS=(tf-demo-pg tf-demo-redis tf-demo-qdrant)
APP_PORTS=(3000 3002 8020 8010 9999 8001)

stop_port() { fuser -k -TERM "$1/tcp" >/dev/null 2>&1 || true; }

stop_all() {
  echo "==> Parando servicios"
  for port in "${APP_PORTS[@]}"; do stop_port "$port"; done
  pkill -f "celery -A celery_app worker" >/dev/null 2>&1 || true
}

# launch <nombre> <carpeta> <comando> -- desacoplado de esta terminal (setsid)
# para que siga vivo al cerrar el script.
launch() {
  local name="$1" dir="$2" cmd="$3"
  (cd "$dir" && setsid nohup bash -c "$cmd" >"$LOG_DIR/$name.log" 2>&1 </dev/null &)
}

# wait_for <nombre> <url> [segundos]
wait_for() {
  local name="$1" url="$2" timeout="${3:-60}"
  for _ in $(seq 1 "$timeout"); do
    if curl -sS -m 3 -o /dev/null "$url" 2>/dev/null; then echo "    OK $name"; return 0; fi
    sleep 1
  done
  echo "    ERROR: $name no responde en $url. Revisa $LOG_DIR/$name.log" >&2
  exit 1
}

status() {
  for entry in "web:3002/" "backoffice:3000/login" "incidents-api:8001/docs" \
               "knowledge-api:8020/health" "mcp-server:8010/mcp" "dev-idp:9999/.well-known/openid-configuration"; do
    local name="${entry%%:*}" path="${entry#*:}"
    if curl -sS -m 3 -o /dev/null "http://localhost:$path" 2>/dev/null; then
      echo "  [OK]    $name  http://localhost:${path%%/*}"
    else
      echo "  [DOWN]  $name"
    fi
  done
  if pgrep -f "celery -A celery_app worker" >/dev/null; then echo "  [OK]    celery-worker"; else echo "  [DOWN]  celery-worker"; fi
}

case "${1:-start}" in
  stop) stop_all; exit 0 ;;
  status) status; exit 0 ;;
  start) ;;
  *) echo "Uso: $0 [start|stop|status]" >&2; exit 2 ;;
esac

echo "==> Contenedores de demo"
for c in "${CONTAINERS[@]}"; do
  if ! docker inspect "$c" >/dev/null 2>&1; then
    echo "    ERROR: no existe el contenedor $c (ver Pasos/ para recrear la demo)." >&2
    exit 1
  fi
done
docker start "${CONTAINERS[@]}" >/dev/null
for _ in $(seq 1 30); do docker exec tf-demo-pg pg_isready -q && break; sleep 1; done
echo "    OK postgres, redis, qdrant"

# Reinicio limpio: los tokens de este arranque tienen que casar entre servicios.
stop_all
sleep 1

echo "==> incidents-api (:8001) + worker de Celery"
launch incidents-api "$ROOT/services/incidents-api" ".venv/bin/uvicorn main:app --host 0.0.0.0 --port 8001"
launch celery-worker "$ROOT/services/incidents-api" ".venv/bin/celery -A celery_app worker --loglevel=info"
wait_for incidents-api "http://localhost:8001/docs"

echo "==> Emisor OAuth de desarrollo (:9999)"
launch dev-idp "$ROOT/mcps/trackflow-mcp" ".venv/bin/python dev_idp_server.py"
wait_for dev-idp "http://localhost:9999/.well-known/openid-configuration"

echo "==> Tokens de servicio"
INCIDENTS_API_TOKEN="$(cd "$ROOT/services/incidents-api" && \
  ACCESS_TOKEN_EXPIRE_MINUTES=$((TOKEN_TTL_SECONDS / 60)) .venv/bin/python -c "
from dotenv import load_dotenv; load_dotenv()
from auth_service import create_access_token
print(create_access_token($SERVICE_USER_ID, 'user')[0])" 2>/dev/null | tail -n 1)"
MCP_SERVER_TOKEN="$(curl -sS -m 10 -X POST http://localhost:9999/mint-token \
  -H 'Content-Type: application/json' \
  -d "{\"scopes\":[\"mcp:access\",\"incidents:read\",\"inventory:read\"],\"audience\":\"$MCP_URL\",\"subject\":\"knowledge-api\",\"client_id\":\"knowledge-api\",\"expires_in_seconds\":$TOKEN_TTL_SECONDS}" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')"
[[ -n "$INCIDENTS_API_TOKEN" && -n "$MCP_SERVER_TOKEN" ]] || { echo "    ERROR emitiendo tokens" >&2; exit 1; }
echo "    OK (validos 30 dias o hasta el proximo arranque)"

echo "==> MCP Server (:8010)"
launch mcp-server "$ROOT/mcps/trackflow-mcp" "INCIDENTS_API_TOKEN='$INCIDENTS_API_TOKEN' .venv/bin/python server.py"
wait_for mcp-server "$MCP_URL"

echo "==> knowledge-api / agente IA (:8020)"
launch knowledge-api "$ROOT/services/knowledge-api" \
  "MCP_SERVER_URL='$MCP_URL' MCP_SERVER_TOKEN='$MCP_SERVER_TOKEN' .venv/bin/uvicorn main:app --host 0.0.0.0 --port 8020"
wait_for knowledge-api "http://localhost:8020/health"

echo "==> Frontends (la primera carga compila y tarda un poco)"
launch backoffice "$ROOT/uis/backoffice" "npx next dev -p 3000"
launch web "$ROOT/uis/website" "npx next dev -p 3002"
wait_for backoffice "http://localhost:3000/login" 180
wait_for web "http://localhost:3002/" 180

echo
echo "==> Todo arriba:"
status
echo
echo "Logs en $LOG_DIR/  |  Parar: bash scripts/dev-all.sh stop"
