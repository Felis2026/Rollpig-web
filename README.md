<div align="center">
  <img src="https://raw.githubusercontent.com/Felis2026/nonebot-plugin-rollpig-plus/refs/heads/main/docs/assets/logo.jpeg" width="180" alt="RollPig Logo">

  <h1>🐖 RollPig Web 🐖</h1>

  <p><strong>RollPig 的网站、猪猪图鉴与投稿平台</strong></p>
  <p>看看今天能抽到什么猪，也把你自己的小猪送进猪圈。</p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19">
    <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
    <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white" alt="FastAPI">
    <img src="https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white" alt="SQLite">
    <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-AGPL--3.0-blue" alt="AGPL-3.0-only">
    </a>
  </p>

  <p>
    <a href="#-功能概览">功能概览</a> ·
    <a href="#-本地运行">本地运行</a> ·
    <a href="#-生产部署">生产部署</a> ·
    <a href="#-rollpig-生态">RollPig 相关</a>
  </p>
</div>

<p align="center">
  <a href="https://github.com/Bearlele/nonebot-plugin-rollpig">RollPig</a> ·
  <a href="https://github.com/Felis2026/nonebot-plugin-rollpig-plus">RollPig Plus</a> ·
  <a href="https://github.com/Felis2026/rollpig-resources">Resources</a> ·
  <a href="https://github.com/Felis2026/rollpig-cloud">Cloud</a>
</p>

RollPig Web 是 RollPig 系列项目的网站入口，包含介绍、猪猪图鉴、公开投稿展示和小猪投稿。

图鉴内容来自 [`rollpig-resources`](https://github.com/Felis2026/rollpig-resources)，投稿系统支持创意、完整小猪与 EX 差分，并提供公开展示、私密查询和内容审核流程。

## ✨ 功能概览

| 功能 | 说明 |
| --- | --- |
| **RollPig 首页** | 介绍每日抽猪、猪圈成长、EX 差分与烤猪互动。 |
| **猪猪图鉴** | 浏览当前正式收录的小猪与 EX 差分。 |
| **大家的小猪** | 查看通过审核并公开展示的社区投稿。 |
| **投稿小猪** | 提交创意、完整小猪，或为已有小猪制作 EX 差分。 |
| **私密查询** | 投稿完成后可使用查询码再次找到自己的投稿。 |
| **内容审核** | 对投稿文本和图片进行安全审核，通过后再进入公开展示。 |

## 🚀 本地运行

推荐环境：

- Node.js `22`
- pnpm `10.34.3`
- Python `3.11+`

### 前端

```bash
pnpm install --frozen-lockfile
pnpm run dev
```

默认地址：

```text
http://localhost:8443
```

生产构建：

```bash
pnpm run build
```

### 投稿服务

```bash
cd backend
python -m venv .venv
python -m pip install -e ".[test]"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

完整的本地配置、审核 provider、测试与重试说明见：

[`backend/README.md`](backend/README.md)

## 🗂️ 项目结构

```text
rollpig-web/
├─ src/                 # React 前端
├─ backend/             # FastAPI 投稿服务
├─ deploy/              # 生产部署模板与检查清单
├─ package.json
└─ vite.config.ts
```

## 🚢 生产部署

当前部署方式为：

```text
OpenResty
├─ 静态托管前端 dist
└─ 反向代理投稿 API

FastAPI
└─ SQLite + 私有上传目录
```

前端在本地或未来 CI 构建后以不可变 release 发布；OpenResty 直接读取
`/opt/1panel/apps/openresty/openresty/www/sites/pig.felislab.cc/current/dist`。
投稿 API 以 Docker Compose 运行，代码 release
与 SQLite、uploads、生产密钥完全分离。生产服务器不需要 Node、pnpm、Python 或 venv。

首次部署所需的 Docker Compose、环境变量模板、OpenResty 配置和验收清单见：

[`deploy/README.md`](deploy/README.md)

## 🧪 开发检查

前端：

```bash
pnpm run format
pnpm run build
```

后端：

```bash
cd backend
python -m unittest discover -s tests -v
```

## 🔗 RollPig 相关

| 项目 | 说明 |
| --- | --- |
| [`nonebot-plugin-rollpig`](https://github.com/Bearlele/nonebot-plugin-rollpig) | RollPig 原始上游项目 |
| [`nonebot-plugin-rollpig-plus`](https://github.com/Felis2026/nonebot-plugin-rollpig-plus) | NoneBot 的 RollPig Plus 群聊收集、成长与互动插件 |
| [`rollpig-resources`](https://github.com/Felis2026/rollpig-resources) | 公有小猪、EX 差分、Overlay 与共享资源 |
| [`rollpig-cloud`](https://github.com/Felis2026/rollpig-cloud) | 多 Bot 场景下可选的云端状态同步服务 |


## 📄 许可证

RollPig Web 以 [GNU Affero General Public License v3.0](LICENSE)
（`AGPL-3.0-only`）发布。

修改、再分发或基于本项目提供网络服务时，请遵守 AGPLv3；
项目来源与署名要求见 [NOTICE](NOTICE)。
