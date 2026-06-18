# orange-deno-server Docker 镜像
# 构建: docker build -t orange-server .
# 运行: docker run -p 3000:3000 orange-server

FROM denoland/deno:2.2.11

WORKDIR /app

# 缓存依赖层
COPY deno.json deno.lock* ./
RUN deno cache deno.json

# 复制源码
COPY . .

# 编译检查
RUN deno check main.ts

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD deno eval "const r=await fetch('http://localhost:3000/health'); if(r.status!==200)Deno.exit(1)" || exit 1

# 启动
CMD ["deno", "run", "--allow-net", "--allow-read", "--allow-write", "--allow-env", "main.ts"]