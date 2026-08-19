# RollPig Web 生产部署

本目录沿用两套既有发布机制：前端使用不可变静态 release 与 `current` 原子软链接；投稿 API 使用 Docker Compose、只读源码挂载、健康检查和自动回滚。本轮仅提供模板和脚本，不会连接服务器，也不会启用 GitHub Actions。

## 生产目录约定

```text
/opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc/
├─ releases/<release-id>/dist/             # Vite 静态产物；保留最近 5 个
├─ current -> releases/<release-id>        # 相对软链接
├─ index/web -> ../current/dist             # 容器内 /www 也可解析的相对软链接
└─ .deploy/activate-frontend-release.sh    # 服务器固定保留的前端切换脚本

/srv/rollpig-web/backend/
├─ releases/<release-id>/                  # FastAPI 源码与 Dockerfile；保留最近 5 个
├─ current -> releases/<release-id>        # Compose 只读挂载 current/app
├─ docker-compose.yml                      # 服务器配置，不随每次代码包覆盖
└─ .deploy/{apply-release.sh,healthcheck.sh}

/var/lib/rollpig-submissions/data/         # SQLite：submissions.sqlite3
/var/lib/rollpig-submissions/uploads/      # 私有投稿图片，绝不由 OpenResty 直接暴露
/etc/rollpig-web/rollpig-submissions.env   # 容器环境变量与审核密钥，0600
```

`/var/lib/rollpig-submissions/` 与 `/etc/rollpig-web/` 永远独立于前端和后端 release。发布、回滚和清理历史 release 时，均不得删除、覆盖或移动 SQLite、`-wal`、`-shm` 或 uploads。

## 仓库内材料

- `backend/Dockerfile` 与 `backend/requirements.lock`：单 worker FastAPI 运行时镜像及其锁定运行依赖；监听容器内 `0.0.0.0:8000`。
- `backend/.dockerignore`：构建上下文排除测试、虚拟环境、SQLite、uploads 与 `.env`。
- `backend/docker-compose.yml.example`：服务名和容器名均为 `rollpig_web_api`，仅绑定 `127.0.0.1:18080`。
- `deploy/frontend/activate-release.sh`：验证 `dist` 后原子切换 1Panel 站点目录的 `current` 和 `index/web`，并保留最近 5 个前端 release。
- `deploy/backend/apply-release.sh`：后端包预检、按 Dockerfile/`pyproject.toml` 判断是否重建、原子切换、`/healthz` 检查和失败回滚。
- `deploy/github/deploy-rollpig-web.yml.example`：未来 Actions 模板，后缀为 `.example`，GitHub 不会执行它。
- `openresty/rollpig-web.conf.example`：根站点与 `/v1/` 反代示例；不触碰现有 `/api/`、`/resources/`、`/help/`。

## 发布行为

### 前端

在 GitHub Runner（或本地干净工作树）执行 `pnpm install --frozen-lockfile`、`pnpm exec tsc --noEmit` 与 `pnpm run build`。只上传 `dist/`，再发布到 1Panel 站点目录的 `releases/<release-id>/dist/`，由 `current` 原子指向新版本，并让 `index/web` 相对链接到 `../current/dist`。OpenResty 继续读取容器内 `/www/sites/pig.felislab.cc/index/web`，不运行前端 Docker，不需要 Node/pnpm，也不需要重启或重载 OpenResty。

### 后端

Actions 或人工发布只上传 `app/`、`pyproject.toml`、`requirements.lock`、`Dockerfile`、`.dockerignore` 组成的后端代码包。服务器先在临时 Python 容器中编译预检；普通 Python 代码变更仅切换 `backend/current` 并 `docker compose up --force-recreate --no-build`。仅 `Dockerfile`、`pyproject.toml` 或 `requirements.lock` 变化时，才使用 staging release 构建运行时镜像。容器健康检查 `/healthz` 失败时，脚本恢复前一个 `current` 和旧镜像并重建容器。

容器内 FastAPI 固定监听 `0.0.0.0:8000`，Compose 仅映射 `127.0.0.1:18080:8000`，并明确使用 `--workers 1`。生产密钥只通过 `/etc/rollpig-web/rollpig-submissions.env` 传入；GitHub Actions 不上传、覆盖或生成该文件。

## 首次人工部署

完整顺序见 [checklists/first-production-deploy.md](checklists/first-production-deploy.md)。核心步骤是：

1. 服务器安装 Docker Engine、Docker Compose plugin 与 OpenResty；不安装 Node、pnpm、Python 或 venv。
2. 创建上述 `/srv`、`/var/lib`、`/etc` 目录，安装服务器固定脚本，并从 Compose/环境变量模板复制生产配置后填写密钥。
3. 在本地构建前端、打包后端，分别上传后执行前端激活脚本和后端 apply 脚本。
4. 保持既有 OpenResty 站点配置和容器挂载不变；根站点继续为 `/www/sites/pig.felislab.cc/index/web`，保留原 `/api/`、`/resources/`、`/help/`、`/v1/` 路由。
5. 验证前端、`/healthz`、投稿创建和公开边界；再开启后续 Actions 时，将 `.example` 模板显式复制为 `.github/workflows/*.yml` 并配置专用 SSH Secrets。

## 公网 API 最小防护与备份

- 在 OpenResty、CDN 或入口网关按真实客户端 IP 限流：`POST /v1/submissions` 每 IP 最多 5 次/10 分钟，私密查询 `GET /v1/submissions/private/...` 每 IP 最多 30 次/分钟，超限返回 `429`。入口前有 CDN 或负载均衡时，只信任已知代理写入的真实 IP 头。
- 至少每日异机备份 SQLite 与 uploads。SQLite 在 WAL 模式下必须使用 `.backup` 或 `VACUUM INTO` 生成一致性副本，不能只复制主数据库文件并遗漏 `-wal`、`-shm`。
- 每次首次发布与之后的定期维护都应在隔离环境完成恢复演练，确认私密查询与公开图片均能匹配对应 uploads。
