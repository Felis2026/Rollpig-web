#!/bin/sh
set -eu

site_root=${1:-}
release_id=${2:-}
keep_count=${3:-5}

# ================================ 参数与目录保护 ================================ #
# 清理旧版本包含递归删除，只允许当前 1Panel OpenResty 已挂载的站点目录和安全 release id。
case "$site_root" in
  /opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc) ;;
  *)
    echo "Refusing unsafe site root: $site_root" >&2
    exit 1
    ;;
esac

case "$release_id" in
  ""|*[!A-Za-z0-9._-]*)
    echo "Invalid release id: $release_id" >&2
    exit 1
    ;;
esac

case "$keep_count" in
  ""|*[!0-9]*)
    echo "Invalid keep count: $keep_count" >&2
    exit 1
    ;;
esac

release_root="$site_root/releases"
release_dir="$release_root/$release_id"
web_root="$site_root/index/web"

if [ ! -f "$release_dir/dist/index.html" ] || [ ! -d "$release_dir/dist/assets" ]; then
  echo "Frontend release is incomplete: $release_dir" >&2
  exit 1
fi

# ================================ 原子版本切换 ================================ #
# current 与 index/web 都使用相对软链接，宿主机和容器内 /www 挂载可解析同一目标。
# 若 index/web 还是实体目录，不能自动删除未知旧站点内容，必须由首次部署者先确认处理。
if [ -e "$web_root" ] && [ ! -L "$web_root" ]; then
  echo "Refusing to replace non-symlink web root: $web_root" >&2
  exit 1
fi

printf '%s\n' "$release_id" > "$release_dir/DEPLOYED_SHA"
ln -sfn "releases/$release_id" "$site_root/current.next"
mv -Tf "$site_root/current.next" "$site_root/current"
ln -sfn "../current/dist" "$web_root.next"
mv -Tf "$web_root.next" "$web_root"

# ================================ 历史版本清理 ================================ #
find "$release_root" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' \
  | sort -nr \
  | awk -v keep="$keep_count" 'NR > keep { print $2 }' \
  | while IFS= read -r old_release; do
      [ -n "$old_release" ] || continue
      [ "$old_release" = "$release_id" ] && continue
      rm -rf -- "$release_root/$old_release"
    done

echo "Activated frontend release: $release_id"
