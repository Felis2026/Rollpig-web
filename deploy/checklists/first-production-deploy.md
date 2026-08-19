# RollPig Web 首次人工部署检查清单

> 本清单是上线前的操作说明，不会自动连接或修改服务器。请在维护窗口内执行，并保留当前 OpenResty 路由配置备份。

## 1. 服务器基础条件

- [ ] 已安装 Docker Engine、Docker Compose plugin 与 OpenResty；生产服务器不安装 Node、pnpm、Python 或 venv。
- [ ] 已确认现有站点路由：`/api/` 和 `/resources/` 仍指向 RollPig Cloud 的 `127.0.0.1:18082`，`/help/` 仍指向帮助文档；本次只增加 `/`、`/v1/` 与 `/healthz`。
- [ ] 确认前端站点根目录为 `/opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc`，创建其 `releases/` 与 `.deploy/`；创建 `/srv/rollpig-web/backend/{releases,.staging,.deploy}`。
- [ ] 创建 `/var/lib/rollpig-submissions/{data,uploads}`，确保 Docker 服务用户可读写；上传目录不加入 OpenResty 静态目录。
- [ ] 创建 `/etc/rollpig-web/rollpig-submissions.env`，基于 `deploy/env/rollpig-submissions.env.example` 填写真实审核密钥，权限 `0600`。

## 2. 安装服务器固定部署材料

- [ ] 将 `backend/docker-compose.yml.example` 复制为 `/srv/rollpig-web/backend/docker-compose.yml`，不得把真实密钥写入该 Compose 文件。
- [ ] 将 `deploy/frontend/activate-release.sh` 安装为 `/opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc/.deploy/activate-frontend-release.sh`。
- [ ] 将 `deploy/backend/apply-release.sh` 与 `deploy/backend/healthcheck.sh` 安装为 `/srv/rollpig-web/backend/.deploy/` 下同名文件，并对三个脚本执行 `chmod 700`。
- [ ] 服务器 Compose 配置校验：`docker compose -f /srv/rollpig-web/backend/docker-compose.yml config --quiet`。
- [ ] 不修改 OpenResty Docker Compose、容器挂载或现有站点配置；确认根站点继续使用 `/www/sites/pig.felislab.cc/index/web`，并保留 `/api/`、`/resources/`、`/help/`、`/v1/`。

## 3. 在本地或 CI 构建发布物

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm run build
sh deploy/backend/create-package.sh /tmp/rollpig-web-backend-<release-id>.tar.gz
tar -C dist -czf /tmp/rollpig-web-frontend-<release-id>.tar.gz .
```

- [ ] 前端构建时使用 `deploy/env/frontend.production.env.example` 的公开 API URL；不得让任何审核密钥进入 Vite 的 `VITE_` 变量。
- [ ] 后端包只含 `app/`、`pyproject.toml`、`requirements.lock`、`Dockerfile`、`.dockerignore`；不含 `.env`、SQLite、uploads、测试数据或虚拟环境。
- [ ] 将两个 `.tar.gz` 包上传服务器临时目录。请使用专用部署账号，禁止上传生产密钥。

## 4. 首次发布

```bash
release_id=<完整 Git commit SHA>
site_root=/opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc
backend_root=/srv/rollpig-web/backend

mkdir -p "$site_root/releases/$release_id/dist"
tar -xzf "/tmp/rollpig-web-frontend-$release_id.tar.gz" -C "$site_root/releases/$release_id/dist"
"$site_root/.deploy/activate-frontend-release.sh" "$site_root" "$release_id" 5

"$backend_root/.deploy/apply-release.sh" \
  "/tmp/rollpig-web-backend-$release_id.tar.gz" "$release_id"
```

- [ ] 后端首次发布会构建运行时镜像；之后只有 `Dockerfile`、`pyproject.toml` 或 `requirements.lock` 变更时重新 build。
- [ ] 普通 Python 源码发布只切换 `backend/current` 并重建 `rollpig_web_api` 容器。
- [ ] 前端发布切换 `current` 与 `index/web -> ../current/dist` 两条相对软链接；OpenResty 不需要重启。

## 5. 验收、备份与回滚

- [ ] `curl -fsS https://<domain>/healthz` 返回 `{"status":"ok"}`。
- [ ] 浏览 `/`、`/submit`、`/submissions` 并刷新，确认 React Router 回退正常。
- [ ] 投稿创建成功后仅返回创建 DTO 的私密查询码；未通过内容审核的投稿不出现在公开列表，且公开图片 URL 返回 404。
- [ ] 验证一条 PASS 且公开的投稿可以从 `/v1/submissions/<id>/assets/<asset-id>` 获取图片。
- [ ] 在入口按真实客户端 IP 配置：投稿创建每 IP 5 次/10 分钟；私密查询每 IP 30 次/分钟；超限返回 429。
- [ ] 每日至少异机备份 SQLite 与 uploads。WAL 模式使用 SQLite `.backup` 或 `VACUUM INTO`；不要只复制 `submissions.sqlite3`。
- [ ] 在隔离环境完成一次恢复演练，确认数据库、上传文件、私密查询与公开图片相互匹配。

### 前端回滚

```bash
cd /opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc
ls -lt releases
ln -sfn "releases/<上一 release-id>" current.next
mv -Tf current.next current
```

静态回滚立即生效，不重启 OpenResty；不得触碰 `/var/lib/rollpig-submissions/`。

### 后端回滚

后端 apply 脚本在新版本健康检查失败时自动恢复旧 release 和旧镜像。若需要人工回滚已验收的旧版本：先将 `backend/current` 原子指向旧 release，再执行 `docker compose -f /srv/rollpig-web/backend/docker-compose.yml build rollpig_web_api` 与 `up -d --no-deps --force-recreate rollpig_web_api`，最后运行 `backend/.deploy/healthcheck.sh`。整个过程不得删除 SQLite 或 uploads。
