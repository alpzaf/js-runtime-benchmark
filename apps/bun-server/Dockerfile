FROM oven/bun:1
WORKDIR /app
COPY shared/package.json ./shared/
RUN cd shared && bun install
COPY apps/bun-server/package*.json ./apps/bun-server/
RUN cd apps/bun-server && bun install
COPY shared/ ./shared/
COPY apps/bun-server/ ./apps/bun-server/
EXPOSE 3002
CMD ["bun", "run", "apps/bun-server/src/index.ts"]
