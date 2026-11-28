# Uma imagem só: compila o front-end e a API; a API serve o site. Veja o README ("Publicar").
FROM node:22-slim AS build
WORKDIR /app
COPY frontend/package*.json frontend/
RUN cd frontend && npm ci
COPY backend/package*.json backend/
RUN cd backend && npm ci
COPY frontend frontend
COPY backend backend
RUN cd frontend && npm run build && cd ../backend && npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY backend/package*.json backend/
RUN cd backend && npm ci --omit=dev
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/frontend/dist frontend/dist
COPY backend/data backend/data
WORKDIR /app/backend
CMD ["node", "dist/server.js"]
