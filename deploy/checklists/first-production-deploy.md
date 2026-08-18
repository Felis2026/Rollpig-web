# RollPig Web 首次生产部署检查清单

> 本清单仅描述人工部署步骤；不包含远程连接、服务器修改或 GitHub Actions。

## 部署前

- [ ] 确认目标主机已安装 Python 3.11+、OpenResty 与 systemd；生产服务器不需要 Node 或 pnpm。
- [ ] 创建不可登录服务用户 `rollpig`，以及 `/var/lib/rollpig-submissions/{data,uploads}`；目录所有者为 `rollpig:rollpig`，权限为 `0750`。
- [ ] 准备 `/etc/rollpig-web/rollpig-submissions.env`，基于 `deploy/env/rollpig-submissions.env.example` 填写真实审核密钥，权限为 `0600`。
- [ ] 将 `deploy/env/frontend.production.env.example` 复制为仓库根目录 `.env.production.local`，把公开 API URL 改成实际 HTTPS 域名。确认文件中没有任何密钥。
- [ ] 确认生产域名、TLS 证书及 `rollpig-resources` 的 CORS 策略。

## 构建与发布目录

在本地开发机或未来 CI 的干净构建工作树中执行，生产服务器只接收构建完成的 `dist/`：

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm run build

cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -e .
```

- [ ] 前端测试与构建在发布前的本地开发机或 CI 执行；不要在生产服务器安装 Node/pnpm 或从源码构建前端。
- [ ] 后端生产虚拟环境只安装正常运行依赖（`pip install -e .`）；`.[test]` 仅供开发机/CI 的测试环境使用。

- [ ] 将本次的 `dist/` 上传或同步至一个不可变发布目录，例如 `/srv/rollpig-web/releases/<release-id>/dist`。
- [ ] 原子更新 `/srv/rollpig-web/current` 软链接到该发布目录；不要直接覆盖正在服务的 `dist/`。
- [ ] 将后端代码及 `.venv` 放在 `/opt/rollpig-web/backend`。SQLite 与上传目录不得放在发布目录内。
- [ ] 数据库文件应为 `/var/lib/rollpig-submissions/data/submissions.sqlite3`，上传文件应为 `/var/lib/rollpig-submissions/uploads/`。
- [ ] 配置至少每日一次的异机备份，同时覆盖 SQLite 与 uploads；对 WAL 模式数据库使用 SQLite `.backup` 或 `VACUUM INTO` 生成一致性副本，不得只复制主数据库文件。

## 服务与反代

- [ ] 将 `deploy/systemd/rollpig-submissions.service.example` 安装为 `/etc/systemd/system/rollpig-submissions.service`，并核对 Python 路径、用户和目录。
- [ ] 保留服务示例中的 `UMask=0077`；它会使 SQLite、审核结果与新上传文件默认仅允许 `rollpig` 服务用户读取。
- [ ] 执行 `systemctl daemon-reload`、`systemctl enable --now rollpig-submissions`。
- [ ] 将 `deploy/openresty/rollpig-web.conf.example` 复制到 OpenResty 站点配置，替换域名与静态产物路径，补齐现有 TLS 配置。
- [ ] 在 OpenResty 配置测试通过后 reload；不得静态挂载 `/var/lib/rollpig-submissions/uploads`。
- [ ] 在 OpenResty、CDN 或入口网关按真实客户端 IP 配置基础限流：投稿创建每 IP 最多 5 次/10 分钟，私密查询每 IP 最多 30 次/分钟，超限返回 `429`；仅信任已知代理写入的真实 IP 头。

## 验收与回滚

- [ ] `curl -fsS https://<domain>/healthz` 返回 `{"status":"ok"}`。
- [ ] 浏览 `/`、`/submit`、`/submissions`，确认刷新后 React Router 正常回退。
- [ ] 使用测试投稿验证创建成功返回私密查询码；未通过审核的投稿不出现在公共列表，且图片 URL 返回 404。
- [ ] 验证一条 PASS + 公开投稿能从 `/v1/submissions/<id>/assets/<asset-id>` 获取图片。
- [ ] 确认浏览器产物与 OpenResty 配置中均无审核密钥、查询码或 SQLite 路径。
- [ ] 记录当前 `/srv/rollpig-web/current` 指向的 release id；回滚只需切回上一发布目录并 reload OpenResty。SQLite 与 uploads 不随前端回滚删除。
- [ ] 在隔离目录完成一次备份恢复演练，确认还原后的 SQLite 与对应 uploads 可查询且公开资源可访问。
