# orange-deno-server Docker 镜像 (多阶段构建)
# 构建: docker build -t orange-server .
# 运行: docker run -p 3000:3000 orange-server

# ============ 编译阶段 ============
FROM denoland/deno:2.2.11 AS builder

WORKDIR /app

# 缓存依赖层（利用 Docker 层缓存）
COPY deno.json deno.lock* ./
RUN deno cache deno.json

# 复制源码并做类型检查
COPY . .
RUN deno check main.ts

# 编译为独立可执行文件
RUN deno compile --allow-net --allow-read --allow-write --allow-env --output /app/orange-server main.ts

# ============ 运行阶段 ============
FROM denoland/deno:distroless-2.2.11 AS runner

WORKDIR /app

# 创建非 root 用户
RUN addgroup --gid 1000 appgroup && adduser --uid 1000 --gid 1000 appuser

# 创建日志目录
RUN mkdir -p /app/logs && chown -R appuser:appgroup /app

# 从编译阶段复制产物
COPY --from=builder /app/orange-server /app/orange-server

# 使用非 root 用户
USER appuser

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD deno eval "const r = await fetch('http://localhost:3000/health'); if (r.status !== 200) Deno.exit(1)" || exit 1

# 启动编译好的可执行文件
CMD ["/app/orange-server"]
