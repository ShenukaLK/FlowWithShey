FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY studio ./studio
COPY practice ./practice
COPY *.js *.css *.webp seed.json ./
ENV NODE_ENV=production DATA_DIR=/data
CMD ["node","server.js"]
