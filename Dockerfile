# Licitante Fácil: front-end compilado + API Node em um único container.

# 1) Compila o front-end (Vue + Quasar)
FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY frontend/ ./
RUN npx quasar build

# 2) Imagem final: só a API e os arquivos estáticos
FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    TZ=America/Sao_Paulo \
    PORT=3333 \
    DB_PATH=/data/licitante.db \
    UPLOAD_DIR=/data/uploads
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY backend/src ./src
COPY --from=frontend /app/frontend/dist/spa /app/frontend/dist/spa
# Motor da calculadora de preço, usado também na calculadora pública do site.
COPY --from=frontend /app/frontend/src/calculadora.js ./src/publico/calculadora.js
# Banco SQLite e arquivos enviados ficam em /data (monte um volume persistente aqui).
# O entrypoint ajusta a permissão do volume e roda a aplicação como o usuário "node".
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN mkdir -p /data && chown -R node:node /data
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
EXPOSE 3333
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/saude').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "src/server.js"]
