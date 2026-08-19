#!/bin/sh
set -eu

project_root=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
output_path=${1:-}

if [ -z "$output_path" ]; then
  echo "Usage: $0 <output-tar.gz>" >&2
  exit 2
fi

# 发布包刻意排除测试缓存、SQLite、uploads 和任何 .env；生产密钥始终由服务器保留。
# app 目录可能因本地测试产生 __pycache__，不能让解释器缓存污染不可变 release。
tar -C "$project_root/backend" \
  --exclude='__pycache__' \
  --exclude='*.pyc' \
  -czf "$output_path" app pyproject.toml requirements.lock Dockerfile .dockerignore
echo "Created backend deployment package: $output_path"
