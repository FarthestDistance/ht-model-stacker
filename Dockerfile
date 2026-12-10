FROM node:24-bookworm-slim AS node-runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

FROM node-runtime AS manifests
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/server/package.json ./apps/server/
COPY apps/web/package.json ./apps/web/
COPY apps/admin/package.json ./apps/admin/
COPY packages/data/package.json ./packages/data/
COPY packages/components/package.json ./packages/components/
RUN npm install --global "$(node -p 'require("./package.json").packageManager')"

FROM manifests AS server-build
RUN pnpm --filter @model-stacker/server... install --frozen-lockfile
COPY apps/server ./apps/server
COPY packages/data ./packages/data
RUN pnpm --filter @model-stacker/data build \
    && pnpm --filter @model-stacker/server prisma:generate \
    && pnpm --filter @model-stacker/server build

FROM node-runtime AS server
WORKDIR /workspace/apps/server
ENV NODE_ENV=production
RUN install -d -o node -g node /var/lib/model-stacker
COPY --from=server-build /workspace/node_modules /workspace/node_modules
COPY --from=server-build /workspace/packages/data/package.json /workspace/packages/data/package.json
COPY --from=server-build /workspace/packages/data/dist /workspace/packages/data/dist
COPY --from=server-build /workspace/apps/server/node_modules ./node_modules
COPY --from=server-build /workspace/apps/server/prisma ./prisma
COPY --from=server-build /workspace/apps/server/dist ./dist
USER node
EXPOSE 3000
CMD ["sh", "-ec", "./node_modules/.bin/prisma db push --skip-generate && exec node dist/main.js"]

FROM manifests AS frontend-build
RUN pnpm install --frozen-lockfile
COPY apps/web ./apps/web
COPY apps/admin ./apps/admin
COPY packages ./packages
ENV VITE_API_BASE_URL=/api
RUN pnpm --filter @model-stacker/data build \
    && pnpm --filter @model-stacker/components build \
    && pnpm --filter @model-stacker/web build \
    && pnpm --filter @model-stacker/admin build

FROM nginx:stable-alpine AS gateway
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /workspace/apps/web/dist /usr/share/nginx/html/web
COPY --from=frontend-build /workspace/apps/admin/dist /usr/share/nginx/html/admin
EXPOSE 8080 8081
