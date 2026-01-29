# 使用 Node.js 20 作为基础镜像
FROM node:20-alpine AS base

# 安装依赖阶段
FROM base AS deps
WORKDIR /app

# 复制 package 文件
COPY package.json package-lock.json* ./
RUN npm ci

# 构建阶段
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 构建 Next.js 应用
RUN npm run build

# 生产阶段
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# 创建 nextjs 用户（魔搭平台会以此用户运行）
RUN addgroup -g 1001 nodejs && \
    adduser -u 1001 -G nodejs -s /bin/sh -D nextjs

# 复制构建产物
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# 设置目录权限
RUN chown -R nextjs:nodejs /app

# 暴露端口
EXPOSE 7860

ENV PORT=7860
ENV HOSTNAME="0.0.0.0"

# 魔搭 API 默认配置（运行时 ACCESS_TOKEN 由创空间自动注入）
ENV LLM_API_URL="https://api-inference.modelscope.cn/v1"
ENV LLM_MODEL="Qwen/Qwen2.5-72B-Instruct"

# 启动应用
CMD ["node", "server.js"]
