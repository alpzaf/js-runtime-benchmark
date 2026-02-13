FROM node:22-slim
WORKDIR /app
COPY shared/package.json ./shared/
RUN cd shared && npm install
COPY apps/node-server/package*.json ./apps/node-server/
RUN cd apps/node-server && npm install
COPY shared/ ./shared/
COPY apps/node-server/ ./apps/node-server/
EXPOSE 3001
CMD ["node", "--import", "tsx", "apps/node-server/src/index.ts"]
