FROM node:24-alpine
WORKDIR /app
COPY package.json *.js *.css *.webp seed.json ./
ENV NODE_ENV=production DATA_DIR=/data
CMD ["node","server.js"]
