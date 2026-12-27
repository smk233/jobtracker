
FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev --no-audit --no-fund

COPY . .

ENV NODE_ENV=development
ENV PORT=5000

EXPOSE 5000

USER node

CMD ["npm", "start"]

