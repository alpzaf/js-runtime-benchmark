FROM denoland/deno:latest
WORKDIR /app
COPY apps/deno-server/deno.json ./apps/deno-server/
COPY shared/ ./shared/
RUN cd apps/deno-server && deno install
COPY apps/deno-server/ ./apps/deno-server/
EXPOSE 3003
CMD ["deno", "task", "--cwd", "apps/deno-server", "start"]
