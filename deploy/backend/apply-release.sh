#!/bin/sh
set -eu

archive_path=${1:-}
revision=${2:-}
backend_root=${ROLLPIG_WEB_BACKEND_ROOT:-/srv/rollpig-web/backend}
service_name=rollpig_web_api
image_name=rollpig-web-api:0.1.0-runtime
keep_count=5

# ================================ 输入与路径校验 ================================ #
# 后端 release 包只包含可公开的应用源码与运行时描述，拒绝路径穿越和非提交 SHA。
case "$revision" in
  *[!0-9a-f]*|'')
    echo "Invalid deployment revision: $revision" >&2
    exit 2
    ;;
esac

if [ "${#revision}" -ne 40 ] || [ ! -f "$archive_path" ]; then
  echo "Deployment package missing or revision is not a full commit SHA" >&2
  exit 2
fi

case "$backend_root" in
  /srv/rollpig-web/backend) ;;
  *)
    echo "Refusing unsafe backend root: $backend_root" >&2
    exit 2
    ;;
esac

if tar -tzf "$archive_path" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then
  echo "Deployment package contains unsafe path" >&2
  exit 2
fi

if [ ! -f "$backend_root/docker-compose.yml" ]; then
  echo "Missing server-local Compose configuration: $backend_root/docker-compose.yml" >&2
  exit 2
fi

release_root="$backend_root/releases"
staging_dir="$backend_root/.staging/$revision"
release_dir="$release_root/$revision"
mkdir -p "$release_root" "$backend_root/.staging"
rm -rf "$staging_dir"
mkdir -p "$staging_dir"
tar -xzf "$archive_path" -C "$staging_dir"

for required_path in app pyproject.toml requirements.lock Dockerfile .dockerignore; do
  if [ ! -e "$staging_dir/$required_path" ]; then
    echo "Deployment package missing: $required_path" >&2
    exit 2
  fi
done

if [ -e "$release_dir" ]; then
  echo "Backend release already exists: $release_dir" >&2
  exit 2
fi

# ================================ 预检与运行时镜像 ================================ #
# 依赖、元数据或 Dockerfile 未变时复用旧镜像；源码仍会在随后通过 current 的只读挂载生效。
# 预检在临时 Python 容器中完成，生产宿主机不需要 Python 或 venv。
docker run --rm \
  -e PYTHONPYCACHEPREFIX=/tmp/rollpig-pycache \
  -v "$staging_dir/app:/src/app:ro" \
  --entrypoint python \
  python:3.11-slim \
  -m compileall -q /src/app
runtime_changed=true
if [ -L "$backend_root/current" ]; then
  previous_target=$(readlink "$backend_root/current")
  previous_release="$backend_root/$previous_target"
  if [ -f "$previous_release/pyproject.toml" ] && [ -f "$previous_release/requirements.lock" ] && [ -f "$previous_release/Dockerfile" ] && \
     cmp -s "$staging_dir/pyproject.toml" "$previous_release/pyproject.toml" && \
     cmp -s "$staging_dir/requirements.lock" "$previous_release/requirements.lock" && \
     cmp -s "$staging_dir/Dockerfile" "$previous_release/Dockerfile"; then
    runtime_changed=false
  fi
else
  previous_target=
fi

old_image_id=$(docker image inspect "$image_name" --format '{{.Id}}' 2>/dev/null || true)
if [ "$runtime_changed" = true ]; then
  # 新镜像先使用 staging 构建；构建失败时 current 和正在运行的容器完全不变。
  docker build --pull --tag "$image_name" -f "$staging_dir/Dockerfile" "$staging_dir"
fi

# ================================ 原子切换与失败回滚 ================================ #
mv "$staging_dir" "$release_dir"
ln -sfn "releases/$revision" "$backend_root/current.next"
mv -Tf "$backend_root/current.next" "$backend_root/current"

if docker compose -f "$backend_root/docker-compose.yml" config --quiet && \
   docker compose -f "$backend_root/docker-compose.yml" up -d --no-build --no-deps --force-recreate "$service_name" && \
   sh "$backend_root/.deploy/healthcheck.sh" "$service_name"; then
  rm -f "$archive_path"
  find "$release_root" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' \
    | sort -nr \
    | awk -v keep="$keep_count" 'NR > keep { print $2 }' \
    | while IFS= read -r old_release; do
        [ -n "$old_release" ] || continue
        [ "$old_release" = "$revision" ] && continue
        rm -rf -- "$release_root/$old_release"
      done
  echo "rollpig-web backend deployed: revision=$revision runtime_changed=$runtime_changed"
  exit 0
fi

echo "rollpig-web backend deployment failed, restoring previous release" >&2
if [ -n "$previous_target" ]; then
  ln -sfn "$previous_target" "$backend_root/current.next"
  mv -Tf "$backend_root/current.next" "$backend_root/current"
  if [ -n "$old_image_id" ]; then
    docker tag "$old_image_id" "$image_name"
  fi
  docker compose -f "$backend_root/docker-compose.yml" up -d --no-build --no-deps --force-recreate "$service_name"
  sh "$backend_root/.deploy/healthcheck.sh" "$service_name"
fi
exit 1
