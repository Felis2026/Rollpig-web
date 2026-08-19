#!/bin/sh
set -eu

container_name=${1:-rollpig_web_api}
max_attempts=20
attempt=1

# 容器 started 不代表 FastAPI 已完成 SQLite 初始化；通过容器内 /healthz 验证。
while [ "$attempt" -le "$max_attempts" ]; do
  if docker exec "$container_name" python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/healthz', timeout=3)" >/dev/null 2>&1; then
    echo "rollpig-web API healthcheck passed: container=$container_name attempt=$attempt"
    exit 0
  fi
  sleep 2
  attempt=$((attempt + 1))
done

echo "rollpig-web API healthcheck failed: container=$container_name" >&2
docker logs --tail 100 "$container_name" >&2 || true
exit 1
