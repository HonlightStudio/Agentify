FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.24.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
COPY packages/ ./packages/
COPY apps/playground/ ./apps/playground/
RUN pnpm install --frozen-lockfile --filter playground... --filter agentify-workspace \
    && pnpm --filter @agentify/sdk build \
    && pnpm --filter playground build
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/playground/dist/ /usr/share/nginx/html/
COPY --from=build /app/packages/sdk/dist/agentify.min.js /usr/share/nginx/html/agentify.min.js
EXPOSE 80
