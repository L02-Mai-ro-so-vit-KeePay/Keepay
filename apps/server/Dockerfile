# Build từ thư mục gốc repo: docker build -f apps/server/Dockerfile .
FROM node:22-slim AS base
# Prisma CLI cần OpenSSL để chạy migration.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
# package-lock.json chung cho mọi workspace nên npm ci cần đủ các package.json, kể cả của mobile.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --include-workspace-root -w @keepay/shared -w @keepay/server --no-audit --no-fund
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN npm run build && npm prune --omit=dev -w @keepay/shared -w @keepay/server --no-audit --no-fund

FROM base
ENV NODE_ENV=production UPLOAD_DIR=/data/uploads
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/server/package.json apps/server/
COPY --from=build /app/apps/server/node_modules apps/server/node_modules
COPY --from=build /app/apps/server/prisma apps/server/prisma
COPY --from=build /app/apps/server/dist apps/server/dist
COPY --from=build /app/apps/server/assets apps/server/assets
RUN mkdir -p /data && chown node:node /data
WORKDIR /app/apps/server
USER node
EXPOSE 3000
# Migration lỗi thì server không khởi động. exec để node nhận được SIGTERM khi deploy bản mới.
CMD ["sh", "-c", "node /app/node_modules/prisma/build/index.js migrate deploy && exec node dist/main.js"]
