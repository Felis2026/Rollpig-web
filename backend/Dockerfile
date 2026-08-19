FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# 运行时镜像只在 requirements.lock 或 Dockerfile 变更时重建。日常代码发布由
# Compose 以只读挂载覆盖 /app/app，因此无需重复安装 Python 依赖。
COPY requirements.lock ./
RUN pip install --no-cache-dir -r requirements.lock

# 镜像保留一份可独立启动的代码；Compose 会用 current/app 的只读挂载覆盖它。
COPY app ./app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/healthz', timeout=3)"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
