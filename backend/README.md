# RollPig 投稿 API（V1）

RollPig 投稿的最小 FastAPI + SQLite 服务

## 本地启动

在仓库根目录复制 [`.env.example`](../.env.example) 为 `.env`，仅在服务端填写审核密钥。然后执行：

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -e ".[test]"
.venv\Scripts\uvicorn app.main:app --env-file ..\.env --host 127.0.0.1 --port 8000
```

SQLite 默认写入 `backend/data/submissions.sqlite3`，私有上传文件写入 `backend/uploads/`；两者均被 Git 忽略。

## 安全与公开边界

- `POST /v1/submissions`：先验证和保存私有上传，再以 `PENDING` 写入 SQLite，最后同步调用审核并更新状态。
- `GET /v1/submissions`：只返回 `is_public=true` 且 `content_status=PASS` 的公共 DTO；不含查询码、联系方式、审核原始结果或磁盘路径。
- `GET /v1/submissions/private/{code}`：仅精确私密查询可查看一条完整私密详情；数据库只保存查询码 SHA-256 哈希。
- `GET /v1/submissions/{id}/assets/{asset_id}`：只在投稿公开、审核 PASS 且资源归属匹配时输出图片；`uploads/` 不会被静态挂载。

审核状态为 `PASS / REVIEW / BLOCK / ERROR`。未配置 provider、请求超时和其他异常均返回 `ERROR`，不会 fail-open。默认首选百度，调用自定义审核 v2 的 `text_censor/.../user_defined` 与 `img_censor/.../user_defined` 接口，并按 `expires_in` 缓存 OAuth token。腾讯文本调用 TMS `TextModeration`，图片调用 IMS `ImageModeration`；腾讯仅在 `MODERATION_AUTO_FALLBACK=true` 且主 provider 聚合结果为 `ERROR` 时才会调用。`REVIEW` 与 `BLOCK` 不会触发备用 provider。

审核参数按供应商官方 API 实现：

- [百度智能云内容审核](https://cloud.baidu.com/doc/ANTIPORN/index.html)
- [腾讯云 ImageModeration API](https://cloud.tencent.com/document/product/1125/53273)

## 图片限制

仅接受实际可由 Pillow 解码的 PNG、JPEG、WebP、GIF。单图最大 8 MiB，单次最多 12 图/32 MiB，最大 4096×4096 与 16,000,000 像素，GIF 最多 60 帧。数据库仅保存相对文件路径。

## 最小审核重试

不自动重试。服务器维护人员可执行：

```powershell
cd backend
.venv\Scripts\python -m app.retry_moderation --status ERROR
.venv\Scripts\python -m app.retry_moderation --status PENDING
.venv\Scripts\python -m app.retry_moderation --id RP-PIG-XXXXXXXX
```

只允许重试 `ERROR` 和超过 `MODERATION_PENDING_RETRY_AFTER_SECONDS`（默认 900 秒）的 `PENDING` 投稿。`PASS`、`REVIEW`、`BLOCK` 永不重试。SQLite 的短期审核锁会防止多个进程同时处理同一投稿；超过该时限的遗留锁才可被回收。

## 测试

```powershell
cd backend
.venv\Scripts\python -m unittest discover -s tests -v
```

测试使用操作系统临时目录创建隔离的 SQLite 与上传目录，测试结束后自动清理；不会触碰项目的本地运行数据。
