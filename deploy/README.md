# RollPig Web 首次生产部署准备

本目录为首次人工部署准备，不执行远程连接、不修改线上服务器，也不包含 CI/CD 或 GitHub Actions。

## 生产目录约定

```text
/opt/rollpig-web/backend/                 # FastAPI 源码与虚拟环境，只读发布代码
/srv/rollpig-web/releases/<release-id>/   # 每次 Vite dist 的不可变静态发布目录
/srv/rollpig-web/current -> releases/...  # OpenResty 指向的当前静态版本
/var/lib/rollpig-submissions/data/         # SQLite：submissions.sqlite3
/var/lib/rollpig-submissions/uploads/      # 私有投稿图片，绝不由 OpenResty 直接暴露
/etc/rollpig-web/rollpig-submissions.env   # 仅服务端读取的审核与路径配置，0600
```

## 文件说明

- `env/frontend.production.env.example`：构建前端时使用的公开环境变量模板。
- `env/rollpig-submissions.env.example`：systemd 读取的私密后端环境变量模板。
- `systemd/rollpig-submissions.service.example`：单进程 Uvicorn 服务示例，并以 `UMask=0077` 保护 SQLite 与私有上传文件的默认权限。
- `openresty/rollpig-web.conf.example`：静态站点与 `/v1/` 同域反代示例。
- `checklists/first-production-deploy.md`：首次部署、验收及回滚清单。

## 关键边界

前端构建变量中的 `VITE_ROLLPIG_SUBMISSIONS_API_BASE_URL` 必须是实际站点根 URL，例如 `https://rollpig.example.com/`；不能填写审核密钥。后端返回的受控图片地址以 `/v1/` 开头，由同域 OpenResty 代理到本机 `127.0.0.1:18080`。

SQLite 与上传文件使用固定的 `/var/lib/rollpig-submissions/` 持久化目录。发布新版前端、重启 Uvicorn 或回滚静态资源都不得删除这两个目录。

## 公网 API 最小防护与备份

- 在 OpenResty、CDN 或其他入口网关按真实客户端 IP 实施限流；`POST /v1/submissions` 建议每 IP 最多 5 次/10 分钟，私密查询 `GET /v1/submissions/private/...` 建议每 IP 最多 30 次/分钟，并在超限时返回 `429`。若入口前还有 CDN 或负载均衡，先只信任已知代理写入的真实 IP 头，不能直接信任客户端自带的 `X-Forwarded-For`。
- 至少每日备份 SQLite 与 uploads，并将备份保存到不同于生产主机的存储。SQLite 使用 WAL 时必须通过 SQLite 的 `.backup`/`VACUUM INTO` 等一致性方式生成副本，不能只直接复制主数据库文件后遗漏 `-wal`、`-shm` 文件。
- 每次首次发布和之后的定期维护都应做一次恢复演练：在隔离目录还原数据库与对应 uploads，确认私密查询和已公开图片仍能正确匹配。
